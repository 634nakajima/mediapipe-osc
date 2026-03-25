import { useRef, useEffect, useCallback, useState } from "react";
import {
  FilesetResolver,
  GestureRecognizer,
  FaceLandmarker,
} from "@mediapipe/tasks-vision";
import { HAND_LANDMARK_NAMES, FACE_LANDMARKS } from "../lib/landmark-map";
import { ExponentialSmoother } from "../lib/smoothing";

const GESTURE_NAMES = [
  "None",
  "Closed_Fist",
  "Open_Palm",
  "Pointing_Up",
  "Thumb_Down",
  "Thumb_Up",
  "Victory",
  "ILoveYou",
] as const;

declare global {
  interface Window {
    api: {
      sendLandmarks: (data: unknown) => void;
      getSendStatus: () => Promise<unknown>;
      getReceiveStatus: () => Promise<unknown>;
      updateSendConfig: (host: string, port: number) => Promise<unknown>;
      updateReceivePort: (port: number) => Promise<unknown>;
      setSendEnabled: (enabled: boolean) => Promise<unknown>;
      onConfigChanged: (cb: (address: string, value: number) => void) => void;
      removeConfigListener: () => void;
    };
  }
}

export interface TrackedLandmark {
  name: string;
  x: number;
  y: number;
  z: number;
}

export interface HandResult {
  landmarks: TrackedLandmark[];
  gesture: string;
  gestureIndex: number;
  gestureScore: number;
}

export interface TrackingResult {
  hands: { left: HandResult | null; right: HandResult | null };
  face: TrackedLandmark[];
}

interface UseMediaPipeOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  handEnabled: boolean;
  faceEnabled: boolean;
  smoothing: number;
}

export function useMediaPipe({
  videoRef,
  handEnabled,
  faceEnabled,
  smoothing,
}: UseMediaPipeOptions) {
  const gestureRecognizerRef = useRef<GestureRecognizer | null>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const smootherRef = useRef(new ExponentialSmoother(smoothing));
  const animFrameRef = useRef<number>(0);
  const lastSendRef = useRef<number>(0);
  const [result, setResult] = useState<TrackingResult>({
    hands: { left: null, right: null },
    face: [],
  });
  const [ready, setReady] = useState(false);
  const [fps, setFps] = useState(0);

  // Update smoother factor
  useEffect(() => {
    smootherRef.current.setFactor(smoothing);
  }, [smoothing]);

  // Initialize MediaPipe models
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        if (cancelled) return;

        const gesture = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task",
            delegate: "GPU",
          },
          numHands: 2,
          runningMode: "VIDEO",
        });

        const face = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
            delegate: "GPU",
          },
          numFaces: 1,
          runningMode: "VIDEO",
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });

        if (cancelled) return;

        gestureRecognizerRef.current = gesture;
        faceLandmarkerRef.current = face;
        setReady(true);
      } catch (err) {
        console.error("[MediaPipe] Init error:", err);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Detection loop
  const detect = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !ready) {
      animFrameRef.current = requestAnimationFrame(detect);
      return;
    }

    const now = performance.now();
    const smoother = smootherRef.current;
    const trackingResult: TrackingResult = {
      hands: { left: null, right: null },
      face: [],
    };

    // Hand + Gesture detection
    if (handEnabled && gestureRecognizerRef.current) {
      const gestureResult = gestureRecognizerRef.current.recognizeForVideo(video, now);
      if (gestureResult.landmarks) {
        for (let i = 0; i < gestureResult.landmarks.length; i++) {
          const landmarks = gestureResult.landmarks[i];
          const handedness =
            gestureResult.handednesses[i]?.[0]?.categoryName?.toLowerCase() ===
            "left"
              ? "left"
              : "right";

          // Get gesture info
          const gestureCategory = gestureResult.gestures[i]?.[0];
          const gestureName = gestureCategory?.categoryName || "None";
          const gestureIndex = GESTURE_NAMES.indexOf(gestureName as typeof GESTURE_NAMES[number]);
          const gestureScore = gestureCategory?.score || 0;

          const tracked: TrackedLandmark[] = landmarks.map((lm, idx) => {
            const name = HAND_LANDMARK_NAMES[idx] || `landmark_${idx}`;
            const prefix = `hand_${handedness}_${name}`;
            return {
              name,
              x: smoother.smooth(`${prefix}_x`, lm.x),
              y: smoother.smooth(`${prefix}_y`, lm.y),
              z: smoother.smooth(`${prefix}_z`, lm.z),
            };
          });

          const handResult: HandResult = {
            landmarks: tracked,
            gesture: gestureName,
            gestureIndex: gestureIndex >= 0 ? gestureIndex : 0,
            gestureScore,
          };

          if (handedness === "left") {
            trackingResult.hands.left = handResult;
          } else {
            trackingResult.hands.right = handResult;
          }
        }
      }
    }

    // Face detection
    if (faceEnabled && faceLandmarkerRef.current) {
      const faceResult = faceLandmarkerRef.current.detectForVideo(video, now);
      if (faceResult.faceLandmarks && faceResult.faceLandmarks.length > 0) {
        const allFaceLandmarks = faceResult.faceLandmarks[0];
        const tracked: TrackedLandmark[] = [];

        for (const [name, idx] of Object.entries(FACE_LANDMARKS)) {
          if (idx < allFaceLandmarks.length) {
            const lm = allFaceLandmarks[idx];
            const prefix = `face_${name}`;
            tracked.push({
              name,
              x: smoother.smooth(`${prefix}_x`, lm.x),
              y: smoother.smooth(`${prefix}_y`, lm.y),
              z: smoother.smooth(`${prefix}_z`, lm.z),
            });
          }
        }

        trackingResult.face = tracked;
      }
    }

    setResult(trackingResult);

    // Send via IPC at ~30fps (every 33ms)
    if (now - lastSendRef.current >= 33) {
      lastSendRef.current = now;

      const payload: Record<string, unknown> = {
        detected: {
          leftHand: trackingResult.hands.left ? 1 : 0,
          rightHand: trackingResult.hands.right ? 1 : 0,
          face: trackingResult.face.length > 0 ? 1 : 0,
        },
      };
      if (trackingResult.hands.left) {
        if (!payload.hands) payload.hands = {};
        (payload.hands as Record<string, unknown>).left = {
          landmarks: trackingResult.hands.left.landmarks,
          gesture: trackingResult.hands.left.gesture,
          gestureIndex: trackingResult.hands.left.gestureIndex,
          gestureScore: trackingResult.hands.left.gestureScore,
        };
      }
      if (trackingResult.hands.right) {
        if (!payload.hands) payload.hands = {};
        (payload.hands as Record<string, unknown>).right = {
          landmarks: trackingResult.hands.right.landmarks,
          gesture: trackingResult.hands.right.gesture,
          gestureIndex: trackingResult.hands.right.gestureIndex,
          gestureScore: trackingResult.hands.right.gestureScore,
        };
      }
      if (trackingResult.face.length > 0) {
        payload.face = trackingResult.face;
      }

      window.api.sendLandmarks(payload);

      // Update FPS counter
      setFps(Math.round(1000 / Math.max(1, now - lastSendRef.current + 33)));
    }

    animFrameRef.current = requestAnimationFrame(detect);
  }, [videoRef, handEnabled, faceEnabled, ready]);

  // Start/stop detection loop
  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(detect);
    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [detect]);

  return { result, ready, fps };
}
