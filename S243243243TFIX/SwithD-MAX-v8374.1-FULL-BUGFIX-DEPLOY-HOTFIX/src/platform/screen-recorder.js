import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/screen-recorder.js',area:'platform',role:'session-recording',version:'8374.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CAPTURE_INTERVAL=500; // ms
const FRAMES_KEEP=600; // 5min @ 500ms = 600 frames
const FRAME_WIDTH=1920;
const FRAME_HEIGHT=1080;

export class ScreenRecorder{
  constructor(projectRoot){
    this.projectRoot=projectRoot;
    this.recordingsDir=path.join(projectRoot,'.swith','recordings');
    this.sessions=new Map(); // sessionId -> {frames:[], userId, startedAt, lastFrame}
    this.frameStore=new Map(); // frameKey -> compressed data
    
    fs.mkdirSync(this.recordingsDir,{recursive:true});
  }
  
  startSession(sessionId,{userId=null,userAgent=''}={}){
    if(this.sessions.has(sessionId))return;
    
    this.sessions.set(sessionId,{
      frames:[],
      userId,
      userAgent,
      startedAt:new Date().toISOString(),
      lastFrame:null,
      clicks:[]
    });
  }
  
  captureFrame(sessionId,{html='',width=FRAME_WIDTH,height=FRAME_HEIGHT,viewport=null}={}){
    if(!this.sessions.has(sessionId))return;
    
    const session=this.sessions.get(sessionId);
    const frameIndex=session.frames.length;
    const timestamp=Date.now();
    
    // Create a minimal frame object (don't store full HTML)
    const frame={
      index:frameIndex,
      timestamp,
      width,
      height,
      viewport,
      dataHash:this.hashFrame(html)
    };
    
    // Store compressed frame data
    const frameKey=`${sessionId}:${frameIndex}`;
    const compressed=zlib.deflateSync(Buffer.from(html,'utf8'));
    this.frameStore.set(frameKey,compressed);
    
    // Keep circular buffer (max 600 frames = 5 min)
    if(session.frames.length>=FRAMES_KEEP){
      const oldest=session.frames.shift();
      const oldKey=`${sessionId}:${oldest.index}`;
      this.frameStore.delete(oldKey);
    }
    
    session.frames.push(frame);
    session.lastFrame=frame;
    
    // Persist to disk every 60 frames (~30sec)
    if(frameIndex%60===0){
      this.persistSession(sessionId);
    }
  }
  
  recordClick(sessionId,{x=0,y=0,element='',timestamp=null}={}){
    if(!this.sessions.has(sessionId))return;
    
    const session=this.sessions.get(sessionId);
    const frameIndex=session.frames.length-1;
    
    session.clicks.push({
      frameIndex,
      x,y,
      element,
      timestamp:timestamp||Date.now()
    });
  }
  
  getSession(sessionId){
    return this.sessions.get(sessionId)||null;
  }
  
  getFrame(sessionId,frameIndex){
    const frameKey=`${sessionId}:${frameIndex}`;
    const compressed=this.frameStore.get(frameKey);
    if(!compressed)return null;
    
    try{
      return zlib.inflateSync(compressed).toString('utf8');
    }catch{
      return null;
    }
  }
  
  getSessionTimeline(sessionId,{start=0,end=null}={}){
    const session=this.sessions.get(sessionId);
    if(!session)return null;
    
    const frameCount=session.frames.length;
    const endIdx=end!==null?Math.min(end,frameCount):frameCount;
    
    return {
      sessionId,
      userId:session.userId,
      startedAt:session.startedAt,
      frameCount,
      frames:session.frames.slice(start,endIdx),
      clicks:session.clicks.filter(c=>c.frameIndex>=start&&c.frameIndex<endIdx),
      duration:(session.lastFrame?.timestamp||0)-(session.frames[0]?.timestamp||0)
    };
  }
  
  getSessionFrameAtTime(sessionId,timeMs){
    const session=this.sessions.get(sessionId);
    if(!session||session.frames.length===0)return null;
    
    const startTime=session.frames[0].timestamp;
    const targetTime=startTime+timeMs;
    
    // Binary search for closest frame
    let left=0,right=session.frames.length-1;
    while(left<right){
      const mid=Math.floor((left+right)/2);
      if(session.frames[mid].timestamp<targetTime)left=mid+1;
      else right=mid;
    }
    
    return session.frames[left];
  }
  
  getClicksForFrame(sessionId,frameIndex){
    const session=this.sessions.get(sessionId);
    if(!session)return [];
    
    return session.clicks.filter(c=>c.frameIndex===frameIndex);
  }
  
  persistSession(sessionId){
    const session=this.sessions.get(sessionId);
    if(!session)return;
    
    const sessionFile=path.join(this.recordingsDir,`${sessionId}.json`);
    const metadata={
      sessionId,
      userId:session.userId,
      userAgent:session.userAgent,
      startedAt:session.startedAt,
      frameCount:session.frames.length,
      lastFrameTime:session.lastFrame?.timestamp||null
    };
    
    fs.writeFileSync(sessionFile,JSON.stringify(metadata,null,2));
  }
  
  endSession(sessionId){
    this.persistSession(sessionId);
    this.sessions.delete(sessionId);
  }
  
  listSessions(){
    const files=fs.readdirSync(this.recordingsDir);
    return files
      .filter(f=>f.endsWith('.json'))
      .map(f=>{
        const data=fs.readFileSync(path.join(this.recordingsDir,f),'utf8');
        return JSON.parse(data);
      })
      .sort((a,b)=>new Date(b.startedAt)-new Date(a.startedAt));
  }
  
  getSessionSize(sessionId){
    let totalSize=0;
    for(const [key,data] of this.frameStore){
      if(key.startsWith(`${sessionId}:`)){
        totalSize+=data.length;
      }
    }
    return totalSize;
  }
  
  hashFrame(html){
    const crypto=require('node:crypto');
    return crypto.createHash('md5').update(html).digest('hex').slice(0,8);
  }
  
  deleteSession(sessionId){
    this.sessions.delete(sessionId);
    this.frameStore.forEach((v,k)=>{
      if(k.startsWith(`${sessionId}:`))this.frameStore.delete(k);
    });
    
    const sessionFile=path.join(this.recordingsDir,`${sessionId}.json`);
    if(fs.existsSync(sessionFile))fs.unlinkSync(sessionFile);
  }
  
  cleanup(){
    // Delete sessions older than 24 hours
    const now=Date.now();
    const maxAge=24*60*60*1000;
    
    for(const session of this.listSessions()){
      const age=now-new Date(session.startedAt).getTime();
      if(age>maxAge){
        this.deleteSession(session.sessionId);
      }
    }
  }
}

export const screenRecorder=new ScreenRecorder(process.cwd());
