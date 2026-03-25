import { useState } from "react";

interface Props {
  sendHost: string;
  sendPort: number;
  receivePort: number;
  onApply: (sendHost: string, sendPort: number, receivePort: number) => void;
}

export default function OscSettings({
  sendHost: initialHost,
  sendPort: initialSendPort,
  receivePort: initialReceivePort,
  onApply,
}: Props) {
  const [host, setHost] = useState(initialHost);
  const [sendPort, setSendPort] = useState(initialSendPort);
  const [receivePort, setReceivePort] = useState(initialReceivePort);

  return (
    <div className="space-y-2">
      <label className="text-xs text-gray-400 uppercase tracking-wider">
        OSC Settings
      </label>
      <div className="space-y-1.5">
        <div>
          <label className="text-xs text-gray-500">Send IP</label>
          <input
            type="text"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-gray-200 font-mono focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-gray-500">Send Port</label>
            <input
              type="number"
              value={sendPort}
              onChange={(e) => setSendPort(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-gray-200 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-gray-500">Receive Port</label>
            <input
              type="number"
              value={receivePort}
              onChange={(e) => setReceivePort(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-gray-200 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
        <button
          onClick={() => onApply(host, sendPort, receivePort)}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white text-sm py-1.5 rounded transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
