import {loadArt,decorate,json,dark} from './illustration.js?v=468';
import {makeBoard,readBoard,hintFor,solve,many,scoops,jarOver,jarLeft,tunnel} from './rules.js?v=468';
import {Run,slot,clampWeek,today,longDate,dateLabel,shortDate,iso,weeks,fmtTime} from './model.js?v=468';
import {Controls} from './controls.js?v=468';
import {pageLink,tutorial,Cards,dayPieces} from './coach.js?v=468';
import {Lesson,lessonBoard,pointShape} from './lesson.js?v=468';
import {share,prepare,picture,caption} from './share.js?v=468';
import {Scores} from './scores.js?v=468';
import {arCountry as country} from './country.js?v=468';

const $=id=>document.getElementById(id);
const sheet=$('sheet'),result=$('result'),playfield=$('playfield');
const prefix='cj.daily.web.1.',memory=new Map(),cache=new Map();
let calendarDate=today(),shapes,active,controls,run,lesson=null;
let sequence=0,loaded=false,saving=true,timer,noticeTimer,pendingAnswer,answer,waiting=[],visibleResult;
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function read(id){
  if(saving)try{
    const s=localStorage.getItem(prefix+id);
    if(s)return JSON.parse(s);
  }catch{}
  return memory.get(id)
}
function write(id,value){
  memory.set(id,value);
  if(saving)try{localStorage.setItem(prefix+id,JSON.stringify(value))}catch{
    saving=false;notify('Progress will last only until you close this page.',4600)
  }
}
const storedPrefs=read('settings');
const prefs={theme:'system',sound:false,warned:false,seenIntro:!!storedPrefs,...storedPrefs};
// (no Settings screen: the page follows the device's light or dark setting and stays silent, whatever an older visit chose)
prefs.theme='system';prefs.sound=false;
if(!prefs.cards||typeof prefs.cards!=='object')prefs.cards={};
if(!prefs.tips||typeof prefs.tips!=='object')prefs.tips={};
function remember(){write('settings',prefs)}
function firstVisit(archive){
  if(prefs.seenIntro)return false;
  // Saves from before the introduction already belong to returning players.
  let returning=!!archive;
  if(!returning&&saving)try{
    returning=Object.keys(localStorage).some(k=>k.startsWith(prefix+'day=')||k.startsWith(prefix+'bonus='))
  }catch{}
  prefs.seenIntro=true;remember();
  return !returning
}
// Somebody new learns on a little board first. It waits for them until it is solved or skipped.
function newcomer(){
  if(prefs.lesson)return true;
  const key=initial();
  if(!available(key)||!firstVisit(read(key.id)))return false;
  prefs.lesson=1;remember();return true
}

