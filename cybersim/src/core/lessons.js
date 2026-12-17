// The course. Each task has a test that looks at the real simulation, so a
// tick means it happened, not that somebody clicked "done".
//
// A test receives: w (the network), r (measured results), end (run finished),
// saw (things done on screen, such as "flip1").
import { attackMode } from "./world.js";

const every = (w, type, key) => { const n = w.nodes.filter((x) => x.type === type); return n.length > 0 && n.every((x) => x.cfg[key]); };
const some = (w, type, key) => w.nodes.some((x) => x.type === type && x.cfg[key]);
const mode = (w, m) => w.nodes.some((n) => n.type === "attacker" && attackMode(w, n) === m);

export const LESSONS = [
  {
    id: "word", lab: "word", title: "One word on a wire", minutes: 6, topic: "ARINC 429",
    text: [
      "Many aircraft still move their most important numbers over ARINC 429, a bus from 1977. A sensor sends short packets of exactly 32 bits, called words. They go one way, along one pair of wires, to the units that need them.",
      "Each word says what it is, what the value is, and whether the value can be trusted. Look for the label 203: that is altitude.",
      "The last bit is for parity. The sender sets it so that the number of 1s is odd. If one bit is damaged on the way, the count becomes even and the receiver throws the word away.",
    ],
    note: "Parity finds accidents. It was never meant to find an attacker, who can simply set the parity bit again.",
    tasks: [
      ["Press Run and watch altitude reach the display.", ({ r }) => r.delivered > 20],
      ["Open any ARINC 429 word from the traffic list.", ({ saw }) => saw.has("open429")],
      ["Flip one bit. The parity check must fail.", ({ saw }) => saw.has("flip1")],
      ["Flip a second bit. The word passes the check, but is now wrong.", ({ saw }) => saw.has("flip2")],
    ],
    quiz: { q: "Two bits in a word are damaged. What does the receiver do?", a: ["Rejects the word", "Repairs the word", "Accepts a wrong value"], right: 2, why: "Two flips leave the number of 1s odd, so parity sees nothing wrong." },
  },
  {
    id: "wire", lab: "wire", parts: ["sensor"], title: "When the wire lies", minutes: 8, topic: "ARINC 429",
    text: [
      "An ARINC 429 word has 19 bits for data and no room for a signature. A receiver cannot ask \"who sent this?\" It believes the wire.",
      "In this lab a hidden box sits in the middle of one cable. After five seconds it starts to add 3,000 feet to every altitude, and repairs the parity bit each time.",
      "Aircraft answer this problem with more than one sensor. A cable is hard to protect, but it is much harder to change two or three cables in the same way at the same moment.",
    ],
    note: "The word \"wrong\" in the results is measured. The simulator knows the real altitude and compares it with the display 50 times a second.",
    tasks: [
      ["Run until the display is wrong and nothing warns the pilots.", ({ r }) => r.wrongSeconds > 1],
      ["Switch on Compare sensors, run again, and get the DISAGREE warning.", ({ w, r }) => some(w, "display", "crossCheck") && r.warnedSeconds > 1 && r.falseAccepted > 0],
      ["Add a third sensor wired to the display. Finish a run where the display is never wrong and never in doubt.", ({ w, r, end }) => end && w.nodes.filter((n) => n.type === "sensor").length >= 3 && r.falseAccepted > 0 && r.wrongSeconds === 0 && r.warnedSeconds === 0],
    ],
    quiz: { q: "Why are three sensors better than two?", a: ["Two can disagree, but cannot say which one is wrong", "Three sensors send data faster", "A third sensor repairs the cable"], right: 0, why: "With three, the middle value stays correct when one of them lies." },
  },
  {
    id: "network", lab: "network", title: "Many streams, one cable", minutes: 7, topic: "AFDX",
    text: [
      "Newer aircraft such as the Airbus A380 and the Boeing 787 use AFDX. It is Ethernet with strict rules, defined in ARINC 664 Part 7. One cable can carry hundreds of signals.",
      "Every stream is a virtual link, or VL, with one sender and a fixed route. Each VL has a BAG, the shortest time allowed between two of its frames: 1, 2, 4, 8, 16, 32, 64 or 128 milliseconds.",
      "Because every stream has a limit, engineers can work out the longest possible delay before the aircraft ever flies.",
    ],
    note: "Compare the speeds. The same altitude takes 320 µs as a word on ARINC 429, and about 30 µs through this whole network.",
    tasks: [
      ["Run, then open an AFDX frame from the traffic list.", ({ saw }) => saw.has("openafdx")],
      ["Finish a run with no data lost.", ({ r, end }) => end && r.delivered > 500 && r.lost === 0],
      ["Select a sensor, set its BAG to 128 ms, and run. It now sends about 8 frames a second.", ({ w, r }) => w.nodes.some((n) => n.type === "sensor" && n.cfg.bag === 128) && r.delivered > 20],
    ],
    quiz: { q: "What does the BAG of a virtual link set?", a: ["How long a frame may be", "The shortest time between two frames", "Which switch is used"], right: 1, why: "BAG stands for Bandwidth Allocation Gap. The length has its own limit, called Lmax." },
  },
  {
    id: "flood", lab: "flood", title: "Too much of everything", minutes: 8, topic: "AFDX",
    text: [
      "Two devices on this network are infected. They send the biggest frames they can, as fast as they can. They never touch the altitude data. They only take its place in the queue.",
      "The cable to the display carries 100 megabits a second and two devices push in 200. The switch keeps 64 frames waiting and throws the rest away, real or not.",
      "An AFDX switch solves this at the door. It gives every stream credit that refills at the agreed speed. A frame that finds no credit is dropped before it can join a queue. This is called policing.",
    ],
    note: "Real AFDX switches always police. You can switch it off here to see why the rule exists.",
    tasks: [
      ["Finish a run with no protection. See how much real data is lost.", ({ r, end }) => end && r.lost > 0.2],
      ["Switch on Speed limit. Finish a run with nothing lost.", ({ w, r, end }) => end && every(w, "switch", "policing") && r.lost === 0 && (r.drops["over speed limit"] ?? 0) > 1000],
      ["Remove one attacker, switch the limit off, and run. Nothing is lost now, but the delay grows at least 10 times.", ({ w, r, end }) => end && !some(w, "switch", "policing") && w.nodes.filter((n) => n.type === "attacker").length === 1 && r.lost < 0.05 && r.latencyMean > 300],
    ],
    quiz: { q: "Why does one attacker cause delay, and two cause loss?", a: ["Two attackers break the sensor", "One can just fill the cable. Two fill the queue as well", "Loss is random"], right: 1, why: "The queue only overflows when more goes in than can come out." },
  },
  {
    id: "spoof", lab: "spoof", title: "The wrong mouth", minutes: 9, topic: "AFDX",
    text: [
      "This time the infected device is quiet and clever. It sends altitude frames under the sensor's own stream number. The display cannot see the difference.",
      "AFDX frames carry a sequence number, but that was made to find lost frames. An attacker who sends faster than the sensor soon owns the sequence, and it is the real frames that look out of order.",
      "The switch knows something the display does not: which plug each stream should come from. With port binding, stream 101 is accepted from the sensor's own port and nowhere else.",
    ],
    note: "Signed sensor data is not part of AFDX. It is here so you can test the idea, and see one problem it does not solve.",
    tasks: [
      ["Run until the display is wrong with no warning.", ({ r }) => r.wrongSeconds > 1],
      ["Switch on only Signed sensor data. The lies stop, but the display often has NO DATA. Finish the run.", ({ w, r, end }) => end && every(w, "display", "auth") && !some(w, "switch", "binding") && r.wrongSeconds === 0 && r.warnedSeconds > 2],
      ["Switch on only Port binding. Finish a run with the correct altitude all the way.", ({ w, r, end }) => end && every(w, "switch", "binding") && !some(w, "display", "auth") && r.wrongSeconds === 0 && r.warnedSeconds === 0 && r.falseRejected > 100],
    ],
    quiz: { q: "Why was signing alone not enough here?", a: ["The key was too short", "Forged frames were rejected, but still upset the sequence so real ones were lost", "The display does not read signatures"], right: 1, why: "A signature protects the truth. It does not protect the delivery." },
  },
  {
    id: "twin", lab: "twin", title: "Cut the cable", minutes: 6, topic: "AFDX",
    text: [
      "Aircraft must keep working when something breaks. AFDX builds the whole network twice. The sensor sends each frame on network A and on network B at the same time.",
      "The display uses whichever copy arrives first and ignores the second. Nobody has to notice the fault and switch over, so there is no gap.",
      "In this lab the cable from the sensor to switch A is cut after eight seconds.",
    ],
    note: "Two networks protect against a broken cable, not against a lying sensor. Both copies would carry the same lie.",
    tasks: [
      ["Finish a run. The cable breaks and no data is lost.", ({ w, r, end }) => end && (r.drops["cable cut"] ?? 0) > 100 && r.lost === 0],
      ["Select a cable on network B, set it to be cut too, and finish a run. The display must show NO DATA.", ({ w, r, end }) => end && w.links.filter((l) => l.cutAt !== null).length >= 2 && r.warnedSeconds > 1],
    ],
    quiz: { q: "Network A fails. How long is the display without data?", a: ["Until the pilot changes network", "About one second", "No time at all"], right: 2, why: "Copies were already arriving on network B." },
  },
  {
    id: "acars", lab: "acars", title: "A message from nobody", minutes: 9, topic: "ACARS",
    text: [
      "ACARS carries short text messages between an aircraft and the ground: weather, gates, flight plans. It began in 1978 and runs at 2,400 bits a second.",
      "Classic ACARS is plain text on an open radio channel. Anyone with a cheap receiver can read it, and nothing in a message proves who sent it.",
      "A signature can fix that. Sender and receiver share a secret key, and the sender adds a code worked out from the key and the text. A counter goes in as well, so that an old message cannot be used again.",
    ],
    note: "A real standard for this exists, ARINC 823, but many aircraft do not use it. This lab uses the same idea with HMAC-SHA-256. The simulator never transmits anything.",
    tasks: [
      ["Run until the false message is on the cockpit screen.", ({ r }) => r.fakeShown > 0],
      ["Switch on Signed messages. Finish a run with real messages shown and no false ones.", ({ w, r, end }) => end && some(w, "radio", "auth") && mode(w, "fake") && r.fakeShown === 0 && r.messagesShown >= 4],
      ["Change the attack to Listen and finish a run. The signed text can still be read.", ({ w, r, end }) => end && mode(w, "listen") && some(w, "radio", "auth") && r.overheard > 0],
      ["Switch on Encrypted messages. Finish a run where the listener reads nothing.", ({ w, r, end }) => end && mode(w, "listen") && some(w, "radio", "encrypt") && r.overheard === 0 && r.unreadable > 0],
    ],
    quiz: { q: "A correct, signed message is recorded and sent again. What stops it?", a: ["The counter inside the message", "The checksum", "The radio channel"], right: 0, why: "The signature is still valid. Only the counter shows that the message is old." },
  },
  {
    id: "adsb", lab: "adsb", title: "The ghost on the scope", minutes: 8, topic: "ADS-B",
    text: [
      "With ADS-B an aircraft works out its own position by satellite and broadcasts it about twice a second. Controllers and other aircraft listen. It has no signature and no encryption.",
      "The attacker here sends perfectly formed messages for an aircraft that does not exist. The check code is correct, so the scope draws it.",
      "The text of the message can lie, but the radio wave cannot. It reaches four ground receivers at slightly different times, and those times show where it really came from. This is called multilateration.",
    ],
    note: "Light travels about 300 metres in a microsecond. The receivers here agree on the time to about 0.05 µs, and a claim that is more than 1 µs out is refused.",
    tasks: [
      ["Run until the ghost aircraft is on the scope.", ({ r }) => r.ghostSeconds > 1],
      ["Switch on Check positions. Finish a run where the ghost is marked and both real aircraft stay normal.", ({ w, r, end }) => end && some(w, "atc", "mlat") && r.ghostsFlagged > 0 && r.ghostSeconds === 0 && r.realFlagged === 0],
      ["Change the attack to Jam the radio and finish a run. Checking positions does not help against this one.", ({ w, r, end }) => end && mode(w, "jam") && some(w, "atc", "mlat") && r.damagedRejected > 10],
    ],
    quiz: { q: "Why does the ghost pass the 24-bit check?", a: ["The check only finds damage, and anyone can calculate it", "The check is switched off", "The attacker knows a secret key"], right: 0, why: "The method is public. A check code is not a signature." },
  },
  {
    id: "aircraft", lab: "aircraft", title: "Final: defend the aircraft", minutes: 15, topic: "Everything",
    text: [
      "Five attackers are working on one aircraft at the same time, and every protection is off. One sits inside a cable, one floods, one pretends to be a sensor, one sends false messages and one draws a ghost.",
      "Run it once and see how bad it is. Then use Results to test the protections one at a time, and decide which ones this aircraft needs.",
    ],
    note: "You are done when the crew and the controller see only the truth, for a whole run.",
    tasks: [
      ["Finish one run with no protection.", ({ r, end }) => end && r.wrongSeconds > 1 && r.fakeShown > 0 && r.ghostSeconds > 1],
      ["Compare the protections in Results.", ({ saw }) => saw.has("compare")],
      ["Protect the display: never wrong, never without data.", ({ w, r, end }) => end && w.nodes.filter((n) => n.type === "attacker").length >= 5 && r.attacked && r.wrongSeconds === 0 && r.warnedSeconds === 0],
      ["Protect the messages: no false message on the screen.", ({ w, r, end }) => end && mode(w, "fake") && r.fakeShown === 0 && r.messagesShown >= 4],
      ["Protect the scope: the ghost is marked and the real aircraft is not.", ({ w, r, end }) => end && mode(w, "ghost") && r.ghostSeconds === 0 && r.ghostsFlagged > 0 && r.realFlagged === 0],
    ],
    quiz: { q: "Which sentence is true?", a: ["One strong protection is enough", "Each protection stops some attacks, so they are used in layers", "More sensors stop every attack"], right: 1, why: "You measured it yourself: no single switch fixed this aircraft." },
  },
];

