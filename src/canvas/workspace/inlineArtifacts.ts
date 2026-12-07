import type { BaseElement, BoundingBox } from '../core/types';
import { bumpElementVersion } from '../elements/BaseElement';
import { getElementBounds } from '../geometry/Bounds';
import { syncBoundArrows } from '../connectors/ArrowBinding';
import { getBoundTextPosition } from '../connectors/BoundTextEngine';
import { getElementWorkspaceLink } from './WorkspaceCanvasBridge';

export const INLINE_ARTIFACT_SIZE = { width: 300, height: 112 };
export const EXPANDED_ARTIFACT_SIZE = { width: 680, height: 420 };
const GAP = 32;
const visible = (el: BaseElement) => !el.isDeleted && !el.layerHidden;
export function isInlineArtifact(el: BaseElement): boolean {
  const link = getElementWorkspaceLink(el);
  return !!link && link.kind !== 'canvas' && visible(el);
}
export function isArtifactExpanded(el: BaseElement): boolean {
  return el.customData?.workspaceInlineExpanded === true;
}
const overlapArea = (a:BoundingBox,b:BoundingBox)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
const overlaps = (a: BoundingBox, b: BoundingBox) => overlapArea(a,b)>0;
const finiteBox = (b: BoundingBox) => [b.x,b.y,b.width,b.height].every(Number.isFinite);
const intersects = (a: BaseElement,b: BaseElement) => overlaps(getElementBounds(a),getElementBounds(b));
const related = (a: BaseElement,b: BaseElement) => a.frameId===b.id || b.frameId===a.id || a.containerId===b.id || b.containerId===a.id;
const boundConnector = (e: BaseElement) => (e.type==='arrow'||e.type==='line') && !!(e.startBinding||e.endBinding);
const stationary = (e: BaseElement) => e.locked || e.groupIds.length>0 || !!e.frameId;
type ReflowEntry={id:string;x:number;y:number;width:number;height:number;angle:number;toX:number;toY:number};
type ReflowLedger=ReflowEntry[][];
export const isWorkspaceExplanation=(e:BaseElement)=>visible(e)&&typeof e.customData?.workspaceExplanationFor==='string';
const inside=(inner:BoundingBox,outer:BoundingBox)=>inner.x>=outer.x&&inner.y>=outer.y&&inner.x+inner.width<=outer.x+outer.width&&inner.y+inner.height<=outer.y+outer.height;
function dimension(value: unknown, fallback: number) { return typeof value==='number' && Number.isFinite(value) && value>0 ? value : fallback; }
export type ArtifactLayoutResult = {elements:BaseElement[]; reason?:'missing'|'locked'|'obstacle'|'invalid'; moved:number};

/** Plan the complete expansion before touching the scene. Arbitrary drawings are obstacles,
 * never automatically moved. Artifact rows may move together; groups and frames stay put. */
