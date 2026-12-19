//! A thin bridge from JavaScript to NullPath's public API. Nothing here changes how NullPath works:
//! the handshake, envelopes, decoys and checks all come from the `decoypath` crate.
use std::cell::RefCell;

use decoypath::{
    generate_identity_keypair, ChannelError, InitiatorState, ResponderState, Role, RootKey, SecureChannel,
    ENVELOPE_TOTAL_LEN, INIT_PAYLOAD_LEN, RESP_PAYLOAD_LEN,
};

// Built for wasm32-wasip1: the page gives NullPath the clock and random bytes through the
// standard WASI calls, backed by performance.now and crypto.getRandomValues.

struct Session {
    alice: SecureChannel,
    bob: SecureChannel,
    root: [u8; 32], // kept only so the page can reveal, afterwards, which envelope was real
    n_paths: usize,
}

thread_local! {
    static SESSION: RefCell<Option<Session>> = const { RefCell::new(None) };
}

/// Memory the page writes inputs to and reads outputs from.
#[unsafe(no_mangle)]
pub extern "C" fn np_alloc(len: usize) -> *mut u8 {
    let mut buf = vec![0u8; len];
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

/// # Safety
/// `ptr` and `len` must come from `np_alloc`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn np_free(ptr: *mut u8, len: usize) {
    drop(unsafe { Vec::from_raw_parts(ptr, len, len) });
}

#[unsafe(no_mangle)]
pub extern "C" fn np_envelope_len() -> usize {
    ENVELOPE_TOTAL_LEN
}

fn code(e: &ChannelError) -> i32 {
    match e {
        ChannelError::ReplayedSequence => -1,
        ChannelError::SkippedKeyExpired => -2,
        ChannelError::InvalidSequence => -3,
        ChannelError::InvalidMessageId => -4,
        ChannelError::PayloadTooLarge => -5,
        ChannelError::BufferTooSmall { .. } => -6,
        ChannelError::AuthenticationFailed => -7,
        ChannelError::DecoyFailure => -8,
    }
}

/// New keys for Alice and Bob, then the two-message handshake. Writes the two
/// handshake messages (144 + 144 bytes) to `out`. Returns 0, or -10 if it failed.
///
/// # Safety
/// `out` must hold INIT_PAYLOAD_LEN + RESP_PAYLOAD_LEN bytes.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn np_start(n_paths: usize, out: *mut u8) -> i32 {
    if !(1..=16).contains(&n_paths) {
        return -10;
    }
    let (alice_priv, alice_pub) = generate_identity_keypair();
    let (bob_priv, bob_pub) = generate_identity_keypair();
    let (alice_state, hello) = InitiatorState::initiate(alice_priv, bob_pub);
    let Ok((reply, bob_root)) = ResponderState::respond(&bob_priv, Some(&alice_pub), &hello) else { return -10 };
    let Ok(alice_root) = alice_state.finalize(&reply) else { return -10 };
    let out = unsafe { std::slice::from_raw_parts_mut(out, INIT_PAYLOAD_LEN + RESP_PAYLOAD_LEN) };
    out[..INIT_PAYLOAD_LEN].copy_from_slice(&hello.to_bytes());
    out[INIT_PAYLOAD_LEN..].copy_from_slice(&reply.to_bytes());
    let root = bob_root.0;
    SESSION.with(|s| {
        *s.borrow_mut() = Some(Session {
            alice: SecureChannel::new(alice_root, Role::Initiator, n_paths),
            bob: SecureChannel::new(bob_root, Role::Responder, n_paths),
            root,
            n_paths,
        })
    });
    0
}

/// `from` 0 is Alice, 1 is Bob. Writes n_paths envelopes to `out` and returns the
/// sequence number, or a negative error code.
///
/// # Safety
/// The pointers must be valid for their lengths, and `out` must hold n_paths envelopes.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn np_send(from: u32, msg: *const u8, msg_len: usize, id: *const u8, id_len: usize, out: *mut u8) -> i64 {
    let msg = unsafe { std::slice::from_raw_parts(msg, msg_len) };
    let id = unsafe { std::slice::from_raw_parts(id, id_len) };
    SESSION.with(|s| {
        let mut s = s.borrow_mut();
        let Some(s) = s.as_mut() else { return -11 };
        let ch = if from == 0 { &mut s.alice } else { &mut s.bob };
        let seq = ch.next_send_seq();
        match ch.send(msg, id) {
            Ok(envs) => {
                let out = unsafe { std::slice::from_raw_parts_mut(out, envs.len() * ENVELOPE_TOTAL_LEN) };
                for (i, e) in envs.iter().enumerate() {
                    out[i * ENVELOPE_TOTAL_LEN..(i + 1) * ENVELOPE_TOTAL_LEN].copy_from_slice(e);
                }
                seq as i64
            }
            Err(e) => code(&e) as i64,
        }
    })
}

fn split(envs: &[u8]) -> Vec<[u8; ENVELOPE_TOTAL_LEN]> {
    envs.chunks_exact(ENVELOPE_TOTAL_LEN).map(|c| c.try_into().unwrap()).collect()
}

/// `to` 0 is Alice, 1 is Bob. Writes the message to `out` and returns its length,
/// or a negative error code from NullPath.
///
/// # Safety
/// The pointers must be valid for their lengths.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn np_receive(to: u32, envs: *const u8, envs_len: usize, seq: u64, id: *const u8, id_len: usize, out: *mut u8, out_cap: usize) -> i32 {
    let envs = split(unsafe { std::slice::from_raw_parts(envs, envs_len) });
    let id = unsafe { std::slice::from_raw_parts(id, id_len) };
    SESSION.with(|s| {
        let mut s = s.borrow_mut();
        let Some(s) = s.as_mut() else { return -11 };
        let ch = if to == 0 { &mut s.alice } else { &mut s.bob };
        match ch.receive_limited(&envs, seq, id, out_cap) {
            Ok(p) => {
                unsafe { std::ptr::copy_nonoverlapping(p.as_ptr(), out, p.len()) };
                p.len() as i32
            }
            Err(e) => code(&e),
        }
    })
}

/// For the reveal after a guess: which envelope of a message from `from` was real.
/// It opens a fresh copy of the receiving side with every envelope but one blanked,
/// using only NullPath's public API, so the live channels are not touched.
///
/// # Safety
/// The pointers must be valid for their lengths.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn np_real_slot(from: u32, envs: *const u8, envs_len: usize, seq: u64, id: *const u8, id_len: usize) -> i32 {
    let envs = split(unsafe { std::slice::from_raw_parts(envs, envs_len) });
    let id = unsafe { std::slice::from_raw_parts(id, id_len) };
    SESSION.with(|s| {
        let s = s.borrow();
        let Some(s) = s.as_ref() else { return -11 };
        for slot in 0..s.n_paths {
            let role = if from == 0 { Role::Responder } else { Role::Initiator };
            let mut fresh = SecureChannel::new(RootKey(s.root), role, s.n_paths);
            let only: Vec<_> = envs.iter().enumerate().map(|(i, e)| if i == slot { *e } else { [0u8; ENVELOPE_TOTAL_LEN] }).collect();
            if fresh.receive(&only, seq, id).is_ok() {
                return slot as i32;
            }
        }
        -12
    })
}
