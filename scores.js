// How a finish compares with everybody else's: the same service, the same order and the same words as in the game.
// The page sends a first finish by itself, without a question, as privacy.html says. With it goes a random code made for this one puzzle, so it
// counts only once. There is no name in it and nothing that would connect one day with the next.
const api='https://scores.cramjamgame.com/api/daily/finish';
// Only the real page counts. A copy on somebody's computer, or a test, never sends a score.
const real=()=>/^(www\.)?cramjamgame\.com$/.test(location.hostname);
const whole=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high;
const known=a=>whole(a?.top,1,100)&&whole(a.crowns,0,100);
// (a finish from before the comparison doesn't say if a hint was used, and was never meant to be sent)
const fits=r=>whole(r?.time,1,86400)&&typeof r.gold==='boolean'&&typeof r.help==='boolean';
export const place=a=>known(a)?'Top '+a.top+'% of all players':'';

export class Scores {
  // read and write are the page's own store, node is the row on the result card
  constructor({read,write,node,seen,changed}){
    Object.assign(this,{read,write,node,seen,changed,going:new Map()});
    this.text=node.querySelector('span');
    document.addEventListener('visibilitychange',()=>this.plan());
    window.addEventListener('online',()=>{if(this.failed)this.again()})
  }
  usable(key,first){return real()&&!key.weekly&&fits(first)&&!!globalThis.crypto?.getRandomValues}
  saved(key){return this.read('score='+key.day)||{}}
  summary(key){return place(this.saved(key))}
  // Counts a first finish, and brings back its place. The service keeps the first entry of a code, so asking again never counts twice.
  send(key,first){
    if(!this.usable(key,first))return Promise.resolve();
    if(this.going.has(key.id))return this.going.get(key.id);
    let {ticket,...rest}=this.saved(key);
    if(!/^[0-9a-f]{32}$/.test(ticket||'')){
      ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      this.write('score='+key.day,{ticket})
    }
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),7500);
    // (no Content-Type of our own: with one, the browser would ask for permission first, a second request every time)
    const job=fetch(api,{method:'POST',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',keepalive:true,signal:stop.signal,
      body:JSON.stringify({puzzle:+key.day.replaceAll('-',''),ticket,seconds:first.time,crown:first.gold,help:first.help})
    }).then(async r=>{
      const a=r.status===409?{closed:true}:r.ok?await r.json():null;
      if(!a||!known(a)&&!a.waiting&&!a.closed)throw Error('scores unavailable');
      // (a place that was shown once stays)
      this.write('score='+key.day,{ticket,...known(a)?{top:a.top,crowns:a.crowns}:known(rest)?rest:{waiting:!!a.waiting},...a.final||a.closed?{closed:true}:{}})
    }).finally(()=>{clearTimeout(timer);this.going.delete(key.id)});
    this.going.set(key.id,job);return job
  }
  // The row under the result. It looks again after 1, 2, 5 and 10 minutes, then every 30, while the card can be seen.
  show(key,first){
    this.hide();
    if(!this.usable(key,first))return;
    this.now={key,first,turn:0};this.failed=false;this.told=this.summary(key);
    this.node.hidden=false;this.look()
  }
  hide(){clearTimeout(this.timer);this.now=null;this.node.hidden=true}
  again(){if(this.now)this.now.turn=0;return this.look()}
  async look(){
    const now=this.now;if(!now)return;
    clearTimeout(this.timer);this.busy=true;this.failed=false;this.paint();
    let ok=true;try{await this.send(now.key,now.first)}catch{ok=false}
    if(this.now!==now)return;
    this.busy=false;this.failed=!ok;this.paint();
    now.due=Date.now()+[1,2,5,10,30][Math.min(now.turn++,4)]*60000;this.plan();
    const told=this.summary(now.key);
    if(told!==this.told){this.told=told;this.changed(now.key,told)}
  }
  plan(){
    clearTimeout(this.timer);
    const now=this.now;if(!now?.due||this.busy||document.hidden||this.saved(now.key).closed)return;
    this.timer=setTimeout(()=>this.seen()?this.look():this.plan(),Math.max(1500,now.due-Date.now()))
  }
  // What the row says. A place on the card never turns back into “Checking” while a newer one is fetched.
  paint(){
    const a=this.saved(this.now.key),top=place(a);
    this.state=top?'top':this.busy?'busy':this.failed?'failed':a.waiting?'waiting':'closed';
    const text=top||{busy:'Checking scores…',failed:'Can’t connect · Try again',waiting:'Waiting for 30 finishes',closed:'Comparisons closed'}[this.state];
    if(this.text.textContent!==text)this.text.textContent=text;
    this.node.dataset.state=this.state;this.node.disabled=this.state==='busy'
  }
  // The words behind a tap on the row.
  about(){
    const a=this.saved(this.now.key),top=place(a);
    return {top:top||this.text.textContent,lines:[
      ...top?[a.crowns+'% of players earned a crown.']:a.waiting?['Scores appear after 30 finishes. We’ll keep checking while this page is open.']:[],
      'Crowns come first, then solves without hints, then solves with hints. Time breaks ties within each group.']}
  }
}