// Dialog focus restoration can trigger :focus-visible even after a tap.
document.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-keyboard'),true);
document.addEventListener('keydown',e=>{
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){
    document.documentElement.setAttribute('data-keyboard','')
  }
},true);
function notify(message,ms=2600) {
  clearTimeout(noticeTimer);
  $('snack').textContent=message;$('snack').hidden=!message;
  if(message)noticeTimer=setTimeout(()=>{$('snack').hidden=true},ms)
}
// The day picks its place and one of three views of it, as in the game.
const places=[0,1,2,3,4,5,6,3,0,1,2,5,6,0,4,3,4,2,6,1],views=[1,2,1,2,1,1,2,0,2,1,0,2,2];
// The scene is painted for this very screen, round the header, the board and the buttons. Nothing in it is ever half behind one of them.
let scene=null,art=null,sceneKey='';
function landscape(){
  const root=$('country'),n=+iso(calendarDate).replaceAll('-',''),k=n%20,all=root.getBoundingClientRect(),W=all.width,open=!playfield.hidden;
  if(!W||!all.height)return;
  // The screen begins above the page on an iPhone or iPad: the clock and Safari's bar stand on the scene. What lies higher still is hardly ever seen.
  const over=bars?parseInt(getComputedStyle(document.documentElement).getPropertyValue('--over')):0,h=innerHeight;
  const sky=!bars||W>h?0:Math.min(W,h)>600?74:54,foot=!bars?0:W>h?21:Math.min(W,h)>600?20:86,up=over-sky,H=h+sky+foot;
  const at=e=>{const b=e.getBoundingClientRect();return{left:b.left-all.left,right:b.right-all.left,top:b.top-all.top-up,bottom:b.bottom-all.top-up}};
  const words=document.createRange();words.selectNodeContents($('puzzle-date'));
  const tools=open?at($('actions')):null,keys=open?[words,...document.querySelectorAll('.game-head .wordmark,#learn,#actions button:not([hidden]),#skip:not([hidden])')].map(at).filter(b=>b.right>b.left):[];
  const board=open?at($('surface')):null;
  // Ollie and his words have the strip over the lesson's board to themselves.
  if(lesson)keys.push(W>1.18*H?at($('guide')):{left:0,right:W,top:at($('learn')).bottom,bottom:board.top});
  const key=[k,n%3,dark(),W,H,...open?[board,...keys].flatMap(b=>[b.left,b.top,b.right,b.bottom]):[]].map(q=>Math.round(+q)).join();
  if(key===sceneKey)return;
  const canvas=document.createElement('canvas'),r=Math.min(3,Math.max(1,devicePixelRatio||1),Math.sqrt(4e6/(W*all.height)));
  canvas.width=Math.round(W*r);canvas.height=Math.round(all.height*r);
  const x=canvas.getContext('2d'),kx=canvas.width/W,ky=canvas.height/all.height;x.setTransform(kx,0,0,ky,0,up*ky);
  art=country(W,H,k,dark(),'',tools&&W<=1.18*H?tools.top:H-90-foot,true,k<7?n%3:0);
  if(open)art.fitScenery(board.bottom,board.top,[board,{left:0,right:W,top:-up,bottom:Math.max(1,sky-8)},...keys]);
  else art.fitScenery(0,0,[{left:-1e4,right:1e4,top:-1e4,bottom:1e4}]);
  art.base(x);art.live(x,1.2);
  // (above the screen the sky goes on as its mirror image)
  if(up){x.setTransform(1,0,0,1,0,0);const m=Math.round(up*ky);x.save();x.scale(1,-1);x.drawImage(canvas,0,m,canvas.width,m,0,-m,canvas.width,m);x.restore()}
  const old=scene,same=sceneKey.split(',',3).join()===key.split(',',3).join();
  scene=canvas;sceneKey=key;root.append(canvas);
  if(old&&(same&&!old.dataset.first||motion.matches))old.remove();
  else if(old)canvas.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'}).finished.then(()=>old.remove()).catch(()=>{});
  if(!open)canvas.dataset.first=1;
  edges()
}
// iPhone and iPad: the page stands a little way down, so the scene goes on behind Safari's bars (see data-bars in daily.css).
const bars=CSS.supports('-webkit-touch-callout','none');
if(bars){
  document.documentElement.dataset.bars='';
  const stand=()=>{const at=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--over'));if(Math.abs(scrollY-at)>.5)window.scrollTo(0,at)};
  for(const e of ['load','scroll','resize','pageshow','orientationchange'])window.addEventListener(e,stand);
  stand();setTimeout(stand,300)
}
// What a browser colors by itself round the page takes the color of the scene's upper edge.
function edges(){
  if(!scene)return;
  const c=document.createElement('canvas'),n=c.width=90,x=c.getContext('2d',{willReadFrequently:true});c.height=1;
  x.drawImage(scene,0,0,scene.width,Math.round(5*scene.width/innerWidth),0,0,n,1);
  x.fillStyle=getComputedStyle($('country'),'::after').backgroundColor;x.fillRect(0,0,n,1);
  // the color most of the edge has, not a mix of trees and sky
  const d=x.getImageData(0,0,n,1).data,p=Array.from({length:n},(_,i)=>[d[4*i],d[4*i+1],d[4*i+2]]);let best=[];
  for(const a of p){const near=p.filter(b=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<34);if(near.length>best.length)best=near}
  const color='#'+[0,1,2].map(i=>Math.round(best.reduce((s,q)=>s+q[i],0)/best.length).toString(16).padStart(2,'0')).join('');
  document.documentElement.style.setProperty('--above',color);
  for(const m of document.querySelectorAll('meta[name=theme-color]'))m.content=color
}
let refit=0;
document.fonts?.ready.then(()=>landscape());
window.addEventListener('resize',()=>{cancelAnimationFrame(refit);refit=requestAnimationFrame(()=>requestAnimationFrame(landscape))});
function appearance(){
  const night=prefs.theme==='dark'||prefs.theme==='system'&&systemTheme.matches;
  document.documentElement.dataset.theme=night?'dark':'light';
  document.querySelectorAll('.wordmark').forEach(img=>img.src='img/logo'+(night?'-night':'')+'.png');
  landscape();controls?.fit();
}
systemTheme.addEventListener('change',appearance);
appearance();

let sound;
function chime(notes=[440]){
  if(!prefs.sound||document.hidden||!window.AudioContext)return;
  try{
    sound??=new AudioContext();if(sound.state==='suspended')sound.resume().catch(()=>{});
    notes.forEach((hz,i)=>{
      const t=sound.currentTime+.089*i,osc=sound.createOscillator(),gain=sound.createGain();
      osc.type='sine';osc.frequency.value=hz;
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.068,t+.01);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.38);
      osc.connect(gain).connect(sound.destination);osc.start(t);osc.stop(t+.4)
    })
  }catch{}
}
function initial(){
  const i=Math.max(0,Math.min(calendarDate,weeks*7-1));
  return slot(clampWeek(i),i%7)
}
function available(key){return !!key&&!key.weekly&&key.i===calendarDate}
async function loadWeek(w){
  if(w!==clampWeek(calendarDate))throw new RangeError('Not the current week');
  if(!cache.has(w)){
    const url='weeks/'+iso(w*7).replaceAll('-','')+'.json?v=468';
    cache.set(w,json(url).catch(e=>{cache.delete(w);throw e}))
  }
  return cache.get(w)
}
// Keep first results. A saved move list belongs to a particular set of clues.
const revisedJars=new Set([26, 31, 34, 42, 53, 82, 94, 100, 104, 121, 130, 144, 198, 208, 242, 258, 262, 285, 286, 289, 294, 303, 331, 343, 356, 373, 377, 387, 390, 438, 450, 458, 471, 487, 502, 587, 616, 623, 634, 639, 644, 649, 682, 691, 697, 725, 737, 756]);
const revisedDays=new Set([26, 31, 34, 42, 53, 72, 82, 94, 100, 104, 121, 130, 136, 142, 144, 158, 170, 173, 198, 208, 209, 228, 240, 242, 254, 258, 262, 285, 286, 289, 294, 303, 317, 326, 331, 343, 356, 373, 377, 387, 390, 438, 450, 458, 471, 485, 487, 499, 502, 541, 543, 587, 616, 623, 634, 639, 644, 649, 655, 682, 691, 697, 725, 737, 740, 751, 753, 756]);
// How long a board was looked at stays known when somebody leaves without a tap.
const lookId=()=>active.id+(run.replay?' again':'');
function saveLook(){
  if(!active||!run||run.done)return;
  if(run.moved){if(prefs.look){delete prefs.look;remember()}}
  else if(run.clock>=1000){prefs.look={id:lookId(),ms:Math.round(run.clock)};remember()}
}
function save(){
  saveLook();
  if(!active||!run||!run.moved&&!run.done)return;
  // Two open tabs must never replace a first finish or remove a crown.
  const old=read(active.id);
  if(old?.record){
    run.record=old.record;
    if(old.gold){run.gold=true;run.earned=false}
  }
  const data=run.archived;
  if(data.progress)data.progress.revision=214;
  // Show a completed board behind the result without starting a timed replay.
  if(run.done)data.completed=run.state.values;
  write(active.id,data)
}
let lastTick=null;
function tick(){
  const now=performance.now();
  // The clock runs as soon as the board can be seen, as in the game: thinking first counts too.
  if(run&&lastTick!==null&&!run.done)run.clock+=Math.max(0,now-lastTick);
  lastTick=run&&!run.done&&!document.hidden&&!sheet.open&&!result.open&&!cards.open?now:null
}
function pause(){
  tick();controls?.pause(document.hidden||sheet.open||result.open||cards.blocking)
}
const cards=new Cards(()=>pause());
// A sleeping tab can receive an input before its midnight timer fires.
for(const evt of ['pointerdown','pointerup','keydown','click'])document.addEventListener(evt,e=>{
  if(renew()){e.preventDefault();e.stopImmediatePropagation();return}
  if(evt!=='pointerdown')tick()
},true);
document.addEventListener('visibilitychange',()=>{
  pause();if(document.hidden)save();else renew()
});
window.addEventListener('pagehide',()=>{tick();save();lastTick=null});
window.addEventListener('pageshow',()=>{pause();renew()});
function renew(){
  const day=today();
  if(!loaded||day===calendarDate)return false;
  // The first lesson belongs to no day.
  if(lesson){calendarDate=day;cache.clear();landscape();return false}
  // Never take a half-done puzzle away. It can be finished first, and its result leads on to the new day.
  if(run?.moved&&!run.done||run?.late){
    run.late=true;
    if(!run.told&&!run.done&&!document.hidden){run.told=true;notify('A new Daily is here! Finish this one first.',5200)}
    return false
  }
  calendarDate=day;
  cache.clear();
  enter().then(()=>{if(run)notify('A new Daily is here!',3200)});
  return true
}
// Use local midnight even when the clocks change during the night.
function untilMidnight(){
  const now=new Date(),next=new Date(now);
  return next.setHours(24,0,0,0)-now.getTime()
}
function scheduleMidnight(){
  setTimeout(()=>{renew();scheduleMidnight()},Math.max(1,untilMidnight()))
}
scheduleMidnight();
window.addEventListener('focus',renew);
setInterval(renew,30000);
setInterval(()=>{if(run&&!run.done&&!document.hidden&&!sheet.open){tick();save()}},15000);

