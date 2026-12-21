// Renders every video into assets/video. One only: node render.mjs jarvis
import { execSync } from "node:child_process";

const all = ["pq-serve", "rosta", "cybersim", "service-crm", "iff-sentinel", "nullpath", "jarvis", "packfocus", "achivex"];
for (const id of process.argv[2] ? [process.argv[2]] : all) {
  execSync(`npx remotion render src/index.ts ${id} ../assets/video/${id}.mp4 --codec=h264 --crf=24 --muted --log=error`, { stdio: "inherit" });
}