export const GLOSSARY = [
  ["ACARS", "Text messages between aircraft and ground, since 1978."],
  ["ADS-B", "An aircraft's regular broadcast of its identity, position and speed."],
  ["AFDX", "Ethernet with fixed routes and limits, for aircraft. Also called ARINC 664 Part 7."],
  ["ARINC 429", "A one-way bus that sends 32-bit words. First published in 1977."],
  ["BAG", "The shortest time allowed between two frames of one virtual link."],
  ["Checksum", "Extra bits that show if data was damaged. They do not show who sent it."],
  ["CRC", "A common kind of checksum."],
  ["HMAC", "A signature made from a message and a shared secret key."],
  ["Jitter", "How much the timing of frames moves around."],
  ["Label", "The part of an ARINC 429 word that says what the value means."],
  ["Multilateration", "Finding where a radio signal came from by comparing arrival times."],
  ["Parity", "One bit that makes the number of 1s odd."],
  ["Policing", "Dropping frames that go over the agreed speed."],
  ["Port binding", "Accepting a stream only from the plug it belongs to."],
  ["Replay", "Sending a recorded real message again later."],
  ["Spoofing", "Pretending to be another sender."],
  ["SSM", "Two bits in an ARINC 429 word that give the status of the value."],
  ["Virtual link", "One stream of AFDX data with one sender and a fixed route."],
];

/** Which tasks of a lesson are true right now. */
export function checkTasks(lesson, ctx) {
  return lesson.tasks.map(([, test]) => { try { return Boolean(test(ctx)); } catch { return false; } });
}
