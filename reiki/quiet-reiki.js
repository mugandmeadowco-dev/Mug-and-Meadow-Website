'use strict';
const controls=['mode','duration','minutes','positions','opening','closing','transition','chime','repeat','awake'];
const bools=['repeat','awake'], strings=['mode','chime'];
if(typeof data.settings.opening==='boolean')data.settings.opening=data.settings.opening?1:0;
if(!['soft','normal','full'].includes(data.settings.chime))data.settings.chime='normal';
if(!['structured','free'].includes(data.settings.mode))data.settings.mode='structured';
if(![15,30,60].includes(+data.settings.duration))data.settings.duration=30;
data.settings.repeat=!!data.settings.repeat;
for(const k of controls){if(bools.includes(k))$(k).checked=!!data.settings[k];else $(k).value=data.settings[k];}
const player=$('player');let url=null,previewURL=null,segments=[],total=0,state='idle',wake=null,preparedPlan=null,job=0,worker=null,aborter=null,context=null;
const fmt=s=>{s=Math.max(0,Math.ceil(s-.0001));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,ss=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${ss}`:`${m}:${ss}`};
function plan(){return {mode:$('mode').value,duration:+$('duration').value,repeat:$('repeat').checked,n:+$('positions').value,minutes:+$('minutes').value,opening:+$('opening').value,closing:+$('closing').value,transition:+$('transition').value,chime:$('chime').value}}
function layout(p){
 let arr=[],t=0;function add(name,label,secs){if(!secs)return;arr.push({name,label,start:t,end:t+secs,seconds:secs});t+=secs}
 if(p.mode==='free'){add(null,'Quiet Reiki · Music only',p.duration*60);return {arr,total:t,nominal:t}}
 const cue=label=>add('cue-'+p.transition+'-'+p.chime,label,p.transition);
 if(p.opening){add(null,'Opening stillness',p.opening*60);cue('Move to your first hand position')}
 for(let i=1;i<=p.n;i++){add(null,`Hand position ${i} of ${p.n}`,p.minutes*60);if(i<p.n)cue('Gently change hand positions')}
 add('finish-'+p.chime,'Practice complete · Three chimes',10);add(null,'Closing stillness',p.closing*60);
 return {arr,total:t,nominal:t};
}
function setProgress(x){x=Math.min(1,Math.max(0,x));$('bar').style.width=x*100+'%';$('progress').setAttribute('aria-valuenow',String(Math.round(x*100)))}
function idleDisplay(){const p=plan(),l=layout(p),free=p.mode==='free';$('structuredControls').hidden=free;$('freeControls').hidden=!free;$('test').hidden=free;$('modeNote').textContent=free?'Listen without timed chimes or prescribed hand positions. Choose a duration and settle in at your own pace.':'Choose the timing you were taught. The gentle chimes mark each transition while the music continues underneath.';$('clockLabel').textContent='Session length';$('clock').textContent=fmt(l.nominal);$('phase').textContent='Ready when you are';$('remaining').textContent=free?`${p.duration} minutes · no timed chimes`:`${p.n} positions · ${p.minutes} min each · includes transitions`;setProgress(0);$('ring').style.strokeDashoffset=634.6}
function draw(){if(!segments.length)return;let t=player.currentTime||0,ix=segments.findIndex(s=>t<s.end);if(ix<0)ix=segments.length-1;const s=segments[ix];$('clockLabel').textContent=player.paused?'Paused / ready':'Time remaining';$('clock').textContent=fmt(s.end-t);$('phase').textContent=s.label;$('remaining').textContent=`${fmt(total-t)} remaining in session`;setProgress(t/total);$('ring').style.strokeDashoffset=634.6*Math.max(0,s.end-t)/(s.end-s.start)}
function settingsLocked(yes){for(let k of controls.filter(k=>k!=='awake'))$(k).disabled=yes;}
function releaseWake(){if(wake){wake.release().catch(()=>{});wake=null}}
async function requestWake(){if(!$('awake').checked||player.paused||document.visibilityState!=='visible'||wake)return;try{if(!navigator.wakeLock)throw Error();wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}catch(e){$('audioStatus').textContent='Keep-awake unavailable on this device. The MP3 can still be downloaded.'}}
function clearSession(){job++;aborter?.abort();aborter=null;worker?.terminate();worker=null;if(context){context.close().catch(()=>{});context=null}player.pause();player.loop=false;player.removeAttribute('src');player.load();if(url)URL.revokeObjectURL(url);url=null;segments=[];total=0;state='idle';player.hidden=true;$('download').disabled=true;$('stop').disabled=true;$('stop').textContent='End session';$('start').disabled=false;$('start').textContent='Prepare my session';settingsLocked(false);releaseWake();idleDisplay()}
function bytes(name){const item=MEADOW_AUDIO[name];if(!item)throw Error('Missing chime '+name);return fromBase64(item.data)}
function fromBase64(s){const raw=atob(s.trim()),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);return a}
async function bedBytes(signal){const parts=await Promise.all(Array.from({length:8},async(_,i)=>{let r=await fetch('quiet-reiki-'+String(i).padStart(2,'0')+'.b64',{signal});if(!r.ok)throw Error('Meditation music is unavailable. Check your internet or offline setup.');return fromBase64(await r.text())}));let length=parts.reduce((s,a)=>s+a.length,0);if(length!==1315776)throw Error('Music download incomplete');let all=new Uint8Array(length),at=0;for(const a of parts){all.set(a,at);at+=a.length}return all.buffer}
function channels(buffer){const l=new Float32Array(buffer.getChannelData(0));return [l,new Float32Array(buffer.getChannelData(buffer.numberOfChannels>1?1:0))]}
async function beginPreparation(){
 const p=plan(),l=layout(p),token=++job;
 state='preparing';settingsLocked(true);$('start').disabled=true;$('stop').disabled=false;$('stop').textContent='Cancel preparation';$('audioStatus').textContent='Loading the quiet soundscape…';setProgress(0);preview.pause();
 try {
  aborter=new AbortController();const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Your browser does not support personal audio preparation.');let ctx;try{ctx=new AC({sampleRate:48000})}catch{ctx=new AC()}
  context=ctx;const music=await bedBytes(aborter.signal);if(token!==job)return;
  const encoded=new Uint8Array(music.slice(0));const bed=channels(await ctx.decodeAudioData(music));if(token!==job)return;
  const events=l.arr.filter(s=>s.name);const cues={};
  for(const name of new Set(events.map(s=>s.name))){cues[name]=channels(await ctx.decodeAudioData(bytes(name).buffer));if(token!==job)return}
  const rate=ctx.sampleRate;await ctx.close();if(token!==job)return;context=null;
  $('audioStatus').textContent='Preparing your continuous MP3. Longer sessions take more time; keep this page open.';
  worker=new Worker('quiet-reiki-worker.js');
  const result=await new Promise((resolve,reject)=>{
   worker.onmessage=({data:m})=>{if(token!==job)return;if(m.type==='progress'){setProgress(m.percent/100);$('audioStatus').textContent=`Preparing your MP3 · ${m.percent}%`; }else if(m.type==='done')resolve(m.blob);else if(m.type==='error')reject(Error(m.message))};
   worker.onerror=e=>reject(Error(e.message||'Audio preparation failed'));
   worker.postMessage({rate,bed,encoded,cues,events,seconds:l.total},[encoded.buffer,...bed.map(a=>a.buffer),...Object.values(cues).flat().map(a=>a.buffer)]);
  });if(token!==job)return;worker.terminate();worker=null;
  preparedPlan=p;segments=l.arr;total=l.total;url=URL.createObjectURL(result);player.src=url;player.loop=p.mode==='free'&&p.repeat;player.hidden=false;state='ready';$('start').disabled=false;$('download').disabled=false;$('stop').textContent='End session';$('start').textContent='Begin practice';$('audioStatus').textContent=`Your ${fmt(l.nominal)} meditation is ready. Press play when ready.`;draw();
  if('mediaSession'in navigator&&'MediaMetadata'in window){navigator.mediaSession.metadata=new MediaMetadata({title:p.mode==='free'?'Quiet Reiki':'My Reiki Journey',artist:'Mug & Meadow',album:'The Meadow Sanctuary'});for(let [action,fn] of [['play',()=>player.play()],['pause',()=>player.pause()]])try{navigator.mediaSession.setActionHandler(action,fn)}catch(e){}}
 }catch(e){if(token!==job)return;clearSession();$('audioStatus').textContent='Could not prepare the track: '+e.message}
}
$('start').onclick=()=>{if(state==='preparing')return;if(state==='idle'){beginPreparation();return}if(player.paused)player.play().catch(()=>{$('audioStatus').textContent='Tap the audio player to resume.'});else player.pause()};
$('stop').onclick=()=>{const prep=state==='preparing';clearSession();$('audioStatus').textContent=prep?'Preparation cancelled.':'Session ended. No day was automatically marked.'};
$('download').onclick=()=>{if(!url)return;let a=document.createElement('a');a.href=url;a.download=preparedPlan.mode==='free'?`mug-and-meadow-quiet-reiki-${preparedPlan.duration}min.mp3`:`mug-and-meadow-reiki-${preparedPlan.n}x${preparedPlan.minutes}min.mp3`;a.click()};
let preview=new Audio();$('test').onclick=()=>{if(!player.paused||state==='preparing'){$('audioStatus').textContent='End or pause the session before previewing a chime.';return}preview.pause();if(previewURL)URL.revokeObjectURL(previewURL);previewURL=URL.createObjectURL(new Blob([bytes(`preview-${$('chime').value}`)],{type:'audio/mpeg'}));preview.src=previewURL;preview.play().catch(e=>{$('audioStatus').textContent='Could not preview the chime.'})};
player.addEventListener('play',()=>{preview.pause();$('start').textContent='Pause';$('audioStatus').textContent='Playing · Lock your screen if your browser supports background audio.';requestWake();draw()});player.addEventListener('pause',()=>{releaseWake();if(state==='ready')$('start').textContent='Resume';draw()});player.addEventListener('timeupdate',draw);player.addEventListener('error',()=>{if(state==='ready')$('audioStatus').textContent='This browser could not play the MP3. Download it and open it in a music player.'});
let sought=false;player.addEventListener('seeking',()=>{if(player.currentTime>1)sought=true});
player.addEventListener('ended',()=>{if(state!=='ready')return;releaseWake();$('start').textContent='Replay';$('clockLabel').textContent='Practice complete';$('clock').textContent='0:00';$('phase').textContent='Take your time';$('remaining').textContent='Thank you for showing up for yourself.';setProgress(1);$('ring').style.strokeDashoffset=0;saveJournal(false);let date=localDate(),already=Object.values(data.done).includes(date)||data.lastAutoDate===date,next=Array.from({length:21},(_,i)=>i+1).find(i=>!data.done[i]);if(preparedPlan.mode==='structured'&&!sought&&!already&&next){data.done[next]=date;data.lastAutoDate=date;data.selected=next;persist();renderJourney();$('audioStatus').textContent=`Day ${next} marked complete. Your reflection space is ready.`}else $('audioStatus').textContent=preparedPlan.mode==='free'||sought?'Session complete. Mark your day manually if you practised.':'Session complete.';sought=false});
$('stop').addEventListener('click',()=>sought=false);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){draw();requestWake()}});
for(const k of controls)$(k).oninput=()=>{data.settings[k]=bools.includes(k)?$(k).checked:strings.includes(k)?$(k).value:Number($(k).value);persist();if(k==='awake'){if($(k).checked)requestWake();else releaseWake()}else if(state==='idle')idleDisplay()};
idleDisplay();renderJourney();
window.meadowUpdateSafe=()=>state==='idle'||player.ended;
window.meadowSaveBeforeUpdate=()=>{if(!window.meadowUpdateSafe())return false;saveJournal(false);return persist()};
window.meadowFreezeForUpdate=()=>{ $('start').disabled=true; $('test').disabled=true; preview.pause(); };
window.meadowUnfreezeForUpdate=()=>{ $('start').disabled=false; $('test').disabled=false; };