function open(panel,title){
  notify('');
  $('sheet-title').textContent=title;sheet.dataset.panel=panel;
  const node=$('content');node.replaceChildren();node.scrollTop=0;
  if(!sheet.open)sheet.showModal();
  $('sheet-title').tabIndex=-1;$('sheet-title').focus({preventScroll:true});
  pause();
  return node
}
$('close').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{pause();if(!sheet.open)$('content').replaceChildren()});
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()
});
function learn(){
  if(!run)return;
  const node=open('tutorial','How to play');tutorial(node,run.B)
}
for(const b of document.querySelectorAll('[data-open]')){
  const start={tutorial:learn};
  b.onclick=start[b.dataset.open]
}

function leave(){
  clearTimeout(timer);clearInterval(countdownTimer);tick();
  if(!run?.done)save();
  if(sheet.open)sheet.close();
  peek(false);if(result.open)result.close();
  visibleResult=null;scores.hide();controls?.destroy();
  active=run=controls=answer=null;lastTick=null;
  pendingAnswer?.terminate();pendingAnswer=null;waiting=[];
  notify('');$('hint').hidden=true;$('announce').textContent='';
  hideBubble();quiet();cards.clear();seen=calm()
}
function teach(){
  ++sequence;leave();landscape();
  run=new Run(lessonBoard());
  $('puzzle-date').hidden=true;$('skip').hidden=false;playfield.classList.add('lesson');
  $('stage').setAttribute('aria-label','A little puzzle to learn on');
  $('startup').hidden=true;playfield.hidden=false;
  controls=new Controls($('grid'),run.B,run,'',changed,(text,q)=>q?bubble(text,q):notify(text));
  lesson=new Lesson({run,controls,el:$('guide'),announce:text=>{$('announce').textContent=text},
    won(){$('actions').classList.add('ready');$('begin').hidden=false;$('begin').focus({preventScroll:true})}});
  toolbar();landscape();pause()
}
function taught(){
  if(!lesson)return;
  lesson.destroy();lesson=null;delete prefs.lesson;remember();
  playfield.classList.remove('lesson');$('actions').classList.remove('ready');$('begin').hidden=$('skip').hidden=true;$('skip').style.visibility='';$('puzzle-date').hidden=false;
  route()
}
$('skip').onclick=$('begin').onclick=taught;

