import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, Img, Series, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

loadFont({ family: "Archivo", url: staticFile("archivo.woff2"), weight: "100 900", stretch: "62% 125%" });

// The site's colours
export const C = { bg: "#08090a", surface: "#121314", raise: "#1b1c1e", line: "#3a3e42", text: "#f4f2ed", muted: "#a6a49d", signal: "#ff5a1f", sky: "#8fb4d9", ink: "#120803", bad: "#ff7a6b", good: "#5fd08a" };
const MONO = 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", monospace';
const out = Easing.bezier(0.16, 1, 0.3, 1);
const both = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 to 1, starting at `at` seconds and taking `len` seconds */
export const useRise = (at = 0, len = 0.6) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  return interpolate(f, [at * fps, (at + len) * fps], [0, 1], { ...both, easing: out });
};

const Words: React.FC<{ children: string; at?: number; style?: React.CSSProperties }> = ({ children, at = 0, style }) => {
  const k = useRise(at);
  return <div style={{ overflow: "hidden", paddingBottom: "0.14em", marginBottom: "-0.14em" }}><div style={{ translate: `0 ${(1 - k) * 110}%`, ...style }}>{children}</div></div>;
};

export const Title: React.FC<{ name: string; line: string }> = ({ name, line }) => {
  const k = useRise(0.1, 0.9);
  return (
    <AbsoluteFill style={{ background: C.bg, padding: "0 90px", justifyContent: "center" }}>
      <Words style={{ fontSize: name.length > 9 ? 122 : 168, whiteSpace: "nowrap", fontWeight: 880, fontStretch: "112%", letterSpacing: "-0.035em", lineHeight: 1, color: C.text }}>{name}</Words>
      <div style={{ height: 8, width: 1100 * k, background: C.signal, margin: "30px 0 34px" }} />
      <Words at={0.35} style={{ fontSize: 50, fontWeight: 600, lineHeight: 1.2, color: C.muted }}>{line}</Words>
    </AbsoluteFill>
  );
};

export const End: React.FC<{ name: string; repo?: string; note?: string }> = ({ name, repo, note }) => (
  <AbsoluteFill style={{ background: C.signal, padding: "0 90px", justifyContent: "center", color: C.ink }}>
    <Words style={{ fontSize: name.length > 9 ? 122 : 150, whiteSpace: "nowrap", fontWeight: 880, fontStretch: "112%", letterSpacing: "-0.035em", lineHeight: 1 }}>{name}</Words>
    <div style={{ height: 34 }} />
    <Words at={0.2} style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.25 }}>{repo ? "github.com/muhammadabuzarqureshi" : "muhammadabuzarqureshi.github.io"}</Words>
    {repo ? <Words at={0.28} style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.25 }}>{`/${repo}`}</Words> : null}
    {note ? <div style={{ marginTop: 30, fontSize: 36, fontWeight: 600 }}>{note}</div> : null}
  </AbsoluteFill>
);

/** A caption on top and something to look at below it */
export const Scene: React.FC<{ caption: string; children: React.ReactNode }> = ({ caption, children }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <div style={{ padding: "44px 64px 0" }}><Words style={{ fontSize: 54, fontWeight: 800, fontStretch: "106%", letterSpacing: "-0.02em", lineHeight: 1.12, color: C.text, whiteSpace: "nowrap" }}>{caption}</Words></div>
    <div style={{ position: "absolute", left: 64, right: 64, top: 146, bottom: 44 }}>{children}</div>
  </AbsoluteFill>
);

type Region = [x: number, y: number, width: number];
const W = 1152, H = 530;

/** Screenshots of a 1280x720 app. The view moves from one region to another. */
export const Screen: React.FC<{ shots: string[]; from?: Region; to?: Region; move?: [number, number] }> = ({ shots, from = [0, 0, 1280], to = from, move = [0.7, 1.7] }) => {
  const f = useCurrentFrame(), { fps, durationInFrames } = useVideoConfig();
  const at = (i: number) => interpolate(f, [move[0] * fps, move[1] * fps], [from[i], to[i]], { ...both, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const s = W / at(2), k = useRise(0.05, 0.7);
  const n = Math.min(shots.length - 1, Math.floor(f / (durationInFrames / shots.length)));
  return (
    <div style={{ width: W, height: H, overflow: "hidden", borderRadius: 18, boxShadow: `0 0 0 2px ${C.line}`, translate: `0 ${(1 - k) * 60}px`, opacity: k }}>
      {shots.map((x, i) => <Img key={x} src={staticFile(`${x}.webp`)} style={{ position: "absolute", width: 1280, height: 720, maxWidth: "none", transformOrigin: "0 0", transform: `scale(${s}) translate(${-at(0)}px, ${-at(1)}px)`, visibility: i === n ? "visible" : "hidden" }} />)}
    </div>
  );
};

export type Line = { t: string; c?: string; at: number };

/** The first line is typed, the others appear at their time */
export const Terminal: React.FC<{ cmd: string; lines: Line[]; size?: number }> = ({ cmd, lines, size = 30 }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const typed = Math.floor(interpolate(f, [0.3 * fps, 1.2 * fps], [0, cmd.length], both));
  return (
    <div style={{ width: W, height: H, boxSizing: "border-box", borderRadius: 18, background: "#0b0d0e", boxShadow: `0 0 0 2px ${C.line}`, padding: "30px 36px", fontFamily: MONO, fontSize: size, lineHeight: 1.38, color: "#d9d6ce", whiteSpace: "pre", overflow: "hidden" }}>
      <div><span style={{ color: C.signal, fontWeight: 700 }}>$ </span>{cmd.slice(0, typed)}<span style={{ background: f % 30 < 16 ? C.text : "transparent" }}> </span></div>
      {lines.map((l, i) => <div key={i} style={{ color: l.c, visibility: f >= l.at * fps ? "visible" : "hidden" }}>{l.t || " "}</div>)}
    </div>
  );
};

export const Reel: React.FC<{ parts: [seconds: number, scene: React.ReactNode][] }> = ({ parts }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ fontFamily: "Archivo, Arial, sans-serif", background: C.bg }}>
      <Series>{parts.map(([s, scene], i) => <Series.Sequence key={i} durationInFrames={Math.round(s * fps)}>{scene}</Series.Sequence>)}</Series>
    </AbsoluteFill>
  );
};
