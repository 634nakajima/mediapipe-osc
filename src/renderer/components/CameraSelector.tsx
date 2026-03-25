interface Props {
  devices: Array<{ deviceId: string; label: string }>;
  activeDeviceId: string;
  onSelect: (deviceId: string) => void;
}

export default function CameraSelector({ devices, activeDeviceId, onSelect }: Props) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-gray-400 uppercase tracking-wider">Camera</label>
      <select
        value={activeDeviceId}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
      >
        {devices.length === 0 && (
          <option value="">No cameras found</option>
        )}
        {devices.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label}
          </option>
        ))}
      </select>
    </div>
  );
}
