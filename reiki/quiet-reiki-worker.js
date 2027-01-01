'use strict';
importScripts('lame.min.js');
self.onmessage=({data})=>{
 try{
  const {rate,bed,encoded,cues,events,seconds}=data;
  const fp=1152,bpf=192,cycle=encoded.length/bpf;
  if(rate!==48000||cycle%1||cycle<1||!(seconds>0))throw Error('Unsupported audio format');
  const frames=Math.round(seconds*rate/fp),len=frames*fp;
  const positions=events.map(e=>{
   const start=Math.round(e.start*rate), c=cues[e.name];
   let last=0;
   if(c)for(let i=Math.min(c[0].length,Math.round((e.end-e.start)*rate))-1;i>=0;i--){if(Math.max(Math.abs(c[0][i]),Math.abs(c[1][i]))>.00025){last=i+1;break}}
   return {start,end:Math.min(Math.round(e.end*rate),start+last+Math.round(.25*rate)),name:e.name}
  }).filter(e=>e.end>e.start);
  // Re-encode only the opening/closing fades and the audible cues. The remainder
  // is a continuous, frame-aligned master encoded without a bit reservoir.
  let sections=[{a:0,b:Math.min(frames,Math.ceil(12*rate/fp))},{a:Math.max(0,frames-Math.ceil(15*rate/fp)),b:frames}];
  for(const e of positions)sections.push({a:Math.max(0,Math.floor(e.start/fp)-2),b:Math.min(frames,Math.ceil(e.end/fp)+2)});
  sections.sort((x,y)=>x.a-y.a);const merged=[];
  for(const s of sections){const last=merged.at(-1);if(last&&s.a<=last.b)last.b=Math.max(last.b,s.b);else merged.push({...s})}
  const chunks=[],sampleCount=merged.reduce((s,x)=>s+x.b-x.a,0);let done=0,report=-1;
  const toInt=s=>Math.round(Math.max(-.9999,Math.min(.9999,s))*32767);
  function direct(a,b){while(a<b){const f=a%cycle,k=Math.min(b-a,cycle-f);chunks.push(encoded.subarray(f*bpf,(f+k)*bpf));a+=k}}
  function render(a,b){
   const encoder=new lamejs.Mp3Encoder(2,rate,64),parts=[],l=new Int16Array(fp),r=new Int16Array(fp);
   const pre=2,post=2;let size=0;
   const emit=x=>{if(x.length){let arr=new Uint8Array(x);parts.push(arr);size+=arr.length}};
   const relevant=positions.filter(e=>e.end>(a-pre)*fp&&e.start<(b+post)*fp);
   for(let frame=a-pre;frame<b+post;frame++){
    for(let j=0;j<fp;j++){
     const n=frame*fp+j,ix=((n%(cycle*fp))+cycle*fp)%(cycle*fp);
     const g=Math.max(0,Math.min(1,n/(rate*12),(len-1-n)/(rate*15)));
     let cl=0,cr=0;
     for(const e of relevant)if(n>=e.start&&n<e.end){const c=cues[e.name],ci=n-e.start;if(ci<c[0].length){cl+=c[0][ci];cr+=c[1][ci]}}
     const duck=1-Math.min(.35,Math.max(Math.abs(cl),Math.abs(cr))*.4);
     l[j]=toInt((bed[0][ix]||0)*g*duck+cl);r[j]=toInt((bed[1][ix]||0)*g*duck+cr);
    }
    emit(encoder.encodeBuffer(l,r));if(frame>=a&&frame<b){done++;let p=Math.floor(done*100/sampleCount);if(p!==report){report=p;self.postMessage({type:'progress',percent:p})}}
   }
   emit(encoder.flush());const bytes=new Uint8Array(size);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length}
   const first=(pre+1)*bpf,finish=first+(b-a)*bpf;
   if(size%bpf||finish>size)throw Error('MP3 frame alignment mismatch');
   return bytes.subarray(first,finish);
  }
  let cursor=0;for(const s of merged){direct(cursor,s.a);chunks.push(render(s.a,s.b));cursor=s.b}direct(cursor,frames);
  const blob=new Blob(chunks,{type:'audio/mpeg'});if(blob.size!==frames*bpf)throw Error('Audio length mismatch');
  self.postMessage({type:'done',blob});
 }catch(error){self.postMessage({type:'error',message:error.message||String(error)})}
};
