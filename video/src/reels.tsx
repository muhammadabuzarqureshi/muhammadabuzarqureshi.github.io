import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, End, Scene, Screen, Terminal, Title, useRise } from "./parts";

type Parts = [seconds: number, scene: React.ReactNode][];
const mid = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------------------------------------------------------------- IFF-Sentinel: lines copied from a real run */
const FAILS = ["oauth_state_replay", "oauth_pkce_stripping", "oauth_redirect_uri_manipulation", "oauth_token_leakage_referrer", "oauth_refresh_token_reuse", "oauth_id_token_validation", "api_key_scope_escalation"];
const sentinel: Parts = [
  [2.8, <Title name="IFF-Sentinel" line="It attacks your own login server." />],
  [4.6, <Scene caption="One command sends 14 attacks"><Terminal cmd="python cli/sentinel.py demo" lines={[
    ...FAILS.map((t, i) => ({ t: `  ${t.padEnd(34)}FAIL`, c: C.bad, at: 1.5 + i * 0.14 })),
    { t: "  api_key_entropy_check             PASS", c: C.good, at: 2.5 }, { t: "  ...", c: C.muted, at: 2.65 }, { t: "4 passed, 10 failed, 0 could not be checked", c: C.text, at: 2.9 }]} /></Scene>],
  [4, <Scene caption="This demo server let 10 of them in"><Screen shots={["iff-before"]} to={[560, 0, 720]} /></Scene>],
  [4.2, <Scene caption="Every problem comes with a fix"><Screen shots={["iff-before"]} from={[815, 245, 465]} to={[815, 330, 465]} move={[1.6, 2.8]} /></Scene>],
  [4.2, <Scene caption="Close the holes and all 14 pass"><Screen shots={["iff-after"]} to={[560, 0, 720]} /></Scene>],
  [3, <End name="IFF-Sentinel" repo="IFF-Sentinel" />],
];

