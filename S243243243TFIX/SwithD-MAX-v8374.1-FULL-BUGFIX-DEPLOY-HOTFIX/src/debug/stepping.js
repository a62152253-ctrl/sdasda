export class StepController {
  constructor(){this.mode='continue';this.anchor=null;this.targetDepth=null;this.runTo=null}
  continue(){this.mode='continue';this.anchor=null;this.targetDepth=null;this.runTo=null;return this}
  into(location){this.mode='into';this.anchor=location;return this}
  over(location,depth){this.mode='over';this.anchor=location;this.targetDepth=depth;return this}
  out(depth){this.mode='out';this.targetDepth=Math.max(0,depth-1);return this}
  runToLocation(file,line,column=1){this.mode='runTo';this.runTo={file,line,column};return this}
  shouldPause(location,depth){
    if(this.mode==='continue')return false;
    if(this.mode==='runTo')return location.file===this.runTo.file&&location.line===this.runTo.line&&location.column>=this.runTo.column;
    if(this.mode==='into')return !sameLocation(location,this.anchor);
    if(this.mode==='over')return depth<=this.targetDepth&&!sameLocation(location,this.anchor);
    if(this.mode==='out')return depth<=this.targetDepth;
    return false;
  }
  consumed(){return this.continue()}
  snapshot(){return {mode:this.mode,anchor:this.anchor,targetDepth:this.targetDepth,runTo:this.runTo}}
}
function sameLocation(a,b){return Boolean(a&&b&&a.file===b.file&&a.line===b.line&&a.column===b.column)}
