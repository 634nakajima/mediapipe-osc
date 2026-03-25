import { useRef, useEffect, useState } from "react";
import type { TrackingResult } from "../hooks/useMediaPipe";
import { HAND_CONNECTIONS, FACE_CONNECTIONS } from "../lib/landmark-map";

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  result: TrackingResult;
  fps: number;
}

export default function CameraPreview({ videoRef, result, fps }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoSize, setVideoSize] = useState({ w: 640, h: 480 });

  // Track video size when stream changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onMeta = () => {
      if (video.videoWidth > 0) {
        setVideoSize({ w: video.videoWidth, h: video.videoHeight });
      }
    };
    video.addEventListener("loadedmetadata", onMeta);
    return () => video.removeEventListener("loadedmetadata", onMeta);
  }, [videoRef]);

  // Canvas overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = videoSize.w;
    const h = videoSize.h;
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);

    // Hands
    for (const side of ["left", "right"] as const) {
      const hand = result.hands[side];
      if (!hand) continue;
      const landmarks = hand.landmarks;

      ctx.strokeStyle = side === "left" ? "#22c55e" : "#3b82f6";
      ctx.lineWidth = 2;
      for (const [a, b] of HAND_CONNECTIONS) {
        if (a < landmarks.length && b < landmarks.length) {
          ctx.beginPath();
          ctx.moveTo(landmarks[a].x * w, landmarks[a].y * h);
          ctx.lineTo(landmarks[b].x * w, landmarks[b].y * h);
          ctx.stroke();
        }
      }

      ctx.fillStyle = side === "left" ? "#4ade80" : "#60a5fa";
      for (const lm of landmarks) {
        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw gesture label near wrist (counter-flip so text reads correctly)
      if (hand.gesture && hand.gesture !== "None" && landmarks.length > 0) {
        const wrist = landmarks[0];
        const labelX = wrist.x * w;
        const labelY = wrist.y * h + 24;
        const label = `${hand.gesture}`;
        ctx.save();
        ctx.translate(labelX, labelY);
        ctx.scale(-1, 1); // counter the CSS scaleX(-1)
        ctx.font = "bold 16px sans-serif";
        const textW = ctx.measureText(label).width;
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(-textW / 2 - 4, -14, textW + 8, 20);
        ctx.fillStyle = side === "left" ? "#4ade80" : "#60a5fa";
        ctx.textAlign = "center";
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }
    }

    // Face
    if (result.face.length > 0) {
      const faceMap = new Map(result.face.map((lm) => [lm.name, lm]));

      ctx.strokeStyle = "#06b6d4";
      ctx.lineWidth = 1.5;
      for (const [a, b] of FACE_CONNECTIONS) {
        const la = faceMap.get(a);
        const lb = faceMap.get(b);
        if (la && lb) {
          ctx.beginPath();
          ctx.moveTo(la.x * w, la.y * h);
          ctx.lineTo(lb.x * w, lb.y * h);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "#22d3ee";
      for (const lm of result.face) {
        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // FPS (counter-flip so text reads correctly)
    ctx.save();
    ctx.translate(w - 39, 20);
    ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(-31, -12, 62, 24);
    ctx.fillStyle = "#fff";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${fps} fps`, 0, 4);
    ctx.restore();
  }, [result, fps, videoSize]);

  return (
    <div style={{
      position: "relative",
      flex: 1,
      background: "#000",
      overflow: "hidden",
      maxWidth: "calc(100vw - 320px)",
    }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          transform: "scaleX(-1)",
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          transform: "scaleX(-1)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
