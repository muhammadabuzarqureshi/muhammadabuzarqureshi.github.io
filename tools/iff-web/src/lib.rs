//! Runs IFF-Sentinel's own checks (the `probe-engine` crate, unchanged) from JavaScript.
//! The only difference: the browser has no threads, so the rate limit check sends its burst
//! one request after another and then uses IFF-Sentinel's own verdict for it.
use probe_engine::config::TargetConfig;
use probe_engine::http::build_http_client;
use probe_engine::probes::api_key::eval_rate_limiting;
use probe_engine::probes::{all_probes, classify, run_probe, CheckResult, Outcome, Probe, Reply, Stop};
use probe_engine::report::{RequestSent, ResultStatus};
use std::cell::RefCell;
use std::collections::HashMap;

thread_local! {
    static OUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

fn give(text: String) -> usize {
    OUT.with(|o| {
        *o.borrow_mut() = text.into_bytes();
        o.borrow().len()
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn iff_alloc(len: usize) -> *mut u8 {
    let mut buf = vec![0u8; len];
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

/// # Safety
/// `ptr` and `len` must come from `iff_alloc`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn iff_free(ptr: *mut u8, len: usize) {
    drop(unsafe { Vec::from_raw_parts(ptr, len, len) });
}

/// Copies the last output into `dest`.
///
/// # Safety
/// `dest` must hold as many bytes as the call that made the output returned.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn iff_take(dest: *mut u8) {
    OUT.with(|o| {
        let o = o.borrow();
        unsafe { std::ptr::copy_nonoverlapping(o.as_ptr(), dest, o.len()) };
    })
}

fn probes() -> Vec<Probe> {
    all_probes()
        .into_iter()
        .map(|mut p| {
            if p.id == "api_key_rate_limiting" {
                p.check = rate_limiting_in_order;
            }
            p
        })
        .collect()
}

/// The list of checks as JSON. Returns its length; read it with `iff_take`.
#[unsafe(no_mangle)]
pub extern "C" fn iff_list() -> usize {
    let list: Vec<_> = probes()
        .iter()
        .map(|p| serde_json::json!({"id": p.id, "category": p.category, "description": p.description, "severity": p.severity.to_string(), "expected": p.expected}))
        .collect();
    give(serde_json::Value::from(list).to_string())
}

/// Runs check number `index` with the target file `config` (TOML). Returns the length of the
/// result (JSON, IFF-Sentinel's own ProbeResult); read it with `iff_take`.
///
/// # Safety
/// `config` must be valid for `len` bytes.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn iff_run(index: usize, config: *const u8, len: usize) -> usize {
    let text = String::from_utf8_lossy(unsafe { std::slice::from_raw_parts(config, len) }).into_owned();
    let result = (|| -> Result<String, String> {
        let config: TargetConfig = toml::from_str(&text).map_err(|e| e.to_string())?;
        config.validate_for_category(None).map_err(|e| e.to_string())?;
        let client = build_http_client().map_err(|e| e.to_string())?;
        let all = probes();
        let probe = all.get(index).ok_or("no such check")?;
        serde_json::to_string(&run_probe(probe, &client, &config)).map_err(|e| e.to_string())
    })();
    give(result.unwrap_or_else(|e| serde_json::json!({ "error": e }).to_string()))
}

/// Same requests and verdict as IFF-Sentinel's rate limit check, sent one after another.
fn rate_limiting_in_order(client: &reqwest::blocking::Client, config: &TargetConfig) -> CheckResult {
    let c = config.api_key.as_ref().ok_or_else(|| Stop::new("[api_key] is missing from the target file", ""))?;
    let url = &c.rate_limit_test_endpoint;
    let header = c.header_name.clone().unwrap_or_else(|| "Authorization".to_string());
    let request = || {
        let value = if header.eq_ignore_ascii_case("authorization") { format!("Bearer {}", c.valid_readonly_key) } else { c.valid_readonly_key.clone() };
        client.get(url).header(header.as_str(), value)
    };
    let baseline = request().send().map_err(|e| Stop::new("The rate limit endpoint could not be reached", e.to_string()))?.status().as_u16();
    if classify(baseline) != Reply::Accepted {
        return Err(Stop::new(
            format!("one normal request already failed (HTTP {baseline}). If it is 429, wait and run again"),
            format!("GET {url} returned HTTP {baseline}, expected 2xx"),
        ));
    }
    let count = c.rate_limit_request_count.max(1);
    let answers: Vec<Option<u16>> = (0..count).map(|_| request().send().map(|r| r.status().as_u16()).ok()).collect();
    let statuses: Vec<u16> = answers.iter().flatten().copied().collect();
    let failed = answers.len() - statuses.len();
    let limited = statuses.iter().filter(|s| matches!(s, 429 | 403)).count();
    let result = eval_rate_limiting(baseline, &statuses);
    let actual = match result {
        ResultStatus::Pass => format!("{limited} of {count} requests were slowed down or refused"),
        ResultStatus::Fail => format!("All {} requests were accepted at full speed", statuses.len()),
        ResultStatus::Error => "Could not check: the server had errors during the burst".to_string(),
    };
    let list = statuses.iter().map(u16::to_string).collect::<Vec<_>>().join(", ");
    Ok(Outcome {
        result,
        actual,
        evidence: format!("{count} requests, {failed} without an answer\nStatus codes: {list}"),
        request: Some(RequestSent {
            method: "GET".into(),
            url: url.clone(),
            headers: HashMap::from([(header.clone(), "[read-only key]".to_string())]),
            body: None,
        }),
    })
}
