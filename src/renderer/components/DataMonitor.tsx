import { useRef, useEffect, useState } from "react";
import type { TrackingResult } from "../hooks/useMediaPipe";

interface Props {
  result: TrackingResult;
}

export default function DataMonitor({ result }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [result, paused]);

  const lines: string[] = [];

  // Detection state
  lines.push(`/hand/left/detected ${result.hands.left ? 1 : 0}`);
  lines.push(`/hand/right/detected ${result.hands.right ? 1 : 0}`);
  lines.push(`/face/detected ${result.face.length > 0 ? 1 : 0}`);

  // Hands
  for (const side of ["left", "right"] as const) {
    const hand = result.hands[side];
    if (!hand) continue;
    lines.push(`/hand/${side}/gesture ${hand.gesture} (${hand.gestureScore.toFixed(2)})`);
    lines.push(`/hand/${side}/gesture/index ${hand.gestureIndex}`);
    for (const lm of hand.landmarks) {
      lines.push(`/hand/${side}/${lm.name}/x ${lm.x.toFixed(3)}`);
      lines.push(`/hand/${side}/${lm.name}/y ${lm.y.toFixed(3)}`);
    }
  }

  // Face
  for (const lm of result.face) {
    lines.push(`/face/${lm.name}/x ${lm.x.toFixed(3)}`);
    lines.push(`/face/${lm.name}/y ${lm.y.toFixed(3)}`);
  }

  return (
    <div className="space-y-1 flex-1 flex flex-col min-h-0">
      <div className="flex items-center justify-between">
        <label className="text-xs text-gray-400 uppercase tracking-wider">
          OSC Monitor
        </label>
        <button
          onClick={() => setPaused(!paused)}
          className="text-xs text-gray-500 hover:text-gray-300"
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 bg-gray-950 border border-gray-800 rounded p-2 overflow-y-auto monitor-scroll font-mono text-[10px] leading-tight text-gray-400 min-h-[100px]"
      >
        {lines.length === 0 ? (
          <span className="text-gray-600">No data</span>
        ) : (
          lines.map((line, i) => (
            <div key={i}>{line}</div>
          ))
        )}
      </div>
    </div>
  );
}