// A word beside a square or a jar. It never takes a touch and leaves at the next one.
let bubbleEl=null,bubbleTimer=0;
function hideBubble(){clearTimeout(bubbleTimer);if(bubbleEl)bubbleEl.hidden=true}
for(const evt of ['pointerdown','keydown'])document.addEventListener(evt,hideBubble,true);
window.addEventListener('resize',hideBubble);
// A number stays on one line with what it counts.
const together=t=>t.replace(/(\d) (?=scoop|octop|square)/g,'$1\u00a0');
// How much of what the words are about a bubble at x, y (w by h) would hide: the face of each octopus at that place counts most,
// then the squares to flip, then other faces.
function hides(q,x,y,w,h){
  const d=controls.drawing,{B,view:v}=run,V=run.state.values,school=d.school,pin=q.pin??null,j=pin==null?null:v.jars.find(j=>j.p===pin);
  const pt=pin!=null?d.point(pin):q.door!=null?d.door(q.door):d.center(q.c);
  const by=B.cells.filter(c=>{const m=d.center(c);return V[c]&&Math.hypot(m[0]-pt[0],m[1]-pt[1])<80}),mine=new Set(by.map(c=>school.owners[c]));
  const part=p=>{const u=Math.min(x+w,p.x+p.r)-Math.max(x,p.x-p.r),t=Math.min(y+h,p.y+p.r)-Math.max(y,p.y-p.r);return u>0&&t>0?u*t/(4*p.r*p.r):0};
  let cost=0;
  for(const o of school.cast)if(o.pose)cost+=part(controls.screen([o.pose.x,o.pose.y],25))*(mine.has(o)?3:.5);
  for(const c of by){const into=pin!=null&&B.edges[c][V[c]].includes(pin);if(!j||j.left<0&&into||j.left>=0&&!into)cost+=part(controls.screen(d.center(c),32))}
  return cost
}
// spots are points on the board that the words are about: the bubble stands above all of them, or else below. With no spots it stands
// above the jar, or points up from under it when it would hide a face or a square to flip, or slides along.
function bubble(text,q,ms=4200,spots=[]){
  if(!controls||!q)return;
  if(!bubbleEl){
    bubbleEl=document.createElement('div');bubbleEl.id='nudge';bubbleEl.hidden=true;bubbleEl.setAttribute('aria-hidden','true');
    bubbleEl.innerHTML='<span></span>'+pointShape(40,40);
    document.body.append(bubbleEl)
  }
  const at=controls.spot(q),el=bubbleEl,pad=10,stage=$('stage').getBoundingClientRect();
  el.firstChild.textContent=together(text);el.hidden=false;el.classList.remove('below','loose');el.style.left='0px';el.style.top='0px';
  // Only as wide as its longest line.
  el.style.width='';el.style.animation='none';
  const range=document.createRange();range.selectNodeContents(el.firstChild);
  const line=Math.max(...[...range.getClientRects()].map(r=>r.width)),box=getComputedStyle(el);
  el.style.width=Math.ceil(line+parseFloat(box.paddingLeft)+parseFloat(box.paddingRight))+1+'px';
  const w=el.offsetWidth,h=el.offsetHeight,floor=lesson?lesson.roof:Math.max(pad,stage.top+4);
  let x=at.x,top=at.y-at.r-10-h,below=false,loose=false;
  const pts=spots.map(p=>controls.screen(p,26)),near=list=>list.sort((a,b)=>Math.abs(a.x-at.x)-Math.abs(b.x-at.x))[0];
  const over=pts.length&&near(pts.filter(p=>p.y-Math.min(...pts.map(p=>p.y))<1)),under=pts.length&&near(pts.filter(p=>Math.max(...pts.map(p=>p.y))-p.y<1));
  if(over&&over.y-over.r-10-h>=floor){x=over.x;top=over.y-over.r-10-h}
  else if(under&&under.y+under.r+10+h<=stage.bottom-4){x=under.x;top=under.y+under.r+10;below=true}
  else if(top<floor){top=at.y+at.r+10;below=true}
  if(top+h>innerHeight-pad){top=Math.max(floor,innerHeight-pad-h);loose=true}
  const lane=(x,lead=w/2)=>Math.max(pad,Math.min(innerWidth-pad-w,x-lead));let left=lane(x);
  if(!pts.length&&!below&&!loose){
    // Above, then under it, and with a face on both sides it slides along: what hides the least wins.
    const low=at.y+at.r+10,ways=[[top,false,0]];if(low+h<=stage.bottom-4)ways.push([low,true,.3]);
    for(const o of [...ways])ways.push([o[0],o[1],o[2]+.4,24],[o[0],o[1],o[2]+.4,w-24]);
    const best=ways.map(o=>({o,at:lane(x,o[3])})).map(v=>({...v,cost:v.o[2]+hides(q,v.at,v.o[0],w,h)})).reduce((a,b)=>b.cost<a.cost-.01?b:a);
    [top,below]=best.o;left=best.at
  }
  el.classList.toggle('below',below);el.classList.toggle('loose',loose);
  left=Math.round(left);el.style.left=left+'px';el.style.top=Math.round(top)+'px';
  // Near an end the point leans over, so its foot never lies on the round corner.
  const end=m=>Math.max(m,Math.min(w-m,x-left));el.style.setProperty('--tx',end(18)+'px');el.querySelector('svg').outerHTML=pointShape(end(28),end(18));
  void el.offsetHeight;el.style.animation='';
  $('announce').textContent=text;
  clearTimeout(bubbleTimer);bubbleTimer=setTimeout(hideBubble,ms)
}
// The first three mistakes of each kind get a word. After that the red says enough.
function early(kind){
  const n=prefs.tips[kind]||0;if(n>=3)return false;
  prefs.tips[kind]=n+1;remember();return true
}
// What a mistake is about: the corners of a loop, or the way of a light.
const loopSpots=v=>v.loops.flatMap(c=>run.B.edges[c][run.state.values[c]]).map(p=>controls.drawing.point(p));
const lightSpots=i=>[controls.drawing.door(run.B.flies[i][0]),...run.view.flies[i].route.map(c=>controls.drawing.center(c))];
const inLoop=v=>({c:v.loops.includes(run.state.last)?run.state.last:v.loops[0]});
// What still stands between a full board and a win, and where it is.
function trouble(){
  const {B,view:v}=run;
  if(v.loops.length)return [tunnel(B,run.state.values,v.loops)?'An octopus made a loop through the burrows. Flip a square to break it.':'An octopus made a loop. Flip a square to break it.',inLoop(v),loopSpots(v)];
  for(const j of v.jars){
    if(j.left<0)return [j.count===0?'There’s no jam here.':'Only '+scoops(j.count)+' for '+many(j.count-j.left,'square')+' here.',{pin:j.p}];
    if(j.bad)return ['Still '+scoops(j.left)+' left in this jar.',{pin:j.p}]
  }
  let i=v.clouds.indexOf('bad');
  if(i>=0)return ['Two grumps are stuck on one octopus!',{pin:B.clouds[i]}];
  i=v.tags.findIndex(t=>t.state!=='done');
  if(i>=0){const {have}=v.tags[i];return ['This octopus covers '+have+(have===1?' square':' squares')+', but its tag says '+B.tags[i][1]+'.',{pin:B.tags[i][0]}]}
  i=v.hearts.findIndex(h=>h!=='done');
  if(i>=0)return ['These sweethearts are on different octopi. Join them up!',{pin:B.hearts[i][0]}];
  i=v.flies.findIndex(f=>!f.lit);
  return i>=0?['This light hasn’t found its flower yet!',{door:B.flies[i][0]},lightSpots(i)]:null
}
// A mistake gets its word only if it is still there 2 s later. A full board that isn't solved says "So close!" after 0.8 s.
const calm=()=>({full:false,loop:false,over:0,lack:0,bad:[],told:false,at:0});   // (told: “So close!” has been said; at: when a full board last had its word)
let seen=calm(),pending=0;
function quiet(){clearTimeout(pending);pending=0}
function later(ms,f){
  quiet();const r=run;
  pending=setTimeout(()=>{pending=0;if(run===r&&run&&!run.done&&$('hint').hidden&&!document.hidden&&!document.querySelector('dialog[open]'))f()},ms)
}
// find gives the words, the place and the spots while the mistake is still on the board, else nothing.
function mistake(kind,find){later(2000,()=>{const t=find();if(t&&early(kind))bubble(t[0],t[1],5200,t[2])})}
function pieces(v){
  const bad=[];
  for(const [k,list] of [['fe',v.clouds],['tag',v.tags],['fr',v.hearts],['fly',v.flies]])
    list.forEach((o,i)=>{if((o.state??o)==='bad'||o.bad)bad.push(k+i)});
  return bad
}
function pieceWords(key){
  const {B,view:v}=run,k=key.replace(/\d+$/,''),i=+key.slice(k.length);
  if(!pieces(v).includes(key))return null;
  if(k==='fe')return ['Uh oh, two grumps are sharing this octopus!',{pin:B.clouds[i]}];
  if(k==='tag'){
    const n=B.tags[i][1];
    return [v.tags[i].have>n?'Whoa, this octopus grew too big! Its tag says '+n+'.':'This octopus is boxed in. It can’t reach '+n+(n===1?' square':' squares')+' now!',{pin:B.tags[i][0]}]
  }
  if(k==='fr')return ['Oh no, these sweethearts can’t share an octopus now!',{pin:B.hearts[i][0]}];
  return ['Oops, this light is heading the wrong way!',{door:B.flies[i][0]},lightSpots(i)]
}
function watch(){
  if(!run||run.done){seen=calm();quiet();return}
  const {B,view:v}=run,V=run.state.values,last=run.state.last;
  const full=v.complete,loop=v.loops.length>0,bad=pieces(v),fresh=bad.find(k=>!seen.bad.includes(k));
  const over=v.jars.filter(j=>j.left<0),lack=v.jars.filter(j=>j.bad&&j.left>=0),was=seen;
  // Of several jars in trouble, talk about the one the last square touched.
  const near=(list,into)=>list.find(j=>last>=0&&V[last]&&B.edges[last][into?V[last]:3-V[last]].includes(j.p))||list[0];
  const jar=p=>run.view.jars.find(j=>j.p===p);
  // Every change of a full board that still isn’t right gets a word: “So close!” when one or two squares are wrong, “Almost!” the
  // next time it is that close, “Not quite!” when there are more. Words
  // that the last square’s second tap wiped away before anyone could read them come back as they were.
  const again=!!was.told&&performance.now()-was.at>=1500;
  if(full)later(800,()=>solved(()=>{
    const t=run.view.complete&&trouble();if(!t||!$('hint').hidden||document.querySelector('dialog[open]'))return;
    const close=answer&&run.state.values.reduce((n,v,i)=>n+(run.B.mask[i]==='1'&&v!==answer[i]?1:0),0)<=2;
    seen.told||=!!close;seen.at=performance.now();bubble((!close?'Not quite! ':again?'Almost! ':'So close! ')+t[0],t[1],5200,t[2])
  }));
  else if(loop&&!was.loop&&!full)mistake('loop',()=>{const v=run.view;return v.loops.length&&
    [tunnel(B,run.state.values,v.loops)?'Oh no, a loop through the burrows! Flip a square to break it.':'Oh no, this octopus is going loopy! Flip a square to break the loop.',inLoop(v),loopSpots(v)]});
  else if(over.length>was.over&&!full){const {p,count}=near(over,true);mistake(count?'over':'empty',()=>{const j=jar(p);return j.left<0&&[jarOver(j),{pin:p}]})}
  else if(fresh&&!full)mistake(fresh.replace(/\d+$/,''),()=>pieceWords(fresh));
  else if(lack.length>was.lack&&!full){const {p}=near(lack,false);mistake('lack',()=>{const j=jar(p);return j.bad&&j.left>=0&&[jarLeft(j),{pin:p}]})}
  seen={full,loop,over:over.length,lack:lack.length,bad,told:was.told,at:was.at}
}

