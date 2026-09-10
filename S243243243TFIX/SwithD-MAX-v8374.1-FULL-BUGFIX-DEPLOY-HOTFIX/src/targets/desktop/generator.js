import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/desktop/generator.js',area:'targets',role:'generator',version:'3200.0.0'});
import {Target} from '../target.js';
import {WebTarget} from '../web/generator.js';
export class DesktopTarget extends Target {
  constructor(registry=null){super('desktop');this.registry=registry}
  generate(ir){const s=JSON.stringify(ir),capabilities=[...new Set([...['filesystem','clipboard','window','tray'].filter(x=>s.includes(x)),...(this.registry?[...this.registry.desktopApis.keys()]:[])])],web=new WebTarget(this.registry).generate(ir)['index.html'];return {
    'desktop.manifest.json':JSON.stringify({runtime:'swith-desktop-electron-v3200',capabilities,extensions:ir.extensions?.extensions||[]},null,2),
    'package.json':JSON.stringify({name:'swith-desktop-build',private:true,type:'module',main:'main.mjs',scripts:{start:'electron .'},devDependencies:{electron:'^38.0.0'}},null,2),
    'main.mjs':`import {app,BrowserWindow,ipcMain,clipboard,shell} from 'electron';\nimport path from 'node:path';import {fileURLToPath} from 'node:url';\nconst here=path.dirname(fileURLToPath(import.meta.url));\napp.whenReady().then(()=>{const win=new BrowserWindow({width:1440,height:900,minWidth:900,minHeight:600,webPreferences:{preload:path.join(here,'preload.mjs'),contextIsolation:true,nodeIntegration:false}});win.loadFile(path.join(here,'web/index.html'))});\nipcMain.handle('swith:clipboard:read',()=>clipboard.readText());ipcMain.handle('swith:clipboard:write',(_,v)=>clipboard.writeText(String(v)));ipcMain.handle('swith:openExternal',(_,v)=>shell.openExternal(String(v)));\napp.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});\n`,
    'preload.mjs':`import {contextBridge,ipcRenderer} from 'electron';contextBridge.exposeInMainWorld('swithDesktop',{clipboard:{read:()=>ipcRenderer.invoke('swith:clipboard:read'),write:v=>ipcRenderer.invoke('swith:clipboard:write',v)},openExternal:v=>ipcRenderer.invoke('swith:openExternal',v),platform:process.platform});`,
    'web/index.html':web,
    'README.md':'# Swith Desktop target\n\nGenerated Electron scaffold. Run `npm install` then `npm start`.\n'
  }}
}
