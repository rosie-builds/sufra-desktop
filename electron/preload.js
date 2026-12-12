'use strict'
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('sufra', {
  call: (method, payload) => ipcRenderer.invoke('sufra:call', method, payload),
  platform: process.platform,
  versions: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node }
})
