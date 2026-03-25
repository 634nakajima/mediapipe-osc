import { useState, useRef, useEffect, useCallback } from "react";
import { useMediaPipe } from "./hooks/useMediaPipe";
import CameraPreview from "./components/CameraPreview";
import Sidebar from "./components/Sidebar";

interface CameraDevice {
  deviceId: string;
  label: string;
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const initedRef = useRef(false);

  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState("");
  const [handEnabled, setHandEnabled] = useState(true);
  const [faceEnabled, setFaceEnabled] = useState(true);
  const [smoothing, setSmoothing] = useState(0.3);
  const [sendHost, setSendHost] = useState("127.0.0.1");
  const [sendPort, setSendPort] = useState(8000);
  const [receivePort, setReceivePort] = useState(9000);

  const { result, ready, fps } = useMediaPipe({
    videoRef,
    handEnabled,
    faceEnabled,
    smoothing,
  });

  // Start camera with a specific device (or default)
  const startCamera = useCallback(async (deviceId?: string) => {
    const video = videoRef.current;
    if (!video) return;

    // Stop existing stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
        },
      });
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();

      const track = stream.getVideoTracks()[0];
      setActiveDeviceId(track.getSettings().deviceId || deviceId || "");
    } catch (e: any) {
      if (e.name === "AbortError") {
        setTimeout(() => startCamera(deviceId), 500);
      } else {
        console.error("[Cam] Error:", e);
      }
    }
  }, []);

  // Enumerate devices and start camera on mount
  useEffect(() => {
    if (initedRef.current) return;
    initedRef.current = true;

    async function init() {
      // Start camera first (needed to get device labels)
      await startCamera();

      // Now enumerate to get labels
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = all
        .filter((d) => d.kind === "videoinput")
        .map((d) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${d.deviceId.slice(0, 8)}`,
        }));
      setDevices(videoDevices);
    }

    init();
  }, [startCamera]);

  // Listen for OSC config changes from main process
  useEffect(() => {
    window.api.onConfigChanged((address, value) => {
      if (address === "/config/smoothing") {
        setSmoothing(Math.max(0, Math.min(0.95, value)));
      } else if (address === "/config/hand/enabled") {
        setHandEnabled(value > 0.5);
      } else if (address === "/config/face/enabled") {
        setFaceEnabled(value > 0.5);
      }
    });
    return () => {
      window.api.removeConfigListener();
    };
  }, []);

  const handleSelectCamera = useCallback(
    (deviceId: string) => {
      startCamera(deviceId);
    },
    [startCamera]
  );

  const handleApplyOsc = useCallback(
    (host: string, sp: number, rp: number) => {
      setSendHost(host);
      setSendPort(sp);
      setReceivePort(rp);
      window.api.updateSendConfig(host, sp);
      window.api.updateReceivePort(rp);
    },
    []
  );

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh", overflow: "hidden", background: "#111827" }}>
      <CameraPreview videoRef={videoRef} result={result} fps={fps} />
      <Sidebar
        devices={devices}
        activeDeviceId={activeDeviceId}
        onSelectCamera={handleSelectCamera}
        handEnabled={handEnabled}
        faceEnabled={faceEnabled}
        onToggleHand={setHandEnabled}
        onToggleFace={setFaceEnabled}
        sendHost={sendHost}
        sendPort={sendPort}
        receivePort={receivePort}
        onApplyOsc={handleApplyOsc}
        smoothing={smoothing}
        onSmoothingChange={setSmoothing}
        result={result}
        ready={ready}
      />
    </div>
  );
}
