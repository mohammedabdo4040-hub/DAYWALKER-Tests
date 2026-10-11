'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const channel=process.argv.find(x=>x.startsWith('--dw-print-channel='))?.slice('--dw-print-channel='.length);
contextBridge.exposeInMainWorld('PRINT_DIALOG',{state:()=>ipcRenderer.invoke(channel,'state'),preview:o=>ipcRenderer.invoke(channel,'preview',o),submit:o=>ipcRenderer.invoke(channel,'submit',o),cancel:()=>ipcRenderer.invoke(channel,'cancel')});
