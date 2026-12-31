import {Drawing} from './illustration.js?v=460';
import {readBoard,jarWhy,scoops,jamFor} from './rules.js?v=460';

export class Controls {
  constructor(canvas,B,run,kind,change,tip) {
    this.canvas=canvas;this.b=B;this.run=run;this.change=change;this.tip=tip;
    this.drawing=new Drawing(B,canvas,kind);
    this.targets=document.getElementById('targets');
    this.box=document.getElementById('surface');
    this.stage=document.getElementById('stage');
    this.layoutMedia=matchMedia('(max-height:565px) and (min-aspect-ratio:6/5)');
    this.controller=new AbortController();
    // While somebody learns, one square alone may answer (see lesson.js). Anything else calls bump.
    this.only=-1;this.bump=null;
    const listen=(target,event,fn)=>target.addEventListener(event,fn,{signal:this.controller.signal});
    this.buttons={};
    const button=(pos,id)=>{
      const el=document.createElement('button');
      el.dataset[pos]=id;
      listen(el,'click',e=>{if(!e.detail)this.activate({[pos]:id})});
      // The board is one stop for Tab. The keys find their way from there (see key).
      el.tabIndex=-1;listen(el,'focus',()=>this.stop(el));
      this.targets.append(el);this.buttons[pos+id]=el;
    };
    for(const p of B.jars)button('pin',p.p);
    for(const c of B.cells)button('c',c);
    this.stop(this.buttons['c'+B.cells[0]]);
    this.obs=new ResizeObserver(()=>this.fit());
    this.field=document.getElementById('playfield');
    this.obs.observe(this.field);
    this.obs.observe(this.stage);
    listen(window,'resize',()=>this.fit());
    listen(this.drawing.motion,'change',()=>this.drawing.set(this.run,false));
    listen(this.targets,'contextmenu',e=>e.preventDefault());
    listen(this.targets,'pointerdown',e=>this.down(e));
    listen(this.targets,'pointermove',e=>this.move(e));
    listen(this.targets,'pointerup',e=>this.up(e));
    listen(this.targets,'pointerleave',()=>{if(!this.g)this.press(null)});
    for(const evt of ['lostpointercapture','pointercancel'])listen(this.targets,evt,e=>{
      if(this.g?.id===e.pointerId){this.g=null;this.press(null);this.drawing.set(this.run,false)}
    });
    this.fit();this.sync(false)
  }
  held(c){if(this.only<0||c===this.only)return false;this.bump?.();return true}
  stop(el){if(this.at)this.at.tabIndex=-1;this.at=el;el.tabIndex=0}
  // The game's keys: arrows or W, A, S and D go from square to square, J to the jars and back. The first one shows the outline.
  // True when the key was for the board. Space and Enter on a square or jar are its button's own.
  key(k){
    const step={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]}[k];
    const on=this.targets.contains(document.activeElement)?document.activeElement:null,d=this.drawing;
    const place=el=>el.dataset.pin!=null?d.point(+el.dataset.pin):d.center(+el.dataset.c),show=el=>{el?.focus({preventScroll:true});return true};
    const near=(jars,rate)=>{
      const [x,y]=place(this.at);let best=null,low=Infinity;
      for(const el of Object.values(this.buttons)){
        if((el.dataset.pin!=null)!==jars)continue;
        const p=place(el),r=rate(p[0]-x,p[1]-y);if(r<low){low=r;best=el}
      }
      return best
    };
    if(k==='j')return show(near(this.at.dataset.pin==null,(x,y)=>Math.hypot(x,y+1)));
    if(!step&&!['/','\\','Backspace','Delete',' ','Enter'].includes(k))return false;
    if(!on)return show(this.at);
    const jar=this.at.dataset.pin!=null;
    if(step)return show(near(jar,(x,y)=>{
      const far=x*step[0]+y*step[1],off=Math.abs(x*step[1])+Math.abs(y*step[0]);
      return far>1&&(jar?off<=far:off<1)?far+2*off:Infinity
    }));
    if(k===' '||k==='Enter')return false;
    if(!jar&&!this.held(+this.at.dataset.c))this.perform(()=>this.run.play([[+this.at.dataset.c,k==='/'?2:k==='\\'?1:0]]));
    return true
  }
  destroy(){
    this.controller.abort();this.obs.disconnect();this.drawing.destroy();this.targets.replaceChildren()
  }
  pause(yes){
    this.drawing.paused=yes;
    if(yes){this.g=null;this.drawing.selected=null;this.drawing.set(this.run,false)}
    else this.drawing.draw()
  }
  sync(animate=true,history=false){
    this.drawing.set(this.run,animate,history);
    const r=this.run.view,W=this.b.w;
    for(const j of r.jars){
      const row=1+Math.floor(j.p/(W+1)),col=1+j.p%(W+1);
      const open=j.fill.length+(j.fill.length===1?' square':' squares');
      const detail=j.left<0?(j.count===0?'There’s no jam here':'There’s not enough jam here'):j.bad?'Leftovers: '+(j.free.length?jamFor(j.left,j.free.length):scoops(j.left)+' and no squares left'):
        !j.left?(j.count===0?'No jam here':'No jam left here'):j.free.length?jamFor(j.left,j.free.length):scoops(j.left)+' left';
      this.buttons['pin'+j.p].setAttribute('aria-label','Jar at row '+row+', column '+col+'. '+detail+(j.fill.length?j.left?'. Tap to fill '+open:'. Tap to turn '+open+' away':''))
    }
    for(const c of this.b.cells){
      const name=['blank','top left to bottom right','top right to bottom left'][this.run.state.values[c]];
      const detail=[];
      const pos=this.b.edges[c].slice(1).flat();
      const corner=['top left','bottom right','top right','bottom left'];
      pos.forEach((p,i)=>{
        const place=corner[i];
        for(const [k,a] of [['heart',this.b.hearts],['burrow',this.b.holes]])a.forEach((pair,j)=>{
          if(pair.includes(p))detail.push(place+' '+k+' '+(j+1))
        });
        if(this.b.clouds.includes(p))detail.push(place+' grump');
        for(const [pt,n] of this.b.tags)if(pt===p)detail.push(place+' name tag '+n);
      });
      this.b.flies.forEach((pair,j)=>pair.forEach((door,i)=>{
        if((door>>2)===c)detail.push(['top','right','bottom','left'][door&3]+(i?' flower ':' firefly ')+(j+1))
      }));
      const label=['Row '+(1+Math.floor(c/W))+', column '+(1+c%W),name,...detail];
      this.buttons['c'+c].setAttribute('aria-label',label.join('. '))
    }
  }
  fit(){
    const dr=this.drawing;
    dr.flip=this.layoutMedia.matches&&this.b.w!==this.b.h;
    const field=this.field;
    // Decide from the viewport and the actual puzzle aspect ratio. The stage
    // itself changes height with the layout, so using it here would oscillate.
    const portrait=!dr.flip&&field.clientWidth<=540&&field.clientHeight>field.clientWidth;
    const width=this.stage.getBoundingClientRect().width;
    const target=Math.min(1.04,width/dr.width);
    let layout='';
    if(portrait){
      const style=getComputedStyle(field);
      const room=field.clientHeight-target*dr.height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
      if(room<200)layout='snug';
      if(room<154)layout='compact';
      if(room<135)layout='short';
    }
    if(field.dataset.fit!==layout)field.dataset.fit=layout;
    const free=this.stage.getBoundingClientRect().height;
    const scale=Math.max(.01,Math.min(target,free/dr.height));
    this.box.style.width=dr.width*scale+'px';this.box.style.height=dr.height*scale+'px';
    dr.resize(dr.flip);
    for(const el of Object.values(this.buttons)){
      const pin=el.dataset.pin!=null,size=pin?58:78;
      const [x,y]=pin?dr.point(+el.dataset.pin):dr.center(+el.dataset.c);
      Object.assign(el.style,{left:100*(x+dr.gutter-size/2)/dr.width+'%',top:100*(y+dr.gutter+dr.cap-size/2)/dr.height+'%',width:100*size/dr.width+'%',height:100*size/dr.height+'%'})
    }
    this.settle()
  }
  // The buttons below stand midway between the board and the end of the open space, on every screen, but never more than 22 px from that end.
  // On an iPhone the open space goes on for about 16 px under the page, down to Safari's floating bar.
  settle(){
    const row=document.getElementById('actions'),skip=document.getElementById('skip');row.style.translate='';
    if(this.drawing.flip||getComputedStyle(row).flexDirection==='column')return;
    const end=this.field.getBoundingClientRect().bottom,r=row.getBoundingClientRect(),lesson=!skip.hidden,over=(lesson?skip:this.box).getBoundingClientRect().bottom;
    const air=document.documentElement.dataset.bars!=null&&innerWidth<540?16:0,below=end-r.bottom+air,sink=Math.min(below-Math.min((r.top-over+below)/2,22),below-air-5);
    row.style.translate='0 '+(lesson?Math.max(0,sink):sink).toFixed(1)+'px'
  }
  updateHint(h=this.drawing.hint){
    if(h!==this.drawing.hint)this.drawing.hintAt=performance.now();
    this.drawing.hint=h;this.drawing.draw()
  }
  // Where a point of the board, a square, a jar or a firefly sits on the screen, and how much room it takes.
  screen([x,y],room=0){
    const d=this.drawing,r=this.box.getBoundingClientRect();
    return {x:r.left+(x+d.gutter)*r.width/d.width,y:r.top+(y+d.gutter+d.cap)*r.height/d.height,r:room*r.width/d.width}
  }
  spot(q){
    const d=this.drawing;
    return q.door!=null?this.screen(d.door(q.door),30):q.pin!=null?this.screen(d.point(q.pin),36):this.screen(d.center(q.c),46)
  }
  coords(e){
    const r=this.box.getBoundingClientRect(),d=this.drawing;
    const a=((e.clientX-r.left)*d.width/r.width-d.gutter)/100,b=((e.clientY-r.top)*d.height/r.height-d.gutter-d.cap)/100;
    return d.flip?[b,a]:[a,b]
  }
  cell([x,y]){
    const {w,h,mask}=this.b;
    if(x<0||y<0||x>=w||y>=h)return -1;
    const c=Math.floor(y)*w+Math.floor(x);
    return mask[c]==='1'?c:-1
  }
  hit(q,other=false){
    const [x,y]=q,c=this.cell(q);
    if(!other){
      const px=Math.round(x),py=Math.round(y),pin=py*this.b.stride+px;
      const dist=Math.hypot(x-px,y-py);
      if(px>=0&&px<=this.b.w&&py>=0&&py<=this.b.h&&this.buttons['pin'+pin]){
        // On squares of 80 px and up a jar answers only inside its own picture, as in the game.
        const r=this.box.getBoundingClientRect(),sq=100*r.width/(this.drawing.width||1),dx=x-px,dy=y-py;
        if(sq>=80?Math.abs(dx)<.185&&dy>-.235&&dy<.27:dist<(c<0?.41:.335))return {pin}
      }
    }
    if(c>=0)return {c};
    return null
  }
  // As in the game: a swipe may begin beside the squares, on the outer part of a jar at the edge or just off the board.
  near([x,y]){return [[-.4,0],[.4,0],[0,-.4],[0,.4],[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].some(([a,b])=>this.cell([x+a,y+b])>=0)}
  press(q,hover=false){
    const s=this.drawing.selected;
    if(s?.c===q?.c&&s?.pin===q?.pin&&(!q||s.hover===hover))return;
    this.drawing.selected=q&&{...q,hover};this.drawing.draw()
  }
  perform(fn){
    if(this.run.done)return;
    // Drop the highlight without painting a new position with the previous heads.
    this.drawing.selected=null;
    const touched=fn();
    if(touched){this.sync();this.change()}else this.drawing.set(this.run,false)
  }
  activate(q,back=false){
    if(!q||this.run.done||this.held(q.c))return;
    if(q.pin!=null){
      const j=this.run.view.jars.find(j=>j.p===q.pin);
      if(!j.fill.length){
        this.press(null);
        const why=jarWhy(j);
        if(why){this.tip(why,{pin:q.pin},j.left<0?(j.count===0?'tapEmpty':'tapOver'):j.bad?'tapLack':'tapWait');this.drawing.refuse(q.pin)}
        return
      }
      this.perform(()=>{
        const filled=this.run.fill(q.pin);
        if(filled&&j.fill.length>1)this.drawing.showFill(j);
        return filled
      })
    }else{
      // The first tap on a dotted square goes the way its dots point.
      const along=!back&&this.dots?.c===q.c&&!this.run.state.values[q.c]&&this.dots.v;
      // A quick second tap there is the habit of tapping twice, and would undo what the hint just showed.
      const f=this.filled;
      if(!along&&f?.run===this.run&&f.c===q.c&&this.run.state.values[q.c]&&performance.now()-f.at<600){this.press(null);return}
      this.filled=along?{run:this.run,c:q.c,at:performance.now()}:null;
      this.perform(()=>along?this.run.play([[q.c,along]]):this.run.tap(q.c,back))
    }
  }
  down(e){
    if(this.run.done||e.button===1)return;
    if(this.g){
      const prior=this.g;this.g=null;
      if(!prior.drawn.size&&performance.now()-prior.time<340)this.activate(prior.target,prior.back);
      else if(prior.drawn.size)this.perform(()=>this.run.play([...prior.drawn]));
      if(this.run.done)return;
    }
    const q=this.coords(e),back=e.button===2,hit=this.hit(q,back);
    if(!hit&&(back||!this.near(q)))return;
    if(hit){e.preventDefault();if(this.held(hit.c))return}
    this.targets.setPointerCapture(e.pointerId);
    this.g={id:e.pointerId,back,start:q,prev:q,anchor:q,cell:this.cell(q),first:this.cell(q),far:0,time:performance.now(),target:hit,drawn:new Map(),entered:this.cell(q)>=0};
    if(hit)this.press(hit)
  }
  move(e){
    if(this.run.done)return;
    const g=this.g,q=this.coords(e);
    if(!g){if(e.pointerType==='mouse'){const at=this.hit(q);this.press(this.only<0||at?.c===this.only?at:null,true)}return}
    if(e.pointerId!==g.id)return;
    g.far=Math.max(g.far,Math.hypot(q[0]-g.start[0],q[1]-g.start[1]));
    const n=Math.min(120,Math.ceil(Math.hypot(q[0]-g.prev[0],q[1]-g.prev[1])*12));
    // From outside, only once it has gone too far for a tap on a jar. It is measured from where the finger went down.
    const out=g.first<0,far=!out||g.far>=.43;
    for(let i=1;i<=n;i++){
      const pt=q.map((v,j)=>g.prev[j]+(v-g.prev[j])*i/n),c=this.cell(pt);
      if(c!==g.cell){
        g.cell=c;g.anchor=!g.entered&&c>=0&&Math.hypot(pt[0]-g.start[0],pt[1]-g.start[1])<.6?g.start:pt;
        if(c>=0)g.entered=true
      }
      if(c<0||!far||g.drawn.has(c)||this.only>=0&&c!==this.only)continue;
      const dx=pt[0]-g.anchor[0],dy=pt[1]-g.anchor[1],size=Math.hypot(dx,dy);
      if(size>=.31&&Math.min(Math.abs(dx),Math.abs(dy))>=.38*size){
        g.drawn.set(c,dx*dy>0?1:2);
        const V=this.run.state.values.slice();for(const [cell,v] of g.drawn)V[cell]=v;
        this.drawPreview(V,[...g.drawn.keys()])
      }
    }
    g.prev=q;
    if(g.far>.22&&(g.target||far))this.press(g.cell>=0?{c:g.cell}:null)
  }
  drawPreview(V,drawn){
    // A swipe reaches as it goes. Wait for finger-up to celebrate a win.
    const view=readBoard(this.b,V);
    view.won=false;
    this.drawing.set({state:{values:V,last:drawn.at(-1)},view,order:()=>this.run.order(drawn)})
  }
  up(e){
    if(e.pointerId!==this.g?.id)return;
    this.move(e);const g=this.g;this.g=null;
    if(g.drawn.size)this.perform(()=>this.run.play([...g.drawn]));
    else if(g.far<.32&&(g.target?.pin!=null||g.first===g.cell||g.far<.22))this.activate(g.target,g.back);
    this.press(null)
  }
}
