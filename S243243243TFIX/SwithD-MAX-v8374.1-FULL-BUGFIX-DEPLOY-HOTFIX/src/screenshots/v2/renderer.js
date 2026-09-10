import crypto from 'node:crypto';
import {viewport as resolveViewport} from './viewports.js';

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export class SnapshotRenderer {
  constructor({adapter=null}={}){this.adapter=adapter}

  document({html='',screen='Screen',route='/',state='default',theme='light',viewport='desktop',revision=0,error=null}={}){
    const vp=typeof viewport==='string'?resolveViewport(viewport):viewport;
    const payload={screen,route,state,theme,viewport:vp,revision,error:error?{name:error.name||'Error',message:error.message||String(error)}:null};
    const meta=escapeHtml(JSON.stringify(payload));
    const content=error?`<main data-swith-error-state><h1>Render error</h1><pre>${escapeHtml(error.stack||error.message||error)}</pre></main>`:String(html||'');
    return `<!doctype html><html data-theme="${escapeHtml(theme)}" data-swith-screen="${escapeHtml(screen)}" data-swith-state="${escapeHtml(state)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="swith-snapshot" content="${meta}"><style>*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}html,body{margin:0;min-height:100%;background:Canvas;color:CanvasText}body{width:${vp.width}px;min-height:${vp.height}px;overflow-x:hidden}[data-swith-error-state]{font-family:ui-monospace,monospace;padding:24px}</style></head><body>${content}<script>document.documentElement.dataset.swithSnapshotReady='true';Object.freeze(window.__SWITH_SNAPSHOT__=${JSON.stringify(payload)});</script></body></html>`;
  }

  async capture(spec,{fullPage=true,format='png',quality=90,signal=null}={}){
    if(!this.adapter?.capture)throw Object.assign(new Error('Screenshot adapter is not configured'),{code:'SWSHOT_ADAPTER'});
    if(signal?.aborted)throw signal.reason||new Error('Screenshot capture cancelled');
    const document=this.document(spec),started=performance.now();
    const result=await this.adapter.capture({document,viewport:typeof spec.viewport==='string'?resolveViewport(spec.viewport):spec.viewport,fullPage,format,quality,signal});
    const bytes=result?.bytes||result?.buffer||result;
    if(!bytes)throw Object.assign(new Error('Screenshot adapter returned no bytes'),{code:'SWSHOT_EMPTY'});
    const buffer=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
    return {bytes:buffer,sha256:crypto.createHash('sha256').update(buffer).digest('hex'),durationMs:performance.now()-started,meta:{...spec,fullPage,format,quality}};
  }
}
