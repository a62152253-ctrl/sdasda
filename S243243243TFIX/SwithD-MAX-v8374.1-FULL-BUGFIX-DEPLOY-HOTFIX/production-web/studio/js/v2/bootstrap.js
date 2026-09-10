import {frontendContracts} from "./contract-registry.js";
const safe=fn=>{try{return fn()}catch{return null}};
export async function initWorkbenchV2(){
  document.documentElement.dataset.swithWorkbench="v7800";
  safe(()=>document.querySelector(".workbench")?.setAttribute("aria-label","Swith Studio workspace"));
  for(const button of document.querySelectorAll("button:not([aria-label])")){const text=button.textContent?.trim();if(text)button.setAttribute("aria-label",text.replace(/\s+/g," ").slice(0,120));}
  document.addEventListener("keydown",event=>{if(event.key==="Escape"){const open=document.querySelector('[role="dialog"]:not([hidden])');if(open&&open.dataset.escapeClose!=="false")open.querySelector('[data-close],button[aria-label*="Close"]')?.click();}});
  const mq=matchMedia("(prefers-reduced-motion: reduce)");const syncMotion=()=>document.documentElement.dataset.reducedMotion=String(mq.matches);syncMotion();mq.addEventListener?.("change",syncMotion);
  try{await frontendContracts.load();document.documentElement.dataset.frontendContracts=String(frontendContracts.contracts.length)}catch(error){console.warn("Swith frontend contracts unavailable",error)}
  const ro=new ResizeObserver(entries=>{for(const e of entries){const w=e.contentRect.width;e.target.dataset.viewport=w<480?"phone":w<840?"tablet":w<1280?"laptop":w<1900?"desktop":"ultrawide";}});const host=document.querySelector(".workbench");if(host)ro.observe(host);
  return {contracts:frontendContracts,dispose(){ro.disconnect()}};
}
if(typeof document!=="undefined")queueMicrotask(()=>initWorkbenchV2());
