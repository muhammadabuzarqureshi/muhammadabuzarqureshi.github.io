import React from "react";
import { Composition } from "remotion";
import { Reel } from "./parts";
import { REELS } from "./reels";

const FPS = 30;

export const Root: React.FC = () => (
  <>
    {Object.entries(REELS).map(([id, parts]) => (
      <Composition key={id} id={id} component={() => <Reel parts={parts} />} width={1280} height={720} fps={FPS}
        durationInFrames={parts.reduce((n, [s]) => n + Math.round(s * FPS), 0)} />
    ))}
  </>
);