/* ---------------------------------------------------------------- NullPath */
const MESSAGES: [string, number][] = [["Hi Bob", 150], ["Running late, see you at 8", 420], ["The contract is attached, please sign both copies today", 820]];
const Lengths: React.FC<{ even?: boolean }> = ({ even }) => {
  const grow = useRise(1.1, 0.9);
  return <div style={{ display: "grid", gap: 30, paddingTop: 10 }}>{MESSAGES.map(([text, w], i) => (
    <div key={text}>
      <div style={{ fontSize: 34, fontWeight: 600, color: C.muted, marginBottom: 12 }}>{text}</div>
      <div style={{ height: 74, width: even ? w + (1152 - w) * grow : w * useRise(0.3 + i * 0.25), borderRadius: 12, background: even ? C.signal : C.sky, display: "flex", alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
        {even ? <span style={{ color: C.ink, fontWeight: 760, fontSize: 36, paddingRight: 24, opacity: grow, whiteSpace: "nowrap" }}>1,024 bytes</span> : null}
      </div>
    </div>))}</div>;
};
const Decoys: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const reveal = interpolate(f, [2.3 * fps, 2.7 * fps], [0, 1], mid);
  return <div style={{ display: "grid", gap: 20 }}>{[0, 1, 2, 3].map((i) => {
    const real = i === 2, k = useRise(0.2 + i * 0.16);
    return <div key={i} style={{ position: "relative", height: 108, borderRadius: 14, background: C.raise, boxShadow: `inset 0 0 0 3px ${C.line}`, translate: `${(1 - k) * -80}px 0`, opacity: k, overflow: "hidden" }}>
      {real ? <div style={{ position: "absolute", inset: 0, width: `${reveal * 100}%`, background: C.signal }} /> : null}
      <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", height: "100%", padding: "0 36px", fontSize: 40, fontWeight: 740, color: real && reveal > 0.5 ? C.ink : C.text }}>
        <span>1,024 bytes</span><span style={{ opacity: reveal, color: real ? C.ink : C.muted }}>{real ? "real" : "decoy"}</span>
      </div>
    </div>;
  })}</div>;
};
const nullpath: Parts = [
  [2.8, <Title name="NullPath" line="An experiment in hiding message sizes." />],
  [3.8, <Scene caption="Encryption hides words, not length"><Lengths /></Scene>],
  [3.6, <Scene caption="NullPath makes every message equal"><Lengths even /></Scene>],
  [4.8, <Scene caption="Then it hides the real one among decoys"><Decoys /></Scene>],
  [3.4, <Scene caption="Tested on Linux, Windows and macOS"><Terminal size={46} cmd="cargo run --example conversation" lines={[{ t: "Both messages arrived.", c: C.good, at: 1.7 }]} /></Scene>],
  [3.6, <End name="NullPath" repo="NullPath" note="For learning and experiments." />],
];

/* ---------------------------------------------------------------- Jarvis */
const Box: React.FC<{ at: number; title: string; sub: string; hot?: boolean }> = ({ at, title, sub, hot }) => {
  const k = useRise(at);
  return <div style={{ flex: 1, borderRadius: 14, padding: "30px 28px", background: hot ? C.signal : C.raise, color: hot ? C.ink : C.text, opacity: k, translate: `0 ${(1 - k) * 40}px` }}>
    <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.1 }}>{title}</div><div style={{ fontSize: 30, marginTop: 10, color: hot ? C.ink : C.muted }}>{sub}</div></div>;
};
const Local: React.FC = () => (
  <div style={{ height: 470, boxSizing: "border-box", border: `4px solid ${C.sky}`, borderRadius: 24, padding: "34px 36px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
    <div style={{ fontSize: 42, fontWeight: 760, color: C.sky }}>Your computer</div>
    <div style={{ display: "flex", gap: 22 }}><Box at={0.5} title="Web app" sub="React" /><Box at={0.9} title="Local server" sub="Node.js" /><Box at={1.3} title="AI model" sub="Ollama" hot /></div>
    <div style={{ fontSize: 32, color: C.muted }}>That is the default. Online features are optional.</div>
  </div>
);
const Auto: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), n = Math.min(2, Math.floor(f / (1.25 * fps)));
  return <div style={{ display: "grid", gap: 22 }}>{[["Code", "Write a function"], ["Problem", "Solve this puzzle"], ["Chat", "Tell me about Lahore"]].map(([a, b], i) => (
    <div key={a} style={{ height: 140, borderRadius: 16, padding: "0 40px", display: "flex", alignItems: "center", justifyContent: "space-between", background: i === n ? C.signal : C.raise, color: i === n ? C.ink : C.text }}>
      <span style={{ fontSize: 56, fontWeight: 840 }}>{a}</span><span style={{ fontSize: 38, fontWeight: 560, opacity: i === n ? 1 : 0.6 }}>{b}</span></div>))}</div>;
};
const jarvis: Parts = [
  [2.8, <Title name="Jarvis" line="An AI assistant that runs on your own computer." />],
  [4.2, <Scene caption="Type a command, or say it"><Screen shots={["jarvis-idle", "jarvis-typed"]} to={[300, 400, 680]} move={[0.6, 1.8]} /></Scene>],
  [4.4, <Scene caption="Messages stay on your computer"><Local /></Scene>],
  [3.9, <Scene caption="AUTO picks a model for each question"><Auto /></Scene>],
  [4, <Scene caption="Use it in the browser, a terminal or by voice"><Terminal size={46} cmd="jarvis            # web app" lines={[{ t: "$ jarvis chat       # terminal", at: 1.6 }, { t: '$ python jarvis.py  # say "Jarvis"', at: 2.2 }]} /></Scene>],
  [3, <End name="Jarvis" repo="jarvis-ai-system" />],
];

