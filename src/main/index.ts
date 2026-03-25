import { app, BrowserWindow, ipcMain, session, systemPreferences } from "electron";
import { join } from "node:path";
import {
  initSender,
  sendOSC,
  sendLandmarks,
  setSenderConfig,
  setSenderEnabled,
  getSenderStatus,
  closeSender,
} from "./osc-sender";
import {
  initReceiver,
  setReceiverPort,
  getReceiverStatus,
  closeReceiver,
} from "./osc-receiver";

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: "#111827",
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

function setupIPC(): void {
  ipcMain.on("tracking:landmarks", (_event, payload) => {
    if (payload.detected) {
      sendOSC("/hand/left/detected", payload.detected.leftHand);
      sendOSC("/hand/right/detected", payload.detected.rightHand);
      sendOSC("/face/detected", payload.detected.face);
    }

    if (payload.hands) {
      for (const [side, handData] of Object.entries(payload.hands)) {
        if (handData) {
          const data = handData as {
            landmarks: Array<{ name: string; x: number; y: number; z: number }>;
            gesture: string;
            gestureIndex: number;
            gestureScore: number;
          };
          // Send gesture info
          sendOSC(`/hand/${side}/gesture/index`, data.gestureIndex);
          sendOSC(`/hand/${side}/gesture/score`, data.gestureScore);
          // Send landmarks
          sendLandmarks("hand", side, data.landmarks);
        }
      }
    }
    if (payload.face) {
      sendLandmarks("face", null, payload.face);
    }
  });

  ipcMain.handle("osc:getSendStatus", () => getSenderStatus());
  ipcMain.handle("osc:getReceiveStatus", () => getReceiverStatus());

  ipcMain.handle("osc:updateSendConfig", (_event, host: string, port: number) => {
    setSenderConfig(host, port);
    return getSenderStatus();
  });

  ipcMain.handle("osc:updateReceivePort", (_event, port: number) => {
    setReceiverPort(port);
    return getReceiverStatus();
  });

  ipcMain.handle("osc:setSendEnabled", (_event, enabled: boolean) => {
    setSenderEnabled(enabled);
    return getSenderStatus();
  });
}

function setupOSC(): void {
  initSender();
  initReceiver(9000, (address, args) => {
    if (mainWindow && args.length > 0) {
      mainWindow.webContents.send("config:changed", address, args[0]);
    }
  });
}

app.whenReady().then(async () => {
  if (process.platform === "darwin") {
    const status = systemPreferences.getMediaAccessStatus("camera");
    if (status !== "granted") {
      await systemPreferences.askForMediaAccess("camera");
    }
  }

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ["media", "mediaKeySystem", "display-capture", "camera", "microphone"];
    callback(allowed.includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    const allowed = ["media", "mediaKeySystem", "display-capture", "camera", "microphone"];
    return allowed.includes(permission);
  });

  setupIPC();
  setupOSC();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  closeSender();
  closeReceiver();
  if (process.platform !== "darwin") {
    app.quit();
  }
});