function dismiss(){
  $('hint').hidden=true;if(controls?.drawing.hint)controls.updateHint(null)
}
$('dismiss').onclick=dismiss;
// A hint leaves at the next touch. If that touch is on its dotted square, the square fills the way the dots point.
for(const evt of ['pointerdown','keydown'])document.addEventListener(evt,e=>{
  if(!controls)return;
  controls.dots=controls.drawing.hint;
  if(!$('hint').hidden&&!e.target.closest?.('#hint')&&!['Shift','Tab'].includes(e.key))dismiss()
},true);
// Keep the disabled tools in place through the win animation and result.
function toolbar(){
  $('targets').inert=run.done;
  $('undo').disabled=run.done||!run.cursor;$('redo').disabled=run.done||run.cursor===run.history.length-1;
  $('clear').disabled=run.done||!run.state.used&&!run.state.values.some(Boolean);
  $('clue').disabled=run.done||!!pendingAnswer
}
function changed(kind){
  pendingAnswer?.terminate();pendingAnswer=null;waiting=[];
  dismiss();notify('');toolbar();save();
  if(lesson){
    lesson.turn(kind);
    // (solved: there is nothing left to skip, so the button goes at once and leaves its room)
    if(run.done)$('skip').style.visibility='hidden',timer=setTimeout(()=>lesson?.finish(),motion.matches?900:Math.max(900,controls.drawing.school.finale)+260);
    return
  }
  if(run.done){
    chime(run.finish.gold?[523,659,784,1047]:[523,659,784]);
    // The place is asked for while the win runs, so it is there with the card.
    scores.send(active,run.record).catch(()=>{});
    // Let the win run out across the board, and the last octopus settle in its jar.
    timer=setTimeout(()=>results(active,run.archived,run),motion.matches?2000:Math.max(900,controls.drawing.school.finale)+260)
  }else{
    chime(kind==='undo'?[329.63]:kind==='clear'?[293.66]:[[392,440,493.88,523.25,587.33,659.25][run.cursor%6]]);
    watch()
  }
}
for(const [name,n] of [['undo',-1],['redo',1],['clear',0]]){
  $(name).onclick=()=>{
    if(n?run.moveHistory(n):run.clear()){controls.drawing.fills=[];controls.sync(true,true);changed(name)}
  }
}
// The answer is worked out once, by a helper of its own, when a hint or a full board first needs it. `then` runs when it is there, or can't be.
// A move calls it off.
function solved(then){
  if(answer)return then();
  waiting.push(then);if(pendingAnswer)return;
  const start=run;
  const show=solution=>{
    if(start!==run||run.done)return;
    pendingAnswer?.terminate();pendingAnswer=null;answer=solution;
    toolbar();const all=waiting;waiting=[];for(const f of all)f()
  };
  const local=()=>{if(start===run&&!run.done)show(solve(run.B))};
  if(!window.Worker)return local();
  try{
    pendingAnswer=new Worker('hint-worker.js?v=468',{type:'module'});
    const worker=pendingAnswer;
    worker.onmessage=e=>{if(worker===pendingAnswer)show(e.data)};
    worker.onerror=e=>{e.preventDefault();if(worker===pendingAnswer)local()};
    pendingAnswer.postMessage([run.B.jars.map(j=>[j.p,j.count]),run.B.mask,run.B.w,run.B.tags,run.B.hearts,run.B.holes,run.B.flies,run.B.clouds])
  }catch{local()}
}
function suggest(){
  if(!run||run.done||lesson?.hint())return;
  if(!answer)return solved(()=>{if(answer)suggest();else notify('Hint unavailable. Try again in a moment.')}),toolbar();
  const q=hintFor(run.B,run.state.values,answer);if(!q)return;
  quiet();hideBubble();run.hint();save();toolbar();$('advice').textContent=together(q.text);$('hint').hidden=false;controls.updateHint(q)
}
$('clue').onclick=()=>{
  suggest()
};

