export class FrontendContractRegistry {
  constructor(){this.contracts=[];this.byId=new Map();this.bySurface=new Map();}
  async load(url="/contracts/v7800-surface-contracts.json"){const response=await fetch(url,{cache:"no-cache"});if(!response.ok)throw new Error(`Cannot load frontend contracts: ${response.status}`);const payload=await response.json();this.contracts=payload.contracts||[];this.byId=new Map(this.contracts.map(x=>[x.id,x]));this.bySurface=new Map();for(const c of this.contracts){if(!this.bySurface.has(c.surface))this.bySurface.set(c.surface,[]);this.bySurface.get(c.surface).push(c)}return this;}
  get(id){return this.byId.get(id)||null;}
  surface(name,{state=null}={}){const xs=this.bySurface.get(name)||[];return state?xs.filter(x=>x.state===state):xs;}
  resolve(surface,state){return this.surface(surface,{state})[0]||this.surface(surface,{state:"ready"})[0]||null;}
  auditElement(contract,element){const issues=[];if(!contract||!element)return issues;if(contract.a11y?.requiresLabel&&!element.getAttribute("aria-label")&&!element.getAttribute("aria-labelledby")&&!element.textContent?.trim())issues.push({code:"SWUIA11Y01",message:"Interactive element has no accessible name"});const r=element.getBoundingClientRect?.();if(r&&contract.a11y?.minTouchTarget&&Math.min(r.width,r.height)<contract.a11y.minTouchTarget)issues.push({code:"SWUIA11Y02",message:`Target below ${contract.a11y.minTouchTarget}px`});return issues;}
}
export const frontendContracts=new FrontendContractRegistry();
