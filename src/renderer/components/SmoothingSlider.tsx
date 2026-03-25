interface Props {
  value: number;
  onChange: (v: number) => void;
}

export default function SmoothingSlider({ value, onChange }: Props) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs text-gray-400 uppercase tracking-wider">
          Smoothing
        </label>
        <span className="text-xs text-gray-500 font-mono">
          {value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="0.95"
        step="0.05"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
      />
    </div>
  );
}
