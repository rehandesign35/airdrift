const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("workspace", {
  invoke: (action, value) => ipcRenderer.invoke("agent-action", action, value),
});
