import CameraSelector from "./CameraSelector";
import TrackingToggles from "./TrackingToggles";
import OscSettings from "./OscSettings";
import SmoothingSlider from "./SmoothingSlider";
import DataMonitor from "./DataMonitor";
import type { TrackingResult } from "../hooks/useMediaPipe";

interface Props {
  devices: Array<{ deviceId: string; label: string }>;
  activeDeviceId: string;
  onSelectCamera: (deviceId: string) => void;
  handEnabled: boolean;
  faceEnabled: boolean;
  onToggleHand: (v: boolean) => void;
  onToggleFace: (v: boolean) => void;
  sendHost: string;
  sendPort: number;
  receivePort: number;
  onApplyOsc: (host: string, sendPort: number, receivePort: number) => void;
  smoothing: number;
  onSmoothingChange: (v: number) => void;
  result: TrackingResult;
  ready: boolean;
}

export default function Sidebar({
  devices,
  activeDeviceId,
  onSelectCamera,
  handEnabled,
  faceEnabled,
  onToggleHand,
  onToggleFace,
  sendHost,
  sendPort,
  receivePort,
  onApplyOsc,
  smoothing,
  onSmoothingChange,
  result,
  ready,
}: Props) {
  return (
    <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col p-4 gap-4 overflow-hidden">
      {/* Status */}
      <div className="flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${ready ? "bg-green-500" : "bg-yellow-500 animate-pulse"}`}
        />
        <span className="text-xs text-gray-400">
          {ready ? "MediaPipe Ready" : "Loading models..."}
        </span>
      </div>

      <CameraSelector
        devices={devices}
        activeDeviceId={activeDeviceId}
        onSelect={onSelectCamera}
      />

      <TrackingToggles
        handEnabled={handEnabled}
        faceEnabled={faceEnabled}
        onToggleHand={onToggleHand}
        onToggleFace={onToggleFace}
      />

      <SmoothingSlider value={smoothing} onChange={onSmoothingChange} />

      <OscSettings
        sendHost={sendHost}
        sendPort={sendPort}
        receivePort={receivePort}
        onApply={onApplyOsc}
      />

      <DataMonitor result={result} />
    </div>
  );
}