export function planInlineArtifactToggle(elements: BaseElement[], id: string): ArtifactLayoutResult {
  const fail=(reason:ArtifactLayoutResult['reason']):ArtifactLayoutResult=>({elements,reason,moved:0});
  const anchor=elements.find(e=>e.id===id&&isInlineArtifact(e));
  if(!anchor)return fail('missing');
  if(anchor.locked)return fail('locked');
  const opening=!isArtifactExpanded(anchor);
  const saved=anchor.customData?.workspaceInlineCollapsedSize as {width?:number;height?:number}|undefined;
  const width=opening?Math.max(anchor.width,EXPANDED_ARTIFACT_SIZE.width):dimension(saved?.width,INLINE_ARTIFACT_SIZE.width);
  const height=opening?Math.max(anchor.height,EXPANDED_ARTIFACT_SIZE.height):dimension(saved?.height,INLINE_ARTIFACT_SIZE.height);
  const scene=elements.filter(visible);
  const pair=(a:BaseElement)=>scene.filter(e=>e.customData?.workspaceExplanationFor===a.id);
  const paired=pair(anchor);
  const candidate={...anchor,width,height,customData:{...anchor.customData,workspaceInlineExpanded:opening,workspaceInlineCollapsedSize:opening?{width:anchor.width,height:anchor.height}:undefined,workspaceInlineReflow:undefined}};
  if(!finiteBox(getElementBounds(candidate)))return fail('invalid');
  const proposed=new Map<string,BaseElement>([[id,candidate]]);
  for(const p of paired){
    if(p.locked || p.groupIds.length || p.frameId){if(opening&&intersects(candidate,p))return fail('locked');continue;}
    const delta=getElementBounds(candidate).x+getElementBounds(candidate).width-getElementBounds(anchor).x-getElementBounds(anchor).width;
    proposed.set(p.id,{...p,x:p.x+delta});
  }
  const active=[candidate,...paired.map(p=>proposed.get(p.id)??p)];
  const before=new Map(scene.map(e=>[e.id,e]));
  const introduces=(a:BaseElement,b:BaseElement)=>!related(a,b)&&overlapArea(getElementBounds(a),getElementBounds(b))>overlapArea(getElementBounds(before.get(a.id)??a),getElementBounds(before.get(b.id)??b))+0.001;
  if(opening && active.some(a=>a.frameId && before.has(a.frameId)&&!inside(getElementBounds(a),getElementBounds(before.get(a.frameId)!))))return fail('obstacle');
  if(opening && paired.some(p=>introduces(candidate,proposed.get(p.id)??p)))return fail('obstacle');
  const groups=scene.filter(e=>isInlineArtifact(e)&&e.id!==id).sort((a,b)=>a.y-b.y||a.x-b.x||a.id.localeCompare(b.id)).map(e=>[e,...pair(e)]);
  const movable=opening?groups.filter(g=>!g.some(stationary)&&g[0].y>=anchor.y):[];
  const movableIds=new Set(movable.flatMap(g=>g.map(e=>e.id)));
  const occupied=scene.filter(e=>!proposed.has(e.id)&&!movableIds.has(e.id)&&!boundConnector(e)&&!paired.some(p=>p.id===e.id));
  if(opening && active.some(a=>occupied.some(b=>introduces(a,b))))return fail('obstacle');
  occupied.push(...active);
  const ledger:ReflowLedger=[];
  for(const group of movable){
    // Only reflow rows affected by this operation; preserve intentional existing overlaps.
    if(!group.some(g=>occupied.some(p=>introduces(g,p)))){occupied.push(...group);continue;}
    let dy=0;
    for(let i=0;i<=occupied.length*group.length+1;i++){
      let required=dy;
      for(const p of occupied)for(const g of group){
        if(related(g,p))continue;
        const a=getElementBounds({...g,y:g.y+dy}),b=getElementBounds(p);
        if(overlaps(a,b))required=Math.max(required,dy+b.y+b.height+GAP-a.y);
      }
      if(required===dy)break;
      if(!Number.isFinite(required)||i===occupied.length*group.length+1)return fail('invalid');
      dy=required;
    }
    if(dy)ledger.push(group.map(g=>({id:g.id,x:g.x,y:g.y,width:g.width,height:g.height,angle:g.angle,toX:g.x,toY:g.y+dy})));
    for(const g of group){const moved={...g,y:g.y+dy};if(dy)proposed.set(g.id,moved);occupied.push(moved);}
  }
  // Collapsing shifts the paired description back only if it does not introduce a new collision.
  if(!opening)for(const p of paired){const next=proposed.get(p.id);if(next&&occupied.some(o=>o.id!==p.id&&o.id!==anchor.id&&introduces(next,o)))proposed.delete(p.id);}
  if(opening&&ledger.length)proposed.set(id,{...candidate,customData:{...candidate.customData,workspaceInlineReflow:ledger}});
  if(!opening){
    const stored=anchor.customData?.workspaceInlineReflow;
    if(Array.isArray(stored))for(const rawGroup of stored){
      if(!Array.isArray(rawGroup)||!rawGroup.length)continue;
      const entries=rawGroup as ReflowEntry[];
      if(entries.some(r=>!r||typeof r.id!=='string'||r.id===id||![r.x,r.y,r.width,r.height,r.angle,r.toX,r.toY].every(Number.isFinite)))continue;
      const ids=new Set(entries.map(r=>r.id));
      // A copied, edited, locked or independently expanded row must never teleport.
      const current=entries.map(r=>before.get(r.id));
      if(current.some((e,i)=>!e||stationary(e)||e.x!==entries[i].toX||e.y!==entries[i].toY||e.width!==entries[i].width||e.height!==entries[i].height||e.angle!==entries[i].angle))continue;
      const restored=entries.map((r,i)=>({...current[i]!,x:r.x,y:r.y}));
      const obstacles=scene.filter(e=>!ids.has(e.id)&&!boundConnector(e)).map(e=>proposed.get(e.id)??e);
      if(restored.some(e=>obstacles.some(o=>!related(e,o)&&intersects(e,o))))continue;
      for(const e of restored)proposed.set(e.id,e);
    }
  }
  let result=elements.map(e=>proposed.has(e.id)?bumpElementVersion(proposed.get(e.id)!):e);
  const changed=new Set(proposed.keys());
  const connected=syncBoundArrows(result,changed);
  result=connected.map((e,i)=>{if(e===result[i]||e.locked||e.isDeleted)return result[i];changed.add(e.id);return e;});
  const byId=new Map(result.map(e=>[e.id,e]));
  result=result.map(e=>{if(e.locked||e.isDeleted||e.type!=='text'||!e.containerId||!changed.has(e.containerId))return e;const parent=byId.get(e.containerId);if(!parent)return e;const pos=getBoundTextPosition(parent);return bumpElementVersion({...e,x:pos.x-e.width/2,y:pos.y-e.height/2});});
  return {elements:result,moved:proposed.size-1};
}
export function toggleInlineArtifact(elements: BaseElement[], id: string): BaseElement[] { return planInlineArtifactToggle(elements,id).elements; }