/* ---------------------------------------------------------------- PackFocus-Bot */
const packfocus: Parts = [
  [2.8, <Title name="PackFocus-Bot" line="A chat assistant for packaging companies." />],
  [3, <Scene caption="It sits in the corner of your website"><Screen shots={["pack-page", "pack-0"]} /></Scene>],
  [3.6, <Scene caption="A customer uploads their logo"><Screen shots={["pack-logo-0", "pack-logo-1"]} from={[800, 305, 480]} to={[800, 222, 480]} move={[1.5, 2]} /></Scene>],
  [4.4, <Scene caption="They design the box in four steps"><Screen shots={["pack-1", "pack-2", "pack-3", "pack-4"]} from={[800, 92, 480]} /></Scene>],
  [3.6, <Scene caption="And see that logo on it"><Screen shots={["pack-5"]} from={[800, 92, 480]} to={[880, 148, 320]} move={[0.9, 2]} /></Scene>],
  [4, <Scene caption="With a Gemini key, the picture looks real"><Screen shots={["pack-real"]} from={[0, 66, 1280]} to={[60, 90, 1160]} move={[0.8, 3.4]} /></Scene>],
  [3.2, <Scene caption="Then they ask for a quote"><Screen shots={["pack-6"]} from={[800, 100, 480]} to={[800, 280, 480]} /></Scene>],
  [3, <End name="PackFocus-Bot" repo="PackFocus-Bot" />],
];

