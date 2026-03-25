import { contextBridge, ipcRenderer } from "electron";

export interface LandmarkEntry {
  name: string;
  x: number;
  y: number;
  z: number;
}

export interface LandmarkPayload {
  hands?: {
    left?: LandmarkEntry[];
    right?: LandmarkEntry[];
  };
  face?: LandmarkEntry[];
}

contextBridge.exposeInMainWorld("api", {
  // Tracking data: renderer -> main -> OSC (fire-and-forget for performance)
  sendLandmarks: (data: LandmarkPayload) =>
    ipcRenderer.send("tracking:landmarks", data),

  // OSC config
  getSendStatus: () => ipcRenderer.invoke("osc:getSendStatus"),
  getReceiveStatus: () => ipcRenderer.invoke("osc:getReceiveStatus"),
  updateSendConfig: (host: string, port: number) =>
    ipcRenderer.invoke("osc:updateSendConfig", host, port),
  updateReceivePort: (port: number) =>
    ipcRenderer.invoke("osc:updateReceivePort", port),
  setSendEnabled: (enabled: boolean) =>
    ipcRenderer.invoke("osc:setSendEnabled", enabled),

  // Config changes from OSC input (main -> renderer)
  onConfigChanged: (callback: (address: string, value: number) => void) => {
    ipcRenderer.on("config:changed", (_e, address, value) =>
      callback(address, value)
    );
  },
  removeConfigListener: () => {
    ipcRenderer.removeAllListeners("config:changed");
  },
});
