interface Props {
  handEnabled: boolean;
  faceEnabled: boolean;
  onToggleHand: (v: boolean) => void;
  onToggleFace: (v: boolean) => void;
}

function Toggle({
  label,
  checked,
  onChange,
  color,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  color: string;
}) {
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-sm text-gray-300">{label}</span>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${
          checked ? color : "bg-gray-700"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </label>
  );
}

export default function TrackingToggles({
  handEnabled,
  faceEnabled,
  onToggleHand,
  onToggleFace,
}: Props) {
  return (
    <div className="space-y-2">
      <label className="text-xs text-gray-400 uppercase tracking-wider">
        Tracking
      </label>
      <Toggle
        label="Hands"
        checked={handEnabled}
        onChange={onToggleHand}
        color="bg-green-600"
      />
      <Toggle
        label="Face"
        checked={faceEnabled}
        onChange={onToggleFace}
        color="bg-cyan-600"
      />
    </div>
  );
}