/* ---------------------------------------------------------------- Rosta: a made-up company. The CV result is from rosta/timeline.py */
const CV: [string, number, number, string][] = [["Full-time degree", 0, 34, "35 h"], ["Full-time job", 4, 25, "40 h"], ["Second full-time job", 6, 22, "40 h"]];
const Impossible: React.FC = () => {
  const verdict = useRise(1.9);
  return <div style={{ display: "grid", gap: 20 }}>
    {CV.map(([name, from, months, hours], i) => <div key={name} style={{ height: 96, marginLeft: from * 33.8, width: months * 33.8 * useRise(0.3 + i * 0.35), borderRadius: 12, background: i ? C.sky : C.raise, color: i ? C.ink : C.text, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", boxSizing: "border-box", fontSize: 38, fontWeight: 740, whiteSpace: "nowrap", overflow: "hidden" }}><span>{name}</span><span>{hours}</span></div>)}
    <div style={{ marginTop: 14, borderRadius: 14, padding: "26px 32px", background: C.signal, color: C.ink, fontSize: 54, fontWeight: 840, letterSpacing: "-0.02em", opacity: verdict, translate: `0 ${(1 - verdict) * 40}px` }}>115 hours a week, for 22 months</div>
  </div>;
};
const rosta: Parts = [
  [2.8, <Title name="Rosta" line="An HR system, from the first CV to payday." />],
  [3.8, <Scene caption="People apply, then talk to an AI interviewer"><Screen shots={["hr-careers"]} to={[645, 100, 575]} /></Scene>],
  [4.8, <Scene caption="It notices when a CV can't be true"><Impossible /></Scene>],
  [3.6, <Scene caption="New people join the staff list"><Screen shots={["hr-people"]} from={[250, 0, 1030]} to={[270, 130, 760]} /></Scene>],
  [4, <Scene caption="It works out pay and tax"><Screen shots={["hr-pay-people"]} from={[250, 0, 1030]} to={[592, 190, 688]} /></Scene>],
  [4.4, <Scene caption="It points out what looks wrong"><Screen shots={["hr-pay-anomalies"]} from={[250, 0, 1030]} to={[275, 200, 900]} /></Scene>],
  [4, <Scene caption="A person approves, then it's ready to pay"><Screen shots={["hr-pay-approved", "hr-pay-payout"]} from={[250, 0, 800]} /></Scene>],
  [3, <End name="Rosta" note="Shown with a made-up company." />],
];

/* ---------------------------------------------------------------- CyberSim: every picture is a real run */
const SHEET: [number, number, number] = [302, 88, 676];
const cybersim: Parts = [
  [2.8, <Title name="CyberSim" line="A network lab for aircraft." />],
  [3.4, <Scene caption="Draw how the aircraft's systems talk"><Screen shots={["csim-0", "csim-1"]} from={SHEET} /></Scene>],
  [3.4, <Scene caption="Then one device starts to lie"><Screen shots={["csim-2"]} from={SHEET} /></Scene>],
  [4.2, <Scene caption="The pilots see a false altitude"><Screen shots={["csim-2"]} from={SHEET} to={[956, 51, 324]} move={[0.3, 1.2]} /></Scene>],
  [4.4, <Scene caption="Switch on a protection and try again"><Screen shots={["csim-3"]} from={[978, 250, 302]} to={SHEET} move={[1.5, 2.5]} /></Scene>],
  [3.8, <Scene caption="Open any message and see its bits"><Screen shots={["csim-bits"]} from={[302, 420, 676]} /></Scene>],
  [4, <Scene caption="Compare every protection by numbers"><Screen shots={["csim-results"]} from={[100, 60, 1080]} to={[100, 310, 800]} /></Scene>],
  [3, <End name="CyberSim" note="A simulation. Nothing is transmitted." />],
];

/* ---------------------------------------------------------------- Service CRM: a made-up company */
const crm: Parts = [
  [2.8, <Title name="Service CRM" line="It runs a repair company's day." />],
  [3.4, <Scene caption="A customer asks for a repair online"><Screen shots={["crm-request"]} to={[190, 125, 900]} /></Scene>],
  [3.8, <Scene caption="The office sends a technician"><Screen shots={["crm-jobs"]} to={[280, 150, 980]} /></Scene>],
  [3.4, <Scene caption="The technician sees the job"><Screen shots={["crm-tech"]} to={[270, 150, 1000]} /></Scene>],
  [3.6, <Scene caption="Then makes the invoice"><Screen shots={["crm-invoice"]} from={[190, 20, 900]} to={[265, 230, 745]} /></Scene>],
  [4, <Scene caption="Their pay is worked out for them"><Screen shots={["crm-earn"]} from={[250, 20, 1030]} to={[280, 130, 980]} /></Scene>],
  [3, <End name="Service CRM" note="Shown with a made-up company." />],
];

/* ---------------------------------------------------------------- Achivex Search */
const achivex: Parts = [
  [2.8, <Title name="Achivex Search" line="A search engine you host yourself." />],
  [3.6, <Scene caption="Give it a page to crawl"><Screen shots={["ach-crawl"]} to={[40, 190, 620]} /></Scene>],
  [4, <Scene caption="It checks the page for SEO problems"><Screen shots={["ach-crawled"]} to={[650, 225, 610]} /></Scene>],
  [3.2, <Scene caption="Search your own index"><Screen shots={["ach-home", "ach-typed"]} from={[260, 200, 760]} /></Scene>],
  [4.4, <Scene caption="Every result shows its score"><Screen shots={["ach-results"]} to={[50, 180, 820]} /></Scene>],
  [3, <End name="Achivex Search" repo="achivex-search-engine" />],
];

/* ---------------------------------------------------------------- PQ-Serve: terminal lines copied from real runs */
const Lock: React.FC<{ at: number; title: string; sub: string; open: boolean }> = ({ at, title, sub, open }) => {
  const k = useRise(at), later = useRise(2.3, 0.5);
  return <div style={{ flex: 1, borderRadius: 18, padding: "34px 34px", background: C.raise, opacity: k, translate: `0 ${(1 - k) * 40}px`, display: "flex", flexDirection: "column", gap: 18 }}>
    <div style={{ fontSize: 30, color: C.muted, fontWeight: 600 }}>{sub}</div>
    <div style={{ fontSize: 42, fontWeight: 820, lineHeight: 1.1, color: C.text, whiteSpace: "nowrap" }}>{title}</div>
    <div style={{ marginTop: 26, fontSize: 28, color: C.muted }}>Recorded today</div>
    <div style={{ borderRadius: 12, padding: "22px 26px", fontSize: 42, fontWeight: 820, background: open ? C.bad : C.good, color: C.ink, opacity: later, scale: `${0.9 + later * 0.1}` }}>
      {open ? "Opened by a quantum computer" : "Still locked"}</div>
  </div>;
};
const Harvest: React.FC = () => (
  <div style={{ display: "flex", gap: 28, height: 470 }}>
    <Lock at={0.3} sub="Classical key exchange" title="X25519 only" open />
    <Lock at={0.6} sub="Post-quantum key exchange" title="X25519 + ML-KEM-768" open={false} />
  </div>
);
const Hybrid: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const join = interpolate(f, [1.3 * fps, 2.1 * fps], [0, 1], mid), key = useRise(2.2);
  const half = (name: string, sub: string, side: number) => (
    <div style={{ width: 520, height: 170, borderRadius: 16, background: side < 0 ? C.sky : C.raise, color: side < 0 ? C.ink : C.text, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 34px", boxSizing: "border-box", translate: `${-side * join * 24}px 0` }}>
      <div style={{ fontSize: 50, fontWeight: 840 }}>{name}</div><div style={{ fontSize: 30, fontWeight: 560, opacity: 0.8 }}>{sub}</div></div>);
  return <div style={{ display: "grid", gap: 34, paddingTop: 10 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>{half("X25519", "Proven classical method", -1)}<span style={{ fontSize: 80, fontWeight: 840, color: C.muted }}>+</span>{half("ML-KEM-768", "NIST FIPS 203, post-quantum", 1)}</div>
    <div style={{ borderRadius: 16, padding: "30px 34px", background: C.signal, color: C.ink, opacity: key, translate: `0 ${(1 - key) * 40}px` }}>
      <div style={{ fontSize: 56, fontWeight: 860, letterSpacing: "-0.02em" }}>One shared key</div>
      <div style={{ fontSize: 32, fontWeight: 600 }}>To read the traffic, an attacker must break both.</div></div>
  </div>;
};
const pqserve: Parts = [
  [2.8, <Title name="PQ-Serve" line="My portfolio, served by Rust over post-quantum TLS." />],
  [4.6, <Scene caption="Traffic recorded today can be opened later"><Harvest /></Scene>],
  [4.2, <Scene caption="So the key comes from two methods"><Hybrid /></Scene>],
  [4, <Scene caption="Chrome picks it on its own"><Screen shots={["rs-pq"]} to={[250, 370, 740]} move={[0.8, 2.2]} /></Scene>],
  [4.6, <Scene caption="One command checks any site"><Terminal size={28} cmd="pqcheck localhost:8443 muhammadabuzarqureshi.github.io google.com" lines={[
    { t: "localhost:8443", at: 1.4 }, { t: "  post-quantum   YES  X25519MLKEM768", c: C.good, at: 1.6 },
    { t: "muhammadabuzarqureshi.github.io", at: 2.1 }, { t: "  post-quantum   YES  X25519MLKEM768", c: C.good, at: 2.3 },
    { t: "google.com", at: 2.8 }, { t: "  post-quantum   YES  X25519MLKEM768", c: C.good, at: 3.0 }]} /></Scene>],
  [4.6, <Scene caption="Every trick gets nothing"><Terminal size={32} cmd="curl https://localhost:8443/<attack>" lines={[
    ...([["/../Cargo.toml", "404"], ["/%2e%2e/Cargo.toml", "404"], ["/.git/config", "404"], ["//evil.com/", "404"], ["POST /", "405"], ["400 requests at once", "92 x 429"], ["TLS 1.2 handshake", "refused"]] as const)
      .map(([a, b], i) => ({ t: `  ${a.padEnd(26)}${b}`, c: C.bad, at: 1.4 + i * 0.3 }))]} /></Scene>],
  [3.8, <Scene caption="Locked down beyond TLS"><Screen shots={["rs-pq-list"]} from={[250, 0, 800]} to={[250, 60, 800]} move={[0.5, 3]} /></Scene>],
  [3, <End name="PQ-Serve" note="Rust · rustls · ML-KEM-768" />],
];

// The ids are the file names on the site
export const REELS: Record<string, Parts> = { "pq-serve": pqserve, rosta, cybersim, "service-crm": crm, "iff-sentinel": sentinel, nullpath, jarvis, packfocus, achivex };