async function enter(){
  const seq=++sequence;
  leave();calendarDate=today();
  const key=initial();
  playfield.hidden=true;$('startup').hidden=false;landscape();
  if(!available(key)){
    document.querySelector('.loading').textContent=calendarDate<0?'Daily starts '+dateLabel(0)+'.':'No puzzle is scheduled for today.';
    return
  }
  active=key;
  const url=location.pathname+'?'+key.id;
  history.replaceState(null,'',url);
  document.title=shortDate(key)+' · Cram Jam Daily';
  try{
    const data=await loadWeek(key.w);if(seq!==sequence||renew())return;
    const archive=read(key.id);
    const revision=[43, 134, 248, 304, 337, 383, 407, 658, 673, 688, 702, 710, 730].includes(key.i)?214:[1,2,3,4,6].includes(key.i)?212:revisedJars.has(key.i)?211:revisedDays.has(key.i)?210:0;
    if(archive?.progress&&!key.weekly&&(archive.progress.revision||0)<revision)
      delete archive.progress;
    const finished=archive?.record&&!archive.progress;
    const spec=data[key.d],artSeed=+key.day.replaceAll('-','');
    run=new Run(makeBoard({...spec,artSeed},shapes[spec.shape]),archive);
    if(finished){
      // Scores from the old calendar predate saved board layouts.
      let values=archive.completed;
      if(!Array.isArray(values)||values.length!==run.B.mask.length||!readBoard(run.B,values).won){
        values=solve(run.B)
      }
      if(!values)throw new Error('Could not restore completed puzzle');
      run.state.values=values;run.view=readBoard(run.B,values);
      run.done=true;run.finish=archive.record;run.replay=false
    }
    if(!run.moved&&!run.done&&prefs.look?.id===lookId()&&prefs.look.ms>0)run.clock=prefs.look.ms;
    $('puzzle-date').dateTime=key.day;
    $('puzzle-date').textContent=dateLabel(key.i);
    $('stage').setAttribute('aria-label','Daily puzzle, '+longDate(key));
    $('startup').hidden=true;playfield.hidden=false;
    controls=new Controls($('grid'),run.B,run,key.d===0?'party':'',changed,
      // (a tap on a jar that isn’t ready or has a mistake at it: three times of each kind, then the shake is enough, as in the game)
      (text,q,kind)=>{if(kind&&!early(kind)){$('announce').textContent=text;return}q?bubble(text,q):notify(text)});
    toolbar();landscape();
    // One card for the pieces that haven't had one.
    const fresh=finished?[]:dayPieces(run.B).filter(k=>!prefs.cards[k]);
    if(fresh.length){
      for(const k of fresh)prefs.cards[k]=1;
      remember();cards.show(fresh)
    }
    pause();
    if(finished){
      $('announce').textContent=shortDate(key)+', completed.';
      return results(key,archive)
    }
    $('announce').textContent=shortDate(key)+(archive?.progress?', resumed.':'.')+' Tap a square to fill it.'
  }catch(e){if(seq===sequence)loadError()}
}

// The visitor's place among all players. Yesterday's code goes when a new one is made.
const scores=new Scores({read,write(id,value){
  if(saving&&!read(id))try{for(const k of Object.keys(localStorage))if(k.startsWith(prefix+'score='))localStorage.removeItem(k)}catch{}
  write(id,value)
},node:$('rank'),seen:()=>result.open&&!sheet.open,changed:(key,line)=>{
  const info=visibleResult;if(info?.key===key&&line&&info.file.blob)dress(info).catch(()=>{})
}});
// The picture to share says the place too, as in the game. If the place comes or changes while it is drawn, it is drawn once more.
async function dress(info,display){
  const {key}=info,first=info.file.record,line=scores.summary(key);
  const file=await prepare(key,first,line||!display?await picture(key,first,false,line):display);
  if(visibleResult!==info)return;
  if(scores.summary(key)!==line)return dress(info);
  Object.assign(info.file,file)
}
$('rank').onclick=()=>{
  if(scores.state==='failed'){scores.again();return}
  const panel=open('scores','Compare scores'),{top,lines}=scores.about();
  const say=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;panel.append(el);return el};
  say('p','stamp',top);for(const l of lines)say('p','',l);
  const note=say('p','detail','This page sends your time, crown and hint use, never your name. ');
  note.append(pageLink('Privacy','privacy.html'))
};
let countdownTimer;
function updateCountdown(){
  if(!result.open||document.hidden||renew())return;
  const left=Math.ceil(untilMidnight()/1000);
  $('countdown').textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60]
    .map(n=>String(n).padStart(2,'0')).join(':')
}
document.addEventListener('visibilitychange',updateCountdown);
async function results(key,archive,now=null){
  if(renew()||!available(key)||!archive?.record)return;
  if(sheet.open)sheet.close();
  peek(false);
  const current=now?.finish||archive.record,first=archive.record,again=!!now?.replay;
  const info=visibleResult={key,file:{record:first,first:again}};
  scores.show(key,first);
  $('first').hidden=!again;
  $('first').textContent='First finish · '+(first.gold?'Crown earned':'Solved')+' · '+fmtTime(first.time);
  $('card').replaceChildren();$('share').disabled=true;
  $('share').setAttribute('aria-label',again?'Share your first result':'Share result');
  const label=document.createElement('p');label.textContent=caption(key,current,again);label.className='resultText';$('card').append(label);
  // Start on the result itself. Tab still focuses the first available action.
  $('card').setAttribute('aria-label',label.textContent);
  if(!result.open)result.showModal();
  clearInterval(countdownTimer);
  $('unlock').hidden=key.i+1>=weeks*7||!!run.late;$('newday').hidden=!run.late;
  if(!$('unlock').hidden){
    updateCountdown();
    countdownTimer=setInterval(updateCountdown,1000)
  }
  $('card').focus({preventScroll:true});pause();
  try{
    const display=await picture(key,current,again);
    if(visibleResult!==info)return;
    $('card').replaceChildren(display);
    await dress(info,again?null:display)
  }catch{}finally{if(visibleResult===info)$('share').disabled=false}
}
$('share').onclick=()=>share(visibleResult.key,visibleResult.file,open);
// See board, as in the game: the card steps aside for a look at the finished board, and Result brings it back.
let peeking=false;
function peek(on){
  if(peeking===on)return;
  peeking=on;$('actions').classList.toggle('peek',on);$('see-result').hidden=!on
}
$('see-board').onclick=()=>{peek(true);result.close();pause();$('see-result').focus({preventScroll:true})};
$('see-result').onclick=()=>{
  if(renew())return;
  peek(false);result.showModal();updateCountdown();$('card').focus({preventScroll:true});pause()
};
$('newday').onclick=()=>{if(run)run.late=false;renew()};
$('get-app').onclick=()=>{
  const panel=open('app','Coming soon');
  panel.innerHTML='<img class="app-ollie" src="img/ollie0.png?v=468" alt=""><p>The full app will include 150 levels, Endless mode and a weekly Challenge. Until then, a new Daily opens here at midnight.</p>'
};
// Older browsers may ignore closedby or send a non-cancelable close request.
result.addEventListener('cancel',e=>e.preventDefault());
result.addEventListener('close',()=>{
  if(!result.open&&!peeking&&visibleResult&&run?.done&&!renew()){
    result.showModal();
    $('card').focus({preventScroll:true})
  }
});
// The game's keys (see KEYS in coach.js for the list in How to play).
document.addEventListener('keydown',e=>{
  if(sheet.open||result.open||cards.open||e.defaultPrevented||!run)return;
  const k=e.key.length===1?e.key.toLowerCase():e.key,held=e.metaKey||e.ctrlKey;
  if(k==='Escape'&&peeking){e.preventDefault();return $('see-result').click()}
  if(k==='Escape'&&!$('hint').hidden)dismiss();
  if(e.altKey||held&&k!=='z'&&k!=='y')return;
  const tool=k==='z'?e.shiftKey?'redo':'undo':{y:'redo',c:'clear',h:'clue','?':'learn'}[k];
  if(tool){e.preventDefault();if(!$(tool).disabled)$(tool).click();return}
  // A button reached with Tab keeps Space and Enter.
  if((k===' '||k==='Enter')&&document.documentElement.hasAttribute('data-keyboard')&&document.activeElement?.closest('button:not(#targets *)'))return;
  if(!run.done&&controls?.key(k)){e.preventDefault();document.documentElement.setAttribute('data-keyboard','')}
});
function route(){
  calendarDate=today();
  return enter()
}
window.addEventListener('popstate',()=>{if(loaded&&!lesson)route()});
function loadError(){
  leave();$('startup').hidden=false;playfield.hidden=true;
  const retry=document.createElement('button');retry.textContent='Try again';retry.className='gold';retry.onclick=()=>location.reload();
  document.querySelector('.loading').textContent='Couldn’t load Daily. Check your connection.';
  if(!$('startup').querySelector('button'))$('startup').append(retry)
}
// Only today's Daily is playable on the web. Explain a different date
// or an app Challenge before starting a timer or asking for a score.
function sharedPuzzle(){
  if(!available(initial()))return false;
  const query=new URLSearchParams(location.search),weekly=query.has('bonus');
  const raw=query.get(weekly?'bonus':'day');
  if(!raw||!/^\d{4}-\d\d-\d\d$/.test(raw)||!weekly&&raw===iso(calendarDate))return false;
  const then=new Date(raw+'T12:00:00Z');
  if(!Number.isFinite(+then)||then.toISOString().slice(0,10)!==raw)return false;
  const date=then.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC',
    ...(raw.slice(0,4)!==iso(calendarDate).slice(0,4)?{year:'numeric'}:{})});
  $('arrival-title').textContent=weekly?'Weekly Challenge':'A fresh Daily!';
  $('arrival-note').textContent=weekly?'That Challenge is in the app. Try today’s puzzle here!':
    'That link is for '+date+'. Today’s puzzle is different.';
  const learn=$('arrival-learn'),go=$('arrival-go');
  learn.hidden=!(prefs.lesson||!prefs.seenIntro&&!read(initial().id));
  $('arrival').hidden=false;document.querySelector('.loading').hidden=true;
  const begin=async lessonFirst=>{
    if($('arrival').hidden)return;
    $('arrival').hidden=true;document.querySelector('.loading').hidden=false;
    calendarDate=today();
    history.replaceState(null,'',location.pathname+'?'+initial().id);
    prefs.seenIntro=true;
    if(lessonFirst)prefs.lesson=1;else delete prefs.lesson;
    remember();loaded=true;
    if(lessonFirst)teach();else await route()
  };
  go.onclick=()=>begin(false);learn.onclick=()=>begin(true);
  landscape();return true
}
async function start(){
  try{
    // Fetch today's puzzle alongside the board artwork.
    calendarDate=today();
    [shapes]=await Promise.all([json('shapes.json?v=468'),loadArt(),loadWeek(clampWeek(calendarDate))]);
    decorate(document);if(sharedPuzzle())return;loaded=true;if(newcomer())teach();else await route()
  }catch{loadError()}
}
start();
