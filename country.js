// The day’s scene, painted for this screen: the game’s own painter (made by site-country.py, don’t edit here).
const S=null;
export function arCountry(W,H,chap,night,special,ground,cozy=false,variant=0){
 const {min,max,sin,cos,PI}=Math;
 const c=[0,1,2,3,4,5,6,3,0,1,2,5,6,0,4,3,4,2,6,1][chap]??0;
 const v=chap<7?variant%3:[1,2,1,2,1,1,2,0,2,1,0,2,2][chap-7]||0;
 const dark=night||special==='extreme',dusk=special==='hard'&&!dark;
 const wide=W>1.18*H;
 const land=wide?H:min(H,max(.69*H,ground));
 const X=W/1000,Y=land/1000,unit=min(W/390,H/705),top=min(H*.18,56+max(0,H-780)*.03);
 let roof=.235*land,frame=[],metric="",g;
 const clamp=(u,l,h)=>max(l,min(h,u));
 const tone=(a,b)=>dark?b:a;
 const palette=(a,b)=>tone(a,b).split(' ').map(s=>'#'+s);
 const cache=new Map();
 const nearInk=dark?['#292037','#1d1c32','#2b2140','#202038','#1c182f','#291732','#17162c'][c]
                   :['#352b3f','#26303e','#3c2d49','#263045','#2c203e','#392139','#20233f'][c];
 const farInk=dark?['#342943','#24233b','#393150','#282640','#2c2146','#3c2647','#201d3e'][c]
                  :['#484053','#364453','#554567','#40405a','#443854','#513655','#273452'][c];
 const nib=max(.80,min(1.5,unit));
 let strokeScale=1;
 function pathOf(d){
   const cached=cache.get(d);if(cached)return cached;
   const p=new Path2D(d);cache.set(d,p);return p
 }
 // Hills use unequal axes. Trace them in device space so slopes and flats have the same weight.
 function edge(d,width,color=nearInk){
   const p=pathOf(d),m=g.getTransform(),q=new Path2D();
   q.addPath(p,m);g.save();g.resetTransform();
   g.strokeStyle=color;g.lineWidth=strokeScale*width;g.stroke(q);g.restore()
 }
 function pen(ctx){
   g=ctx;g.save();g.lineJoin=g.lineCap='round';
   strokeScale=nib*Math.abs(ctx.getTransform().a)
 }
 function P(d,f,width=0,color){
   g.fillStyle=f;g.fill(pathOf(d));
   if(width)edge(d,width,color)
 }

 function dot(x,y,r,f){
   g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=f;g.fill()
 }
 function box(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
 function at(x=0,y=0,sx=1,sy=sx){g.save();g.translate(x,y);g.scale(sx,sy)}
 function end(){g.restore()}
 // A small thing on a hill or treetop that is stretched to the screen: it sits at its spot there, but keeps its own shape (322).
 function own(x,y,k=1){
   const m=g.getTransform(),a=Math.hypot(m.a,m.b)||1,d=Math.hypot(m.c,m.d)||1,s=Math.sqrt(a*d);
   at(x,y,k*s/a,k*s/d)
 }
 function horizon(){at(0,0,X,Y)}
 // The levels where Ollie explains something over the board. On a phone or tablet the open sky there belongs to Ollie and the words.
 function ollieSky(){return !wide&&!!S&&[0,1,2,3,4,5,19,20,21,22,23,43,63,65,79,101].includes(S.lvl)}
 function fitScenery(bottom,upper=0,blocks=[]){
   const stamp=[upper,bottom,...blocks.flatMap(b=>[b.left,b.top,b.right,b.bottom])].map(Math.round).join();
   if(metric===stamp)return false;
   metric=stamp;roof=bottom>upper?upper:.235*land;frame=blocks;
   return true
 }
 function room(x,y,w,a,b,far=W){
   const ok=q=>q-w>=6&&q+w<=W-6&&!frame.some((f,i)=>i&&q+w>f.left&&q-w<f.right&&y+b>f.top&&y-a<f.bottom);
   for(let d=0;d<far;d++)for(const q of [x+d,x-d])if(ok(q)){
     // (not close to one side of its gap: in the middle, or with air around it)
     let l=q,r=q;while(ok(l-1))l--;while(ok(r+1))r++;
     const m=min((r-l)/2,14*u);return clamp(x,l+m,r-m)
   }
   return null
 }
 // How much is open between the header and the board
 function strip(){return roof-max(0,...frame.slice(2).filter(f=>f.bottom<=roof).map(f=>f.bottom))}
 function take(x,y,w,a,b){frame.push({left:x-w,right:x+w,top:y-a,bottom:y+b,thing:true})}
 // The headland's own part of a drawing, longer by D: its left edge stays where it is.
 function longer(d,D){
   return D?d.split(/(?=M)/).map(p=>{
     const n=p.match(/[A-Z]|-?[\d.]+/g);let c='',k=0,out='',big=false;
     const walk=f=>{c='';k=0;for(const t of n)if(/[A-Z]/.test(t)){c=t;k=0;f(t,null)}else{f(t,c==='H'||c!=='V'&&k%2===0);k++}};
     walk((t,x)=>{if(x&&+t>700)big=true});if(big)return p;
     walk((t,x)=>{out+=(/[A-Z]/.test(t)?'':' ')+(x&&+t>=0?+t+D:t)});return out
   }).join(''):d
 }
 function free(x,y,rad){
   return !frame.some(b=>Math.hypot(x-clamp(x,b.left,b.right),y-clamp(y,b.top,b.bottom))<rad)
 }
 // Make room for full-height tool strips on a rotated phone. Reserve
 // the footprint of the object, including its entire movement.
 function flank(x,y,r){
   if(!wide||!frame.length)return x;
   const left=x<W*.5;
   let lo=left?r:frame[0].right+r,hi=left?frame[0].left-r:W-r;
   for(let i=1;i<frame.length;i++){
     const b=frame[i];
     if(y+r<b.top||b.bottom<y-r||b.right-b.left>W*.56)continue;
     if(left&&b.right<W*.38)lo=max(lo,b.right+r);
     if(!left&&b.left>W*.62)hi=min(hi,b.left-r)
   }
   return lo>hi?x:clamp(x,lo,hi)
 }
 // Work in screen coordinates for small objects. Never stretch a moon, mushroom
 // or the silhouettes of the trees to fill a wide display.
 const u=min(unit,1.75),flip=v===1;
 const ink=nearInk+'b3',soft=farInk+'61';
 let topGap,footGap,sun,wave,glint,shore,beam,bridgeX;
 const accents=[];
 function fade(a,b,y1,y2){
   const grad=g.createLinearGradient(0,y1,0,y2);grad.addColorStop(0,a);grad.addColorStop(1,b);
   return grad
 }
 function field(a,b,y1=0,y2=.53*land){box(0,0,W,H,fade(a,b,y1,y2))}
 function oval(x,y,w,h,color){
   g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fillStyle=color;g.fill()
 }
 function vista(reverse=flip){
   horizon();if(reverse){g.translate(1000,0);g.scale(-1,1)}
 }
 function rim(s=.91){
   // On tall layouts let the waterline and ground follow the lower edge of the board.
   return wide?s*land:land-min((1-s)*land,max(7*u,.30*footGap))
 }
 function grass(x,y,k,a,b){
   at(x,y,k);
   P('M-5 1Q-10-10-18-11Q-8-12-3-5Q-7-15-2-21Q4-14 2-5Q10-14 18-12Q10-9 6 0Z',a);
   P('M-4 1Q-9-6-13-6Q-3-6 0-2Q5-7 11-7L5 1Z',b);end()
 }
 function pine(x,y,k,col,tip){
   at(x,y,k);
   P('M-3 1L-4-9Q-16-8-23-12Q-16-19-12-30L-18-28Q-8-42-7-50L-13-47Q-3-64 0-76Q5-60 13-48L9-49Q11-39 20-29L14-30Q16-20 24-13Q16-9 4-9L3 1Z',col);
   if(tip)P('M0-75Q4-63 11-52L4-54L6-49L0-52Q-5-49-9-49Q-2-61 0-75M-10-35Q-4-36 0-39L6-36L0-35L-2-32Z',tip);
   end()
 }
 // ---- Brushwork for the backdrops. Marks are laid in screen units inside a
 // landform, stay close to its own tone and leave out the place of the board.
 let M0=null;
 const chance=n=>{const s=sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
 const blend=(a,b,t)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return '#'+A.map((q,i)=>Math.round(q+(B[i]-q)*t).toString(16).padStart(2,'0')).join('')};
 const lift=(a,t=.3)=>blend(a,dark?'#c9d2ff':'#fffbe2',dark?t*.62:t),sink=(a,t=.3)=>blend(a,nearInk,t);
 const hid=(x,y,m=0)=>{const b=frame[0];return !!b&&x>b.left-m&&x<b.right+m&&y>b.top-m&&y<b.bottom+m};
 const plane=(d,f,width=0,col,rev=flip)=>{vista(rev);P(d,f,width,col);end()};
 // Outlines around the marks being laid. A mark that would touch one looks
 // for another place, and is left out if there is none.
 let rims=[],curls=[];const flats=new Map();
 function rimOf(d,m){
   const key=d+[m.a,m.d,m.e,m.f].map(q=>q.toFixed(2));if(flats.has(key))return flats.get(key);
   const out=[],bits=d.match(/[A-Za-z]|-?\d*\.?\d+/g),num=()=>+bits[i++],to=(p,q)=>{const e=m.a*p+m.e,f=m.d*q+m.f;out.push([lx,ly,e,f]);lx=e;ly=f};let i=0,a=0,b=0,s0=0,s1=0,cmd='M',lx=0,ly=0;
   while(i<bits.length){
     if(/[A-Za-z]/.test(bits[i]))cmd=bits[i++];
     if(cmd==='Z'){to(s0,s1);a=s0;b=s1}
     else if(cmd==='M'){a=s0=num();b=s1=num();lx=m.a*a+m.e;ly=m.d*b+m.f;cmd='L'}
     else if(cmd==='L'){a=num();b=num();to(a,b)}
     else if(cmd==='H'){a=num();to(a,b)}
     else if(cmd==='V'){b=num();to(a,b)}
     else if(cmd==='Q'){const c1=num(),d1=num(),p=num(),q=num();for(let j=1;j<=8;j++){const t=j/8,s=1-t;to(s*s*a+2*s*t*c1+t*t*p,s*s*b+2*s*t*d1+t*t*q)}a=p;b=q}
     else if(cmd==='C'){const c1=num(),d1=num(),c2=num(),d2=num(),p=num(),q=num();for(let j=1;j<=14;j++){const t=j/14,s=1-t;to(s*s*s*a+3*s*s*t*c1+3*s*t*t*c2+t*t*t*p,s*s*s*b+3*s*s*t*d1+3*s*t*t*d2+t*t*t*q)}a=p;b=q}
     else break
   }
   flats.set(key,out);return out
 }
 const placed=(rev,down=0)=>({a:rev?-X:X,d:Y,e:rev?1000*X:0,f:down*Y});
 function clear_(pts,r=2.5*u){
   for(const set of rims)for(const [a,b,c,d] of set)for(const [p,q] of pts){
     if(p<Math.min(a,c)-r||p>Math.max(a,c)+r||q<Math.min(b,d)-r||q>Math.max(b,d)+r)continue;
     const e=c-a,f=d-b,t=clamp(((p-a)*e+(q-b)*f)/(e*e+f*f||1),0,1);if((p-a-e*t)**2+(q-b-f*t)**2<r*r)return false
   }
   return true
 }
 const ring_=l=>l.map((p,i)=>[...p,...l[(i+1)%l.length]]),chain=l=>l.slice(1).map((p,i)=>[...l[i],...p]);
 // `fronts` are nearer shapes that will cover part of this one.
 function within(d,fn,rev=flip,down=0,fronts=[]){
   const keep=[rims,curls];rims=[rimOf(d,placed(rev,down)),...fronts.map(f=>Array.isArray(f)?rimOf(f[0],placed(f[1],f[2]||0)):rimOf(f,placed(rev,down)))];curls=[];
   g.save();g.scale(X,Y);if(down)g.translate(0,down);if(rev){g.translate(1000,0);g.scale(-1,1)}
   g.clip(pathOf(d));g.setTransform(M0);fn();for(const c of curls)curl_(...c);g.restore();[rims,curls]=keep
 }
 // The same, for a shape drawn under a transform of its own.
 function inside_(d,fn,fronts=[]){
   const m=M0.inverse().multiply(g.getTransform()),keep=rims;rims=[d,...fronts].map(e=>rimOf(e,m));
   g.save();g.clip(pathOf(d));g.setTransform(M0);fn();g.restore();rims=keep
 }
 // The upper edge of a landform, in screen units from left to right.
 const crests=new Map();
 function crest(d,rev=flip){
   const key=d+rev;if(crests.has(key))return crests.get(key);
   const l=[],bits=d.match(/[A-Za-z]|-?\d*\.?\d+/g),num=()=>+bits[i++];let i=0,a=0,b=0,cmd='M';
   while(i<bits.length){
     if(/[A-Za-z]/.test(bits[i]))cmd=bits[i++];
     if(cmd==='M'){a=num();b=num();l.push([a,b]);cmd='L'}
     else if(cmd==='L'){const p=num(),q=num();for(let j=1;j<=6;j++)l.push([a+(p-a)*j/6,b+(q-b)*j/6]);a=p;b=q}
     else if(cmd==='Q'){const c1=num(),d1=num(),p=num(),q=num();for(let j=1;j<=12;j++){const t=j/12,s=1-t;l.push([s*s*a+2*s*t*c1+t*t*p,s*s*b+2*s*t*d1+t*t*q])}a=p;b=q}
     else if(cmd==='C'){const c1=num(),d1=num(),c2=num(),d2=num(),p=num(),q=num();for(let j=1;j<=16;j++){const t=j/16,s=1-t;l.push([s*s*s*a+3*s*s*t*c1+3*s*t*t*c2+t*t*t*p,s*s*s*b+3*s*s*t*d1+3*s*t*t*d2+t*t*t*q])}a=p;b=q}
     else break
   }
   const out=l.map(([p,q])=>[(rev?1000-p:p)*X,q*Y]).sort((p,q)=>p[0]-q[0]);crests.set(key,out);return out
 }
 function on(l,x){let i=0;while(i<l.length-2&&l[i+1][0]<x)i++;const [a,b]=l[i],[c,d]=l[i+1],t=clamp((x-a)/((c-a)||1),0,1);return b+(d-b)*t}
 const stamp_=(p,d,x,y,sx,sy=Math.abs(sx),r=0)=>p.addPath(pathOf(d),new DOMMatrix([sx*cos(r),sx*sin(r),-sy*sin(r),sy*cos(r),x,y]));
 const fill=(p,f)=>{g.fillStyle=f;g.fill(p)},line=(p,f,w)=>{g.strokeStyle=f;g.lineWidth=w;g.stroke(p)};
 const TREES={
   round:['M-1.7 1.4V-3.6C-9.4-2.8-14.4-6.4-12.2-11.8C-15.6-17.4-10-24-4-22.8C.4-27.6 9-25.6 10-20C15.4-16.4 14-7.8 8.8-5.6Q5-3.8 1.7-3.8V1.4Z','M-11-12.6C-13.4-17-9.2-21.8-4.2-20.8C-.6-25 7-23.6 8-19.4C4.4-20.4 1.2-18.8 .6-16C-2.8-17.4-6-15.4-5.6-12.4Q-8.4-10.6-11-12.6Z'],
   bush:['M-14 1.2C-17-4-11.4-9.4-7-7.8C-4.6-13 4-13 6-8C11.6-9.4 16.4-4 14 1.2Q0 3-14 1.2Z','M-12.6-2.6Q-10.4-7.4-6.4-6.2C-3.6-10.8 2.6-10.8 4.6-7Q0-7.4-1.8-4.2Q-7-5.8-12.6-2.6Z'],
   fir:['M-1.4 1.5V-3L-8.6-1.8L-4.8-8L-7.4-7.6L-3.4-14.4L-5.4-14L0-25L5.4-14L3.4-14.4L7.4-7.6L4.8-8L8.6-1.8L1.4-3V1.5Z','M0-25L-5.4-14L-3.4-14.4L-7.4-7.6L-4.8-8L-8.6-1.8L-3-2.8Q-2.4-8-1.4-9.6L-2.8-9.2Q-1.6-14-.6-16L-1.8-15.8Z']
 };
 // Trees in loose groups along a ridge. They share the tone of the hill.
 function grove(l,step,k,base,lit,{kind='round',seed=1,gaps=.42,sink_=1.2,from=0,to=W,quiet=false}={}){
   const A=new Path2D(),A2=new Path2D(),B=new Path2D();
   for(let x=from-step*.5,i=0;x<to+step;i++){
     const n=seed*37.7+i*5.13;x+=step*(.34+.8*chance(n));
     const thick=.5+.34*sin(x/(step*3.7)+seed*2.1)+.24*sin(x/(step*1.63)+seed);
     if(thick+.24*(chance(n+1)-.5)<gaps){x+=step*.7;continue}
     const low=kind==='round'&&(chance(n+4)<.3||thick<gaps+.09),[body,sun_]=TREES[low?'bush':kind];
     const s=k*(low?.6:(.62+.7*chance(n+2))*Math.min(1,.5+thick)),y=on(l,x)+(sink_+(low?.6:1.8*chance(n+5)))*k;if(quiet&&hid(x,y-8*k,2*u))continue;
     {const m=chance(n+3)<.5;stamp_(m?A2:A,body,x,y,m?-s:s,s)}stamp_(B,sun_,x,y,s,s)
   }
   fill(A,base);fill(A2,base);fill(B,lit)
 }
 // Longer grass in patches with a ragged top, as on the map.
 function sward(y0,y1,col,k=1,seed=1,much=.5){
   const p=new Path2D(),z=u*k,cw=132*z,ch=30*z;
   for(let j=0;y0+j*ch<y1;j++)for(let i=-1;i*cw<W+cw;i++){
     const n=seed*19.3+i*7.7+j*13.9;if(chance(n)>much)continue;
     let a,b,w,h,ok=false;
     for(let t=0;t<5&&!ok;t++){const e=n+t*53.7;a=(i+chance(e+1))*cw+(j&1)*cw*.5;b=y0+(j+.8*chance(e+2))*ch;w=(34+58*chance(e+3))*z*(1-.13*t);h=(6+6*chance(e+4))*z*(1-.08*t);ok=clear_(Array.from({length:15},(_,q)=>[a+w*(q-7)/7,b-h*.25]),Math.max(h*1.15,w/14)+1.6*u)}
     if(!ok||hid(a,b,-8*u)&&hid(a-w,b,-8*u)&&hid(a+w,b,-8*u))continue;
     const m=max(6,Math.round(w/(5.4*z)));p.moveTo(a-w,b);
     for(let q=1;q<=m;q++){const t=q/m,e=h*sin(PI*t),s=a-w+2*w*(t-.5/m),r=a-w+2*w*t;p.lineTo(s+1.2*z,b-e*(.9+.5*chance(n+q))-1.6*z);p.lineTo(r,b-e*.62)}
     p.bezierCurveTo(a+w*.5,b+h*.62,a-w*.4,b+h*.8,a-w,b)
   }
   fill(p,col)
 }
 function blades(y0,y1,low,lit,k=1,seed=1,much=.42){
   const A=new Path2D(),B=new Path2D(),z=u*k,cw=48*z,ch=21*z;
   for(let j=0;y0+j*ch<y1;j++)for(let i=-1;i*cw<W+cw;i++){
     const n=seed*23.1+i*9.1+j*17.3;if(chance(n)>much)continue;
     const m=3+Math.floor(3*chance(n+4)),e_=(m/2+.6)*3.6*z;let a,b,ok=false;for(let t=0;t<4&&!ok;t++){a=(i+chance(n+1+t*31.3))*cw;b=y0+(j+chance(n+2+t*31.3))*ch;ok=clear_([[a-e_,b+1.5*z],[a,b+1.5*z],[a+e_,b+1.5*z],[a-e_*1.2,b-9*z],[a,b-10*z],[a+e_*1.2,b-9*z]],2*u)}
     if(!ok||hid(a,b,-5*u))continue;const p=chance(n+3)<.45?B:A;
     for(let q=0;q<m;q++){const e=a+(q-m/2)*3.4*z,h=(5.4+5*chance(n+q*3))*z,r=(q-m/2+.5)*1.3*z;p.moveTo(e-1.1*z,b);p.quadraticCurveTo(e+r*.3,b-h*.6,e+r,b-h);p.quadraticCurveTo(e+r*.5+1.1*z,b-h*.45,e+1.1*z,b)}
   }
   fill(A,low);fill(B,lit)
 }
 function blooms(y0,y1,cols,k=1,seed=1,much=.16){
   const z=u*k,cw=74*z,ch=30*z,ps=cols.map(()=>new Path2D()),eye=new Path2D();
   for(let j=0;y0+j*ch<y1;j++)for(let i=-1;i*cw<W+cw;i++){
     const n=seed*41.3+i*6.1+j*11.9;if(chance(n)>much)continue;
     const a=(i+chance(n+1))*cw,b=y0+(j+chance(n+2))*ch,q=Math.floor(chance(n+3)*cols.length),m=3+Math.floor(3*chance(n+4));
     for(let e=0;e<m;e++){const s=a+(chance(n+e*3+5)-.5)*30*z,r=b+(chance(n+e*3+6)-.5)*12*z,h=(1.5+.8*chance(n+e))*z;if(r>H-2.4*h||hid(s,r,4*u)||!clear_([[s,r]],h*2+3.5*u))continue;for(const [c1,d1] of [[-1,-.4],[.2,-1.1],[1.1,-.2],[.4,.9],[-.8,.8]]){ps[q].moveTo(s+c1*h+h*.8,r+d1*h);ps[q].arc(s+c1*h,r+d1*h,h*.8,0,2*PI)}eye.moveTo(s+h*.6,r);eye.arc(s,r,h*.6,0,2*PI)}
   }
   ps.forEach((p,q)=>fill(p,cols[q]));fill(eye,dark?'#e9b97c':'#ffd56b')
 }
 // Lens-shaped crests over their own troughs. Rows open out toward the viewer.
 function swell(y0,y1,lit,low,k=1,seed=1,much=.6,far=y0){
   const A=new Path2D(),B=new Path2D();
   for(let y=y0,j=0;y<y1;j++){
     const near=.42+.58*clamp((y-far)/(.36*land),0,1),z=u*k*near;y+=13*z*(1+.3*chance(j+seed));
     for(let x=-40*z,i=0;x<W+40*z;i++){
       const n=seed*29.3+i*8.7+j*14.1;x+=(38+66*chance(n))*z;if(chance(n+1)>much)continue;
       const w=(14+19*chance(n+2))*z,h=(1.5+1.1*chance(n+3))*z,b=y+7*z*(chance(n+4)-.5);if(hid(x,b,-4*u)||!clear_([-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(q=>[x+q*w,b]),3*z+u))continue;
       for(const [p,e] of [[A,0],[B,h*1.35]]){p.moveTo(x-w,b+e);p.quadraticCurveTo(x-w*.42,b+e-h*1.5,x+w*.06,b+e-h*.1);p.quadraticCurveTo(x+w*.5,b+e-h*1.05,x+w,b+e+h*.2);p.quadraticCurveTo(x+w*.42,b+e+h*.25,x+w*.02,b+e+h*.72);p.quadraticCurveTo(x-w*.4,b+e-h*.1,x-w,b+e)}
     }
   }
   fill(B,low);fill(A,lit)
 }
 // Cloud banks lie one behind another. Each has a lit rim, broad round
 // heads of uneven width and now and then a curl where the wind turns it.
 function bank(l,drop,r,f,rim_,seed=1,curl=.35){
   const p=new Path2D();let x=-r*(.4+chance(seed)),y=on(l,0)+drop;p.moveTo(x,H+20);p.lineTo(x,y);
   for(let i=0;x<W+r;i++){
     const n=seed*33.7+i*6.7,w=r*(.62+1.15*chance(n)),e=x+w,q=on(l,clamp(e,0,W))+drop+r*.42*(chance(n+1)-.5),mid=on(l,clamp(x+w*.5,0,W)),h=Math.min(w*(.42+.16*chance(n+2)),Math.max(w*.1,(Math.min(y,q)-mid-26*u)/.88));
     p.bezierCurveTo(x+w*.02,y-h*1.15,e-w*.06,q-h*1.2,e,q);
     {let [a,b]=[x,y];const l=[[a,b]];for(let t=1;t<=8;t++){const v=t/8,o=1-v;l.push([o*o*o*x+3*o*o*v*(x+w*.02)+3*o*v*v*(e-w*.06)+v*v*v*e,o*o*o*y+3*o*o*v*(y-h*1.15)+3*o*v*v*(q-h*1.2)+v*v*v*q+1.8*u])}rims.push(chain(l))}
     if(chance(n+3)<curl*1.5&&w>r*.7)curls.push([x,y,w,h,q,n,blend(f,rim_,.62)]);
     x=e;y=q
   }
   p.lineTo(x,H+20);p.closePath();fill(p,rim_);g.save();g.translate(0,3.6*u);fill(p,f);g.restore()
 }
 function curl_(x,y,w,h,q,n,col){
   for(let t=0;t<14;t++){
     const s=w*(.13-.004*t),a=x+w*(.26+.48*chance(n+4+t*7.3)),b=(y+q)/2-h*.5+h*1.5*chance(n+6+t*5.1),m=chance(n+5)<.5?-1:1;
     if(hid(a,b,2*s)||!clear_([[a-m*s*1.9,b+s*.5],[a-m*s*1.4,b-s*.5],[a-m*s*.4,b-s],[a+m*s*.5,b-s*.8],[a+m*s*.9,b],[a+m*s*.3,b+s*.7],[a-m*s*.5,b+s*.5]],5*u))continue;
     const c=new Path2D();c.moveTo(a-m*s*1.9,b+s*.5);c.bezierCurveTo(a-m*s*1.7,b-s*1.1,a+m*s*.9,b-s*1.3,a+m*s*.9,b);c.bezierCurveTo(a+m*s*.9,b+s*.9,a-m*s*.5,b+s*.8,a-m*s*.4,b);line(c,col,1.7*u);rims.push([[a-s,b,a+s,b],[a,b-s,a,b+s]]);return
   }
 }
 // Flat planes and bedded cracks for rock and mountains.
 function facets(y0,y1,lit,low,k=1,seed=1,much=.5){
   const A=new Path2D(),B=new Path2D(),z=u*k,cw=74*z,ch=52*z;
   for(let j=0;y0+j*ch<y1;j++)for(let i=-1;i*cw<W+cw;i++){
     const n=seed*27.1+i*8.3+j*15.7;if(chance(n)>much)continue;
     const p=chance(n+5)<.5?A:B;
     for(let t=0;t<5;t++){
       const e=n+t*47.9,a=(i+chance(e+1))*cw,b=y0+(j+chance(e+2))*ch,w=(17+27*chance(e+3))*z*(1-.1*t),h=(12+20*chance(e+4))*z*(1-.1*t);if(hid(a,b,-10*u))continue;
       const l=[[a-w,b+h*.2],[a-w*.3,b-h],[a+w*.7,b-h*.62],[a+w,b+h*.32],[a+w*.12,b+h*.8]];
       if(!clear_([[a,b],...l.flatMap(([c,d],q)=>[0,.25,.5,.75].map(o=>[c+(l[(q+1)%5][0]-c)*o,d+(l[(q+1)%5][1]-d)*o]))],5*z))continue;
       l.forEach((q,c)=>c?p.lineTo(...q):p.moveTo(...q));p.closePath();rims.push(ring_(l));break
     }
   }
   fill(B,low);fill(A,lit)
 }
 function cracks(y0,y1,col,k=1,seed=1,much=.4,tilt=0){
   const p=new Path2D(),z=u*k,cw=62*z,ch=34*z;
   for(let j=0;y0+j*ch<y1;j++)for(let i=-1;i*cw<W+cw;i++){
     const n=seed*31.9+i*7.1+j*12.7;if(chance(n)>much)continue;
     for(let t=0;t<5;t++){
       const e=n+t*39.1,a=(i+chance(e+1))*cw,b=y0+(j+chance(e+2))*ch,w=(10+20*chance(e+3))*z*(1-.12*t);if(hid(a,b,0))continue;
       const l=[[a-w,b+tilt*w],[a-w*.2,b-2.4*z],[a+w*.35,b+1.4*z],[a+w,b-tilt*w-1.5*z]],k_=chance(n+4)<.4?[[a+w*.35,b+1.4*z],[a+w*.5,b+9*z]]:null;
       if(!clear_([...l.slice(1).flatMap(([c,d],q)=>[.25,.5,.75,1].map(o=>[l[q][0]+(c-l[q][0])*o,l[q][1]+(d-l[q][1])*o])),l[0],...(k_?[k_[1]]:[])],5.5*z))continue;
       l.forEach((q,c)=>c?p.lineTo(...q):p.moveTo(...q));rims.push(chain(l));if(k_){p.moveTo(...k_[0]);p.lineTo(...k_[1]);rims.push(chain(k_))}break
     }
   }
   line(p,col,1.05*z)
 }
 function specks(y0,y1,low,lit,k=1,seed=1,much=.5){
   const A=new Path2D(),B=new Path2D(),z=u*k,c1=17*z;
   for(let j=0;y0+j*c1<y1;j++)for(let i=-1;i*c1<W+c1;i++){
     const n=seed*17.9+i*5.3+j*9.7;if(chance(n)>much)continue;const a=(i+chance(n+1))*c1,b=y0+(j+chance(n+2))*c1,r=(.55+.75*chance(n+3))*z;if(hid(a,b,0)||!clear_([[a,b]],r+1.6*u))continue;
     const p=chance(n+4)<.4?B:A;p.moveTo(a+r*1.3,b);p.ellipse(a,b,r*1.3,r*.8,0,0,2*PI)
   }
   fill(A,low);fill(B,lit)
 }
 // Sand is broad and smooth. Fine grains gather under an edge and thin out
 // with distance, so a dune turns from light to shade without a single line.
 function grains(l,depth,col,k=1,seed=1,much=1,from=0,to=W,up=false){
   const p=new Path2D(),z=u*k,step=5.2*z;
   for(let x=from,i=0;x<to;x+=step,i++)for(let j=0;j<2+Math.round(depth/(16*z));j++){
     const n=seed*13.7+i*3.9+j*7.3,t=chance(n);if(chance(n+4)>much)continue;
     const a=x+step*chance(n+1),b=on(l,clamp(a,0,W))+(up?-1:1)*(2.4*z+depth*t*t*(.55+.45*sin(a/(61*z)+seed))),r=(.5+.55*chance(n+2))*z*(1-.35*t);if(hid(a,b,0)||!clear_([[a,b]],r+1.1*u))continue;
     p.moveTo(a+r*1.25,b);p.ellipse(a,b,r*1.25,r*.85,0,0,2*PI)
   }
   fill(p,col)
 }
 // One dune: a lit back, and a face in shade behind a winding ridge.
 function dune_(back,face,lit,low,seed=1){
   plane(back,lit);
   within(back,()=>grains(crest(back),30*u,blend(lit,low,.5),1,seed,.7));
   plane(face,low);
   within(face,()=>grains(crest(face),42*u,sink(low,.16),1,seed+3,.85))
 }
 // All minor landmarks use isotropic screen units. The animation list is
 // rebuilt with the background only when the board or its controls move.
 function twinkle(x,y,r,col){
   at(x,y,r);
   P('M0-1Q.14-.13 .78 0Q.14 .1 0 1Q-.13 .12-.78 0Q-.16-.16 0-1Z',col);end()
 }
 function leafSprig(x,y,k,base,shade){
   at(x,y,k);
   P('M-3 0Q-18-1-20-15Q-5-13 0-4Q4-18 20-17Q17-3 2 0Z',base);
   P('M-2-1L-15-12L-3-5ZM2-1L15-13L9-4Z',shade);end()
 }
 function haloAt(x,y,r,col){
   const mist=g.createRadialGradient(x,y,.02*r,x,y,r);
   mist.addColorStop(0,col);mist.addColorStop(1,col.slice(0,7)+'00');
   dot(x,y,r,mist)
 }
 function lightCloud(x,y,k,color){
   at(x,y,k);
   P('M-63 0Q-55-6-41-6Q-36-16-22-15C-13-33 8-31 14-17Q34-19 39-7Q55-7 64-2Q4 3-63 0Z',color);
   P('M-24-5Q-22-13-13-12Q-6-24 5-20M12-9Q20-14 27-9M-47-3Q-40-5-34-3','#ffffff00',1.6,dark?'#e6e2ff52':'#ffffffc0');
   P('M-50-1.4Q-20-5 8-2.6T58-2Q4 3-50-1.4Z',dark?'#8f86b84a':'#d9c6bd66');
   end()
 }
 function sky(day,night,x){
   const [blue,haze,glow]=palette(dusk?'907db3 f2afa1 ffd092':day,night);
   const sky=g.createLinearGradient(0,0,0,land*.47);
   sky.addColorStop(0,blue);sky.addColorStop(.66,haze);sky.addColorStop(1,glow);
   box(0,0,W,H,sky);
   // Place a celestial body only in an unbroken patch of sky. In particular
   // leave a clear margin around the gold crown, even during a theme change.
   const upper=frame[1]?.bottom||top;
   const bottom=min(roof-8*u,.32*land);
   let r=wide?min(25*u,H*.053):min(24*u,(bottom-upper-8*u)*.29,W*.064);
   let sx=W*x,sy=wide?.17*H:upper+max(0,bottom-upper)*.49;
   if(wide)sx=flank(W*(x<.5?.165:.835),sy,r+16*u);
   else{
     let best=null;
     for(const far of [.17*W,W])for(let q=r;q>=14*min(u,1)&&!best;q-=u)for(const b of [0,-8,8,-16,16,-24,24,-34,34,-46,46]){
       const y=sy+b*u;if(y<upper+q||y>roof-q-3*u)continue;
       const a=room(sx,y,q+5*u,q+3*u,q+3*u,far);if(a!=null){best=[a,y,q];break}
     }
     if(best){[sx,sy,r]=best;take(sx,sy,r+3*u,r+3*u,r+3*u)}else r=0
   }
   sun=null;
   if(wide?r>=14*u&&free(sx,sy,r+8*u):r>0){
     sun={x:sx,y:sy,r};
     const glow=g.createRadialGradient(sx,sy,r*.35,sx,sy,r*3.2);
     glow.addColorStop(0,dark?'#ffddad30':'#fff2b467');glow.addColorStop(1,'#fff2c200');
     dot(sx,sy,r*3.2,glow);
     at(sx,sy,r);const color=dark?'#ffe6b9':'#fff7c9';
     if(dark){
       P('M.2-.96A.99.99 0 1 0 .96.25A.86.86 0 0 1 .2-.96Z',color)
     }else{
       dot(0,0,1,color);
       P('M-.94 .34Q-.24 .48 .92 .39A1 1 0 0 1-.94 .34Z','#ffe49e')
     }
     end()
   }
   if(dark){
     // A few faint stars, all well above the play surface.
     for(const [px,py,size] of [[.124,.103,1.5],[.29,.048,1.15],[.375,.196,1.65],[.695,.097,1.5],[.917,.218,1.25],[.824,.041,1.35],[.57,.064,.85]]){
       const X=px*W,Y=py*land;
       if((wide||Y<roof-16*u)&&free(X,Y,11*u)&&(!sun||Math.hypot(sx-X,sy-Y)>r*1.65))dot(X,Y,size*u,'#fff0c687')
     }
   }
 }
 // Reserve the whole path of the cloud once, including both ends of its
 // drift. A short strip of open sky can still hold a wisp without a sun.
 function breeze(){
   const upper=wide?0:frame[1]?.bottom||top;
   const floor=wide?.22*H:min(roof-4*u,.236*land);
   const k=min(.56*u,(floor-upper)/43);
   if(k<.14*u)return;
   const a=min(16*u,36*k),dir=sun?Math.sign(W*.5-sun.x):(flip?-1:1);
   const x=sun?sun.x+dir*(sun.r+74*k+a):W*(c===2?.5:flip?.36:.64);
   const y=sun?min(floor,sun.y+sun.r*.72):upper+(floor-upper)*.86;
   if(!wide&&frame.some((f,i)=>i&&x+72*k+a>f.left&&x-72*k-a<f.right&&y+14*k>f.top&&y-30*k<f.bottom&&!(sun&&Math.abs((f.left+f.right)/2-sun.x)<1)))return;
   const color=dark?'#bcb0cf78':'#fff8e2ab';
   accents.push(t=>lightCloud(x+dir*a*sin(.19*t-.55),y,k,color))
 }
 function ripple(x,y,k,col,t){
   at(x,y,k*(1+.07*sin(t*.72)),k);
   P('M-25 0L-6-1L1-2L22 0L4 1L-3 2Z M24 3l9-1 8 1-8 1Z',col);
   end()
 }

 function meadow(){
   const [far,mid,tree,hill,field,light,near,shade,cap,stem,path]=palette([
     'b0d9bf 8bcbb0 68aa95 72b28c 9ccb78 b9d885 70b078 51967c ee6b70 ffe9bc e8d390',
     'ddcb9a b9c68b 93ad79 8db474 b7c973 d7d67c 8abb71 669a68 f47b5e ffe5ac eed28d',
     'acd7ce 84c5b6 60a399 65a889 90c786 b0d983 68b083 458e7a e96376 ffe5b8 ddd296'
   ][v],[
     '666b96 4b5e84 344c6d 385b74 437574 51867d 305d67 25435d c65a75 e7b9ad 7a8c89',
     '7b6890 5a537d 444264 425576 526e75 6a867b 405c6b 344761 c76863 e6b69a 8a867d',
     '5d7194 475f84 334a6b 385c72 3e7979 53877e 2e5f6e 264860 b75578 dcb3b2 72898a'
   ][v]);
   sky(['77cfeb b6e9dc ffe8b4','8bcde8 ffcbac ffe8ab','83cced b5e4ed ffe8b6'][v],
       ['252f56 696a99 d08799','342e57 895d87 e18c88','233553 556895 ba8196'][v],flip?.32:.682);
   vista();
   P('M-5 256C174 201 283 233 457 303C651 388 852 258 1005 272V1520H-5Z',far);
   end();
   // A copse on the distant hill. It has the same tone as the hill itself.
   const fx=flip?.778*W:.222*W;
   const scale=min(u*.8,topGap/138);
   if(scale>.4*u&&free(fx,.239*land-8*scale,14*scale)){
     const dir=flip?-1:1;
     for(const [dx,dy,k] of [[-27,228,.64],[0,238,.92],[22,243,.56]]){
       at(fx+dx*scale*dir,dy*Y,k*scale);
       P('M-3 4L-2-11C-28-9-21-32-14-34C-13-53 14-56 16-35C28-23 19-11 3-11L4 4Z',far);end()
     }
   }
   {
     const F='M-5 256C174 201 283 233 457 303C651 388 852 258 1005 272V1520H-5Z',A='M-5 317C172 379 333 398 532 337C732 275 836 313 1005 373V1520H-5Z',B='M-5 478C319 514 585 475 1005 354V1520H-5Z',C1='M-5 369C336 394 421 650 1005 563V1520H-5Z',D1='M-5 754C357 712 646 554 1005 653V1520H-5Z',
       lane='M534 675C433 717 463 736 570 770C730 821 707 861 619 942C543 1012 623 1129 904 1270V1520H218C194 1110 333 995 496 917C640 848 672 831 542 780C447 743 402 710 534 675Z',
       N1='M-5 858C216 862 326 949 532 1027L760 1110V1520H-5Z',N2='M1005 837C828 854 768 987 459 1066Q220 1126-5 1138V1520H1005Z';
     const VERGE='M-5 945Q157 931 315 1003Q470 1070 590 1230L700 1520H-5ZM1005 928Q819 899 723 1035Q650 1140 500 1236L440 1520H1005Z';
     // Distant woods and hedges, each a shade of its own hill.
     within(F,()=>{sward(.24*land,.42*land,blend(far,mid,.34),1.25,3,.55)},flip,0,[A]);
     grove(crest(F),17*u,.42*u,blend(far,mid,.62),blend(far,light,.3),{seed:5,gaps:.62});
     plane(A,mid);within(A,()=>sward(.3*land,.5*land,blend(mid,tree,.3),1.15,4,.5),flip,0,[B,C1]);
     grove(crest(A),16*u,.62*u,blend(mid,tree,.75),blend(mid,light,.24),{seed:2,gaps:.56});
     plane(B,tree);within(B,()=>{sward(.36*land,.6*land,blend(tree,hill,.55),1.2,6,.55);sward(.4*land,.6*land,blend(tree,mid,.28),1,9,.3)},flip,0,[C1,D1]);
     grove(crest(B),19*u,.84*u,blend(tree,shade,.62),blend(tree,near,.75),{seed:8,gaps:.5});
     plane(C1,hill);
     within(C1,()=>{
       // Mown rows follow the fall of the hill.
       const l=crest(C1);for(let j=1;j<6;j++){const p=new Path2D(),e=j*(21+3*j)*u;for(let x=-20;x<=W+20;x+=14){const y=on(l,clamp(x,0,W))+e+3*u*sin(x*.013/u+j);x<0?p.moveTo(x,y):p.lineTo(x,y)}line(p,blend(hill,j%2?light:near,j%2?.2:.24),(j%2?8:3.4)*u)}
     });
     grove(crest(C1),23*u,.94*u,blend(hill,shade,.62),blend(hill,light,.34),{seed:3,gaps:.6});
     plane(D1,field);
     vista();P('M-5 742C381 725 705 526 1005 653C636 565 505 820-5 823Z',light);P('M-5 798C170 794 348 857 429 922C211 835 108 929-5 919Z',light);end();
     within(D1,()=>{sward(.62*land,.96*land,blend(field,near,.27),1.25,2,.6);sward(.66*land,.97*land,blend(field,light,.75),1.1,7,.42);blades(.64*land,H,blend(field,near,.62),blend(light,'#ffffff',.22),.82,3,.4);blooms(.68*land,H,[stem,blend(cap,stem,.42)],.72,2,.15)},flip,0,[lane,N1,N2,'M-5 742C381 725 705 526 1005 653C636 565 505 820-5 823Z','M-5 798C170 794 348 857 429 922C211 835 108 929-5 919Z']);
     // A trodden lane, paler down the middle, with stones along its verges.
     plane(lane,blend(path,hill,.3));
     within(lane,()=>{
       vistaLane()
     });
     function vistaLane(){
       g.save();g.scale(X,Y);if(flip){g.translate(1000,0);g.scale(-1,1)}
       P('M528 688C452 718 482 731 584 772C722 829 690 868 604 944C520 1016 600 1140 862 1290L868 1520H262C236 1110 372 1000 522 922C652 852 660 826 540 776C470 744 440 716 528 688Z',path);
       P('M560 780C700 826 668 862 572 934C470 1010 500 1130 640 1330L560 1520H470C420 1120 460 1010 552 930C640 860 660 826 560 780Z',lift(path,.3));
       g.restore();
       specks(.66*land,H,blend(path,shade,.34),lift(path,.62),1.25,4,.4);cracks(.82*land,H,blend(path,shade,.22),.8,3,.34)
     }
     plane(N1,near,1.1,soft);plane(N2,near,1.1,soft);
     for(const [q,s] of [[N1,1],[N2,2]])within(q,()=>{sward(.83*land,H,blend(near,shade,.34),1.15,s+4,.62);sward(.85*land,H,blend(near,field,.4),1,s+8,.4);blades(.84*land,H,blend(near,shade,.72),blend(near,light,.6),.95,s,.5);blooms(.87*land,H,[stem,blend(cap,stem,.25)],.85,s+3,.18)},flip,0,[N1,N2,VERGE])
   }
   function mushroom(x,y,k,r,color){
     at(x,y,k);oval(1,0,16,3.7,nearInk+'48');g.rotate(r);
     P('M-6-24Q-12-3-7-1Q0 1 7-1Q11-5 5-25Z',stem,1.45,ink);P('M2-15Q8-13 7-2Q3-1 0-1.4Q4-7 2-15Z',nearInk+'24');P('M-5.6-9Q-6.4-5-5.4-2.6M-1-12Q-1.6-7-1-3M3.4-11Q4.6-7 4.2-3','#0000',.7,nearInk+'52');
     P('M-7-17L7-17L8-8Q3-13-9-11Z',nearInk+'47');
     const hood='M-23-19C-23-48 15-52 23-21Q25-15 18-15Q-4-14-19-15Q-24-15-23-19Z';
     P(hood,color);
     P('M-22-18Q14-20 17-33Q29-16 17-16Q-18-13-22-18Z',nearInk+'42');edge(hood,1.55,ink);
     P('M-17-26Q-14-41 0-42Q-9-38-13-26Q-15-23-17-26Z',lift(color,.42));
     oval(-8.4,-30,5.4,4.6,stem);oval(7,-28,4.2,4.7,stem);dot(-15,-21.6,2,stem);dot(1,-38.6,1.8,stem);oval(15.4,-21,2.2,2.6,stem);
     P('M-13.4-28.6Q-10-24.6-4-27.2Q-7-24.4-10.6-25.6ZM3.4-26Q6-22.4 10.8-25.4Q8.4-22.6 5.6-23.4Z',nearInk+'2e');P('M-18-16.6L-9-15.6M-4-15.4H5M9-15.6L16-16.4','#0000',.8,nearInk+'66');end()
   }
   vista();
   P('M-5 945Q157 931 315 1003Q470 1070 590 1230L700 1520H-5ZM1005 928Q819 899 723 1035Q650 1140 500 1236L440 1520H1005Z',shade,1.3,soft);
   P('M-5 945Q152 930 285 991Q136 963-5 1015ZM1005 928Q838 914 765 1000Q887 944 1005 985Z',near);
   end();
   // Keep both caps together on the same grassy verge, out of the button row.
   const k=min((footGap-10*u)/53,(wide?1.43:1.08)*u),side=flip?-1:1;
   if(k>.48*u){
     const base=wide?land*.955:land-max(9*u,min(footGap*.16,23*u));
     const center=flank(flip?.866*W:.134*W,base-14*k,39*k);
     mushroom(center+side*k*32,base+4*k,k*.59,.14*side,dark?'#d98368':'#efa04e');
     mushroom(center,base,k,-.135*side,cap);
     grass(center-20*k*side,base+3*k,k*.56,light,near)
   }
   if(footGap>36*u){
     const z=u*(wide?1.3:.82),x=flank((flip?.12:.88)*W,.94*land,36*z),y=on(crest('M1005 928Q819 899 723 1035'),x)-8*z;
     grass(x,y,z,shade,near);at(x+24*z*side,y-5*z,z);
     for(const [dx,dy,sz] of [[0,0,1],[10,4,.74]]){
       at(dx,dy,sz);P('M0-2Q3-9 4-3Q11-3 5 1Q9 7 2 4Q0 10-2 4Q-9 5-5 0Q-8-5 0-2Z',stem);
       dot(1,1,2,cap);end()
     }
     end()
   }
   // A sprig of meadow flowers and one small visitor. Its whole flight
   // fits between the tops of the daisies and the foot of the grid.
   const by=land-min(.083*land,footGap*.60),bx=flank(W*(flip?.22:.78),by,41*u);
   const size=wide?u:min(.94*u,(footGap-16*u)/74);
   if(size>.44*u&&free(bx,by,size*37)){
     const nectar=dark?'#f4c86d':'#ffae4f';
     accents.push(t=>{
       const p=t*.62,yy=by+size*(5*cos(2*p)-2*sin(3*p));
       at(bx+side*size*(22*sin(p)+4*cos(2*p)),yy,size);
       g.rotate(.35*cos(p)+.15);
       const open=.72+.26*sin(11*t);
       for(const d of [-1,1]){
         at(0,0,d*open,1);
         P('M0 1C0-9 11-16 12-10Q14-4 7 0Q12 6 5 7Q1 7 0 1Z',nectar,1,ink);
         oval(8,-6,2.4,2.8,'#fff2ad');end()
       }
       oval(0,0,1.7,5,ink);end()
     })
   }
   // A second, lower edge to the hill behind the buttons.
   if(!wide&&H-land>33*u)for(const d of [-1,1]){
     const endX=d<0?W:0;
     at(endX,H, d*min(W/395,u*1.63),min((H-land)/110,1.6*u));
     P('M-3-54Q91-49 129-12L168 6H-3Z',shade);
     own(24,-17);leafSprig(0,0,.84,light,hill);end();own(52,-10);leafSprig(0,0,.57,near,hill);end();
     if(d===side){
       for(const [a,b,k] of [[68,-24,.95],[81,-14,.67]]){
         own(a,b,k);
         P('M-3-3Q-1-10 3-4Q10-6 6 1Q7 9 1 6Q-6 9-6 4Q-12-1-3-3Z',stem);
         dot(0,0,3.1,cap);end()
       }
     }
     end()
   }
 }

 function leaves(spots,k,col,turn){
   // (each leaf keeps its shape, however wide the treetop is drawn)
   const m=g.getTransform(),z=k*Math.sqrt(Math.abs(m.a*m.d)),f=Math.sign(m.a)||1,p=new Path2D();
   for(const [i,[a,b]] of spots.entries())stamp_(p,'M-8 1Q-5-6 2-5Q7-4 9 1Q3 5-2 4Q-6 4-8 1Z',f*(m.a*a+m.e),m.d*b+m.f,z,z,turn(-.5+1.1*chance(i*3.3+a)));
   g.save();g.setTransform(f,0,0,1,0,0);fill(p,col);g.restore()
 }
 // Leafy clumps over a dark bank.
 function leafBank(d,y0,y1,lit,low,k,seed){
   within(d,()=>{
     const A=new Path2D(),B=new Path2D(),z=u*k;
     for(let y=y0,j=0;y<y1;j++,y+=25*z)for(let x=-20*z,i=0;x<W+20*z;i++){
       const n=seed*13+i*6.1+j*9.7;x+=(26+46*chance(n))*z;const b=y+20*z*chance(n+1);if(hid(x,b,-6*u)||chance(n+2)<.42)continue;
       // A clump: three to five round lobes over a soft hollow foot.
       const m=3+Math.floor(3*chance(n+3)),r=(4.4+3.4*chance(n+4))*z,p=chance(n+5)<.55?A:B;let s=x-m*r,q=b;p.moveTo(s,q);
       for(let e=0;e<m;e++){const w=r*(1.6+.8*chance(n+e)),h=r*(1.1+.5*chance(n+e*2)),v=b-r*1.5*sin(PI*(e+1)/m);p.bezierCurveTo(s+w*.05,q-h,s+w*.95,v-h,s+w,v);s+=w;q=v}
       p.bezierCurveTo(s-r*.6,b+r*.6,x-m*r*.4,b-r*.9,x-m*r,b)
     }
     fill(B,low);fill(A,lit)})
 }

 function woods(){
   const [far,mid,trees,shade,leaf,light,wood,bay,deep,water]=palette([
     '99cab1 72b598 50947f 31786e 58a976 8ec975 5e7466 80c7bc 499fa3 a5d8ba',
     'eab981 cf9373 b77464 895562 cd704e ec9d50 79545c 97bdaf 538f93 b7d2a0',
     '8dc6c3 62ada6 3f9188 296c6b 468f77 75b788 4e6b68 8bccca 4c989e b7dfcb'
   ][v],[
     '486888 3c5b7c 304e6a 20344f 2b5564 3d6b72 34374f 466c80 31506e 7caba9',
     '815879 694c70 513d60 382b4d 723957 9d565c 3b2d49 555878 303d60 9185a2',
     '3b6180 355679 2a4968 1c304b 234562 336772 2a344b 406386 2c4364 669bab'
   ][v]);
   sky(['81c9db c7eacb ffdfa7','9bc9e2 ffc598 fcdc9c','81c3de bfe5d4 f9efc3'][v],
       ['1d2e52 456489 758696','2e2a54 66537e ba697b','1b2b51 365880 73929a'][v],v===2?.44:.57);
   {
     const F='M-6 283C320 111 533 409 1006 215V1520H-6Z',A='M-6 360C445 425 593 155 1006 313V1520H-6Z';
     plane(F,far);grove(crest(F),11*u,.5*u,blend(far,mid,.42),blend(far,light,.2),{kind:'fir',seed:4,gaps:.3,sink_:4});
     plane(A,mid);grove(crest(A),12*u,.86*u,blend(mid,trees,.42),blend(mid,far,.4),{kind:'fir',seed:7,gaps:.26,sink_:6});
     within(A,()=>{
       // Rows of treetops sink back into the haze toward the lake.
       const l=crest(A);for(let j=1;j<4;j++)grove(l.map(([a,b])=>[a,b+j*(20+4*j)*u]),(13+3*j)*u,(.86+.17*j)*u,blend(mid,trees,.3+.16*j),blend(mid,far,.26-.05*j),{kind:'fir',seed:9+j,gaps:.34,sink_:6,quiet:true})
     })
   }
   // The distant trees meet the undergrowth. Avoid a row of separate dark
   // outlines in the cut-outs of the taller puzzles.
   for(const side of [-1,1]){
     const line=side<0?0:W;
     at(line,land*.626,-side*u,u);
     const step=W/u;
     for(const [xx,yy,k] of [[.08,0,2.5],[.185,4,1.87],[.248,1,2.25],[.356,10,1.35],[.43,0,1.15],[.487,0,.8]]){
       pine(xx*step,yy,k*(1+side*.06),trees,blend(trees,mid,.26))
     }
     end()
   }
   vista();
   P('M-5 418C127 345 264 536 421 541C634 546 729 448 1005 490V763H-5Z',trees);
   P('M-5 539Q93 473 216 556Q353 536 498 626Q650 570 829 562Q928 494 1005 516V713H-5Z',shade);
   box(-6,637,1012,901,fade(bay,deep,637,1070));
   P('M-5 637H1005V674Q790 654 513 684Q329 663-5 683Z',trees+'76');
   P('M-5 601C95 584 331 647 494 631C316 659 200 729-5 725ZM1005 542C834 555 737 640 562 660Q782 671 1005 746Z',trees);
   P('M-5 492Q183 510 304 651Q288 680 165 685Q216 688 245 702Q91 701-5 755ZM1005 530Q844 522 711 645Q712 659 802 665Q766 676 701 677Q845 680 1005 746Z',shade);
   end();
   within('M-5 700H1005V1520H-5Z',()=>swell(.7*land,H,blend(bay,water,.5)+'a6',blend(deep,trees,.4)+'8c',wide?1.7:1.1,3,.5,.62*land));
   leafBank('M-5 492Q183 510 304 651Q288 680 165 685Q216 688 245 702Q91 701-5 755ZM1005 530Q844 522 711 645Q712 659 802 665Q766 676 701 677Q845 680 1005 746Z',.49*land,.76*land,blend(shade,leaf,.36),blend(shade,trees,.55),wide?1.9:1.2,4);
   // Two broad overhanging branches frame the open sky.
   const breadth=min(W*.28,land*(wide?.324:.228)),depth=min(land*.26,breadth*1.65);
   for(const right of [0,1]){
     const x=right?W:0,f=right?-1:1,tall=(right===+flip?1:.83);
     // Outside the phone, trunks and shaded banks complete the wider composition.
     const edge=wide?min(.112*W,u*126):min(.07*W,u*38);
     at(x,0,f*edge/100,Y);
     P('M-6 44L38 90Q22 153 34 232Q43 192 87 137Q82 166 66 195Q40 238 43 274C27 423 27 662 70 790C82 832 101 868 131 950L-6 962Z',wood);
     P('M-6 48L22 106C-9 308 16 697 50 820Q63 872 72 950L-6 962Z',shade);
     // Bark runs with the trunk and swings around a hollow.
     g.save();g.clip(pathOf('M-6 44L38 90Q22 153 34 232Q43 192 87 137Q82 166 66 195Q40 238 43 274C27 423 27 662 70 790C82 832 101 868 131 950L-6 962Z'));
     P('M34 130Q24 250 30 330M40 190Q34 300 38 420M27 360Q24 500 36 640M44 470Q44 600 58 740M31 660Q38 760 56 850Q70 905 78 950M50 700Q58 790 78 856Q96 900 104 950M24 180Q16 260 18 330','#0000',1.1,blend(wood,shade,.62));
     P('M37 150Q30 230 34 300M36 430Q36 540 48 660M58 180Q48 210 46 250','#0000',.9,lift(wood,.22));g.restore();end();
     at(x,0,f*breadth/110,depth*tall/164);
     P('M-10-15H72Q98 16 66 34C103 52 96 89 64 93Q74 123 39 126Q34 165-10 163Z',shade);
     P('M-10-9H81C116 9 104 38 81 41C90 70 64 80 44 77Q45 102 19 101Q9 128-10 119Z',leaf,1.35,soft);
     P('M-10-8H100Q111 6 84 17Q73 42 36 39Q34 62 3 59L-10 76Z',light);
     leaves([[8,68],[24,72],[40,64],[56,58],[72,44],[86,26],[14,94],[30,90],[52,80],[70,70],[88,48],[98,14]],1,sink(leaf,.16),r=>r);
     leaves([[6,6],[22,14],[40,8],[58,16],[74,4],[90,4],[10,30],[28,34],[46,28],[62,30],[8,50],[22,52]],1,blend(light,leaf,.46),r=>r+.4);
     leaves([[14,18],[50,2],[66,20],[34,22]],.9,lift(light,.34),r=>r-.5);
     end();
     at(x,land*(right?.987:.927),f*min(W/405,u*1.38),u);
     P('M-10-167Q21-173 32-133C62-132 79-94 59-72Q99-61 86-28Q133-26 136 13C176 28 131 61 148 97L-10 99Z',shade);
     P('M-10-97Q20-104 28-65Q53-73 69-45Q89-40 81-17Q113-12 111 17L-10 96Z',leaf,1.15,soft);
     P('M-10-98Q19-103 27-65Q52-76 67-44Q84-44 82-22Q55-34 42-21Q19-38-10-22Z',light);
     leaves([[6,-84],[18,-66],[34,-52],[52,-52],[66,-36],[8,-50],[24,-40]],.95,blend(light,leaf,.5),r=>r+.3);leaves([[14,-76],[44,-44]],.9,lift(light,.34),r=>r);
     leaves([[4,-10],[22,-8],[40,-6],[58,-8],[76,-2],[12,8],[30,12],[50,8],[70,12],[90,6],[8,28],[24,30],[42,26],[58,28]],1,sink(leaf,.2),r=>r);
     leaves([[92,30],[108,18],[112,48],[96,60],[128,70],[78,46],[62,60],[40,50],[20,56]],1.05,blend(shade,leaf,.34),r=>r+.8);
     end()
   }
   vista();
   P('M-6 906Q138 893 248 992L356 1034Q528 1128 796 980Q918 927 1006 906V1520H-6Z',shade);
   P('M-6 948Q64 939 217 990C443 1080 434 1204 763 1040Q930 972 1006 960V1520H-6Z',leaf);
   end();
   within('M-6 948Q64 939 217 990C443 1080 434 1204 763 1040Q930 972 1006 960V1520H-6Z',()=>{sward(.94*land,H,blend(leaf,shade,.34),1.05,5,.6);blades(.94*land,H,blend(leaf,shade,.62),blend(leaf,light,.7),1,3,.5)});
   // The pads sit in the same pool as the moving reflections.
   const k=wide?1.35*u:min(1.14*u,footGap/57);
   if(k>.53*u){
     const x=(wide?(flip?.762:.238):(flip?.635:.417))*W;
     const y=wide?.921*land:land-min(.086*land,.54*footGap);
     accents.push(t=>{
       at(x+2*k*sin(.52*t),y+1.2*k*cos(.78*t),k);
       oval(2,4,23,4,shade+'59');
       P('M-19 0C-18-10 17-9 18-1L5 0L16 2C13 8-18 7-19 0Z',leaf,1.15,soft);
       P('M0 0Q-10-1-12-10Q-5-9-3-7L0-15L4-7L11-10Q10-2 0 0Z',dark?'#b47891':'#e88a8b',1.15,soft);
       P('M0 0Q-6-2-6-7L-2-6L0-9L3-5L6-7Q6-1 0 0Z',dark?'#e7ada4':'#ffdda2');
       oval(flip?-19:19,9,8,2.8,leaf);end()
     })
   }
   if(wide){
     grass(.092*W,.947*land,u*1.55,light,leaf);
     grass(.884*W,.941*land,u*1.26,leaf,shade)
   }
   // Broad oak leaves and berry highlights are part of the cut canopy.
   // The little seed lights move in the clear sky or above a shaded bank.
   for(const dir of [-1,1]){
     const a=dir<0?W:0,b=dir>0?0:1;
     const k=breadth/112;
     at(a,0,dir*k,depth*(b===+flip?1:.83)/164);
     P('M-3 22Q17 34 42 17Q54 27 79 16Q62 45 37 38Q24 59-3 58Z',leaf+'93');
     P('M48 42Q58 33 71 37L55 43Q68 45 73 53Q59 53 48 42ZM8 80Q15 61 35 61Q29 75 8 80Z',light);
     own(17,43);dot(0,0,4.6,dark?'#c87e79':'#da7457');end();own(26,40);dot(0,0,3.5,dark?'#ba7c6f':'#f7a962');end();
     end()
   }
   const y0=wide?H*.23:roof-topGap*.48;
   const x0=flank(W*(wide?(flip?.84:.16):(flip?.25:.75)),y0,37*u);
   const z=min(u*1.18,(topGap-8*u)/52);
   if(z>.39*u&&free(x0,y0,21*z)&&(!sun||Math.hypot(x0-sun.x,y0-sun.y)>sun.r+31*z)){
     accents.push(t=>{
       for(const [dx,dy,r] of [[-20,-6,1.7],[0,4,2.4],[16,-10,1.7]]){
         const x=x0+(dx+3.6*cos(.82*t+.4*dx))*z,y=y0+(dy+4.2*sin(.78*t+dy))*z;
         const k=z*r*(.83+.18*sin(1.35*t+dx));
         haloAt(x,y,k*5,dark?'#facc648a':'#fff27f93');
         dot(x,y,k,dark?'#ffe699':'#fff5b4')
       }
     })
   }
   for(const sign of [-1,1]){
     const x=sign<0?W:0,y=land-(wide?.062*land:8*u);
     const scale=min(wide?u*1.54:1.25*u,(footGap-9*u)/46);
     if(scale<.54*u)continue;
     at(x,y,sign*scale,scale);
     for(const [a,b,r] of [[27,-9,-.15],[36,-14,.19],[48,-6,.1]]){
       at(a,b);g.rotate(r);
       P('M-1 8L-1-19H1L1 6Z',light);
       P('M-3-27Q-2-31 2-29Q4-28 3-21L2-17Q0-15-2-17Z',dark?'#c28969':'#ad7053',.92,soft);
       end()
     }
     oval(35,3,32,6,shade);grass(21,3,.9,light,leaf);grass(44,2,1.03,leaf,trees);leafSprig(58,1,.48,light,leaf);
     end()
   }
   glint=water+'ad'
 }

 function cloudGarden(){
   const [far,high,mid,cushion,light,near,rosy,turf,rock,moss]=palette([
     'dbd5e4 f2e3ec b7badb eddfea fff0ea c4c3dd eae1f2 99c887 9680ad c9e69e',
     'f4c3bd ffdfc9 d190aa f0c7cf ffe1d8 dcabbf ffdddf f5aa87 976990 f8cf85',
     'b4dbe1 e2e8ef 8cb9cf d4ddec fff2e1 b0cce1 cbe3f3 7cbba4 7977a3 a6dcaf'
   ][v],[
     '675c87 9181a2 514b79 5a5786 8176a1 3e4572 59618a 54777a 423e69 77908a',
     '80587d 9c728a 594675 75537e 9f7197 4e416e 755685 965877 503e69 b77876',
     '576998 7383aa 445282 4a6389 697ca2 364569 4c6187 476a77 363659 63878a'
   ][v]);
   sky(['7bbde7 cfe6ef ffe8d3','88bfef f7cac9 ffdbab','73c1da bfe4e5 ffeaab'][v],
       ['282852 615b91 c7819a','342455 755583 e68b85','24355b 515d92 b77cab'][v],flip?.665:.335);
   // Cloud banks: a lit silhouette and a single soft plane underneath.
   const cloud='M-8 300Q77 218 196 274C264 217 414 219 439 306Q499 284 581 332C648 265 749 285 777 319C807 238 943 217 1008 274V1550H-8Z';
   // Far peaks stand in the dip of the first bank.
   {const p=new Path2D(),q=new Path2D(),mid_=flip?.56:.44;for(const [a,b,k] of [[0,.286,1],[-.105,.3,.66],[.1,.3,.76],[.19,.306,.5]]){const z=min(u*1.3,topGap/80)*k,X1=(mid_+(flip?-a:a)*(wide?.7:1.15))*W;stamp_(p,'M-62 60V44L-40 6L-32 10L-12-26L-4-20L6-34L20-12L27-16L46 12L52 8L70 44V60Z',X1,b*land,z,z);stamp_(q,'M-20-12L-12-26L-4-20L6-34L20-12L13-7L8-15L2-4L-4-13L-11-1L-14-9Z',X1,b*land,z,z)}fill(p,blend(far,dark?'#7d82bd':'#8fa9d3',.62));fill(q,lift(high,.4))}
   vista();P(cloud,high);
   g.translate(0,18);P(cloud,far);end();
   within(cloud,()=>{const l=crest(cloud);bank(l,46*u,96*u,blend(far,mid,.2),blend(far,high,.55),3,.4);bank(l,104*u,120*u,blend(far,mid,.42),blend(far,high,.25),6,.3)},flip,18,[['M-6 446C19 393 145 369 217 438C316 397 405 474 414 522Q456 496 531 526Q578 443 685 483C746 424 866 447 881 495Q945 442 1006 463V1520H-6Z',!flip]]);
   vista(!flip);
   const middle='M-6 446C19 393 145 369 217 438C316 397 405 474 414 522Q456 496 531 526Q578 443 685 483C746 424 866 447 881 495Q945 442 1006 463V1520H-6Z';
   P(middle,blend(mid,high,.34));g.translate(0,9);P(middle,mid);
   end();
   within(middle,()=>{const l=crest(middle,!flip);bank(l,52*u,112*u,blend(mid,cushion,.1),blend(mid,high,.3),5,.35);bank(l,124*u,136*u,blend(mid,cushion,.2),blend(mid,high,.36),9,.3)},!flip,9,[['M-5 690C103 661 185 700 234 770C287 754 372 790 388 838C519 741 657 843 661 883Q702 844 758 849Q818 768 902 801Q940 736 1005 742V1520H-5Z',flip]]);
   // Fit a whole island into the strip between the caption and a tall grid.
   // Its small trailing roots and the branches move with the island.
   const left=flip;let x=flank(W*(wide?(left?.18:.82):(left?.177:.823)),H*.207,58*u),
     size=wide?u*1.13:min(u,(topGap-9*u)/90);
   if(!wide){let q=null;for(;size>.5*u&&q==null;size-=.03*u)q=room(x,roof-size*44-3*u,42*size,40*size,35*size);if(q==null)size=0;else{x=q;size+=.03*u;take(q,roof-size*44-3*u,42*size,40*size,35*size)}}
   const y=wide?H*.207:roof-size*44-3*u;
   if(size>.286*u&&(!wide||free(x,y,44*size))){
     accents.push(t=>{
       at(x+size*.95*sin(.31*t),y+2*size*sin(.58*t),size);
       P('M-39 1L-32 17L-10 32L7 29L22 25L38 2Z',rock,1.25,soft);
       P('M-31 1L-21 22L-9 31L-14 3M7 28L12 28L28 16L37-2Z',nearInk+'40');
       P('M-3 13L9 12L7 18L-1 19Z',light+'73');
       P('M-27 9L-20 17L-13 14L-15 5ZM12 14L21 12L17 20L11 22Z',light+'3c');P('M-24 12L-19 21M-8 12L-6 24M4 16L6 26M18 13L15 22M-33 8L-28 13M29 8L25 14','#0000',.85,nearInk+'5c');
       P('M-40 1C-31-12 20-16 39 0L33 8L11 12L-4 10L-20 12L-36 8Z',turf,1.35,soft);
       P('M-34 0Q-4-17 32-2Q29 2 11 0Q-13 6-34 0Z',moss);
       const fir=dark?'#385266':'#4f8d83';
       pine(10,-1,.39,fir,turf);pine(-9,-1,size>.48*u?.63:.5,fir,turf);
       P('M-28 3Q-14 6-2 4Q-12 9-28 3Z',moss);
       P('M-36 7L-34 12L-31 8.4L-28 14L-25 9.4L-21 13L-18 10.6M2 11L5 16L8 11L12 15L15 10.6L20 13.4L23 9.6L27 12L31 8','#0000',1.5,turf);P('M-24-3L-23-6L-21.6-3M-4 0L-3-3L-1.6 0M22 1L23-2L24.4 1','#0000',.9,lift(moss,.3));
       if(size>.58*u){
         P('M14-1Q25-8 29 0L23 1L19-1Z',fir);
         leafSprig(19,4,.38,moss,turf);
         at(-18,12);g.rotate(.07*sin(t*1.15));
         P('M-1-3Q2 11-5 21Q-2 7-4-3Z',fir);
         P('M-2 11Q-14 4-14 13Q-9 18-2 11ZM-4 15Q3 8 5 17Q-1 20-4 15Z',turf);
         end()
       }
       end()
     })
   }
   vista();
   const close='M-5 690C103 661 185 700 234 770C287 754 372 790 388 838C519 741 657 843 661 883Q702 844 758 849Q818 768 902 801Q940 736 1005 742V1520H-5Z';
   P(close,light);g.translate(0,15);P(close,cushion);end();
   within(close,()=>{const l=crest(close);bank(l,40*u,88*u,blend(cushion,near,.2),blend(cushion,light,.8),8,.5);bank(l,92*u,104*u,blend(cushion,near,.42),blend(cushion,light,.5),12,.45);bank(l,146*u,96*u,blend(cushion,near,.62),blend(cushion,light,.24),15,.4)},flip,15,[['M-5 943C85 863 198 919 231 986Q322 975 364 1033C465 970 579 1022 599 1046C651 976 761 977 803 984Q873 889 1005 910V1550H-5Z',!flip]]);
   vista(!flip);
   const edgeCloud='M-5 943C85 863 198 919 231 986Q322 975 364 1033C465 970 579 1022 599 1046C651 976 761 977 803 984Q873 889 1005 910V1550H-5Z';
   P(edgeCloud,rosy,1.15,soft);g.translate(0,18);P(edgeCloud,near);end();
   within(edgeCloud,()=>{const l=crest(edgeCloud,!flip);bank(l,34*u,70*u,blend(near,mid,.24),blend(near,rosy,.55),11,.45);bank(l,72*u,84*u,blend(near,mid,.5),blend(near,rosy,.2),17,.3)},!flip,18);
   // Rounded, shaded clouds and a sleeping star tucked in the lower bank.
   const size2=min((wide?1.5:1.06)*u,(footGap-6*u)/50);
   const cy=Y*1000-8*size2,cx=flank(W*(flip?.788:.212),cy-13*size2,29*size2);
   if(size2>.35*u&&free(cx,cy-13*size2,21*size2)){
     const sugar=dark?'#e1daff':'#fffaf0';
     at(cx,cy,size2);
     P('M-85 8Q-76-14-55-11C-56-26-32-24-30-13C-20-24 2-22 6-7Q20-26 36-11Q57-12 61 7Q10 17-30 10Q-54 17-85 8Z',rosy,.9,soft);
     P('M-68-8Q-58-12-53-8C-51-20-38-24-32-11Q-46-15-48-5Z',light);
     at(0,-16);g.rotate(flip?.16:-.16);
     const star='M-4-10L-2-16Q0-20 3-15L7-9L15-8Q21-8 17-3L12 3L13 12Q13 18 7 15L0 12L-8 16Q-14 18-13 11L-12 4L-18-3Q-22-9-15-9Z';
     P(star,dark?'#fbc778':'#ffca63');
     P('M-12 7Q1 9 15-4L11 3L12 14L0 11L-11 14Z','#ee884d99');
     edge(star,1.36,ink);dot(-4,-6,2.5,'#fff3bb');
     P('M-8 0Q-5 2-3 0Q-5 6-8 0ZM3 0Q6 2 8 0Q6 6 3 0Z',nearInk);end();
     P('M-73 13Q-60-9-32-2Q-22-12-9-5C0-15 19-11 25-3Q40-7 47 1Q79-1 81 9Q54 23 27 15Q-11 29-25 16Q-62 23-73 13Z',cushion,1,soft);
     P('M-29-2Q-21-10-10-4Q8-15 22-3Q3-8-8-1Z',light);
     end();
     accents.push(t=>{
       at(cx,cy,size2);
       twinkle(28,-26,4.3+1.5*sin(t*1.2),sugar);
       twinkle(38,-19,2.3+cos(t*1.2),sugar);end()
     })
   }
   // A cloud cropped by the edge stays well below the level name.
   const cx2=W*(flip?.14:.86),k2=min((wide?u*1.6:u)*.61,footGap/75);
   if(k2>.21*u&&free(cx2,Y*1000-18*k2,16*k2)){
     at(cx2,Y*1000-11*k2,flip?-k2:k2,k2);
     P('M-77 3Q-54-20-26-9C-21-33 15-49 40-26Q55-37 79-24Q99-43 130-36Q77 9 43 1Q14 18-10 5Q-49 12-77 3Z',light);
     P('M-76 3Q-51-16-23-6C-17-33 17-38 38-18Q56-29 79-18Q111-39 131-27Q77 9 43 1Q14 18-10 5Q-49 12-77 3Z',cushion);end()
   }
 }

 function tide(){
   const [far,rock,shelf,sea,bay,shallow,foam,wet,sand,dune,cap]=palette([
     '8db5c1 708ca4 7ab398 539ebd 54b8c7 76d7cc e5f4da e0ad84 fdd596 eca776 c55f55',
     'ce9aa4 866f8a 85a887 678ead 7fb5c2 99cfc9 fdebd4 e89c7b f9bd92 db8e71 d25660',
     '91bdb8 648797 7eb898 3594ae 4bbac4 74cfc5 ddf3dc e7bf89 f8db9b e7ad7e b75c6e'
   ][v],[
     '4c5682 273960 395b79 2b5277 2e6b86 458995 7ab2b3 795d78 a77c80 745573 9f5772',
     '68547c 313761 545170 345679 436987 638d9e 99afba 865875 b1747b 81536d b45967',
     '3f5b80 1e355a 355c71 234c71 326581 41868f 73a9b3 825e75 a78083 715170 924e6a'
   ][v]);
   sky(['77cbe8 b6e7e5 ffe1a7','87bae9 ffbdac ffd4a6','6bc7db a7e7de ffe2b9'][v],
       ['202f57 52578c cb8291','332d56 785480 d98286','203557 53638a 9687ae'][v],flip?.316:.684);
   const y=wide?.263*land:min(.263*land,max(.1*land,roof-7*u));
   let x=flank(flip?.851*W:.149*W,y-34*u,49*u),tall=0,D=0;
   if(!wide){
     for(tall=min(u,(y-(frame[1]?.bottom||top)-3*u)/68);tall>.5*u;tall-=.04*u){
       const q=room(x,y,15*tall+4*u,66*tall,0),d=q==null?-1:(flip?1000-q/X:q/X)-149;
       if(q!=null&&d>=-30&&d<260){x=q;D=max(0,d);take(x,y,19*tall,66*tall,4*u);break}
     }
     if(tall<=.5*u)tall=0
   }
   vista();
   // Grow the headland up to meet the beacon. The horizon stays still.
   g.save();g.translate(0,392);g.scale(1,(392-y/Y)/129);g.translate(0,-392);
   P('M-5 301Q156 255 366 356Q538 347 714 389C847 331 946 329 1005 301V546H-5Z',far);
   P(longer('M-5 243L122 255Q186 251 239 281L332 302L395 352L443 364L493 421H-5ZM1005 292L926 322L897 358L794 403H1005Z',D),rock);
   // Planes of the cliff, lit from the open water, over dark joints.
   P(longer('M212 308L298 315L374 331L395 352L443 364L470 393H396L366 352L318 338L262 344L214 326ZM60 292L102 292L171 284L196 303L150 322L176 352L120 386H64L88 340ZM926 330L896 356L872 372L930 376L960 345Z',D),blend(rock,far,.34));
   P(longer('M-5 300L44 318L30 356L62 392H-5ZM196 330L240 352L226 392H168L188 356ZM300 344L338 358L352 392H300ZM960 345L1005 346V392H940Z',D),sink(rock,.2));
   P(longer('M-5 241L122 252Q192 251 239 281L334 301L374 331L298 315L212 308L171 284L102 292L-5 263ZM1005 291L926 321L896 356L984 335L1005 339Z',D),shelf);
   P(longer('M-5 243L122 255Q186 251 239 281L332 302L352 317L290 303L226 296L180 274L110 278L-5 252Z',D),lift(shelf,.24));
   g.restore();
   box(-6,392,1012,1138,fade(sea,bay,394,736));
   P(longer('M-5 392L421 393L227 411L279 417L-5 435ZM1005 392H796L920 409L847 411L1005 432Z',D),rock+'69');
   P('M-5 392H452Q360 398 240 397T-5 401ZM1005 392H772Q860 397 1005 399Z',foam+'8c');
   P('M-5 568C284 576 636 423 1005 487V1234H-5Z',bay);
   end();
   // The water keeps its own scale: fine near the horizon, broad by the sand.
   within('M-5 394H1005V655C592 769 361 600-5 577Z',()=>{swell(.4*land,.74*land,blend(bay,foam,.3)+'9c',blend(sea,rock,.16)+'66',wide?1.6:1.1,2,.54,.394*land)});
   vista();
   P('M-5 577C361 600 592 769 1005 655V1520H-5Z',shallow);
   P('M-5 741C310 661 663 820 1005 709V1520H-5Z',wet);
   P('M-5 839C281 729 629 925 1005 798V1520H-5Z',sand);
   end();
   {
     // The wash dries out in grains. Beyond it lie three broad dunes.
     const DR='M-5 839C281 729 629 925 1005 798V1520H-5Z';
     within(DR,()=>grains(crest(DR),34*u,blend(sand,wet,.62),1,3,.9));
     plane('M-5 839C281 729 629 925 1005 798V807C629 934 281 740-5 848Z',lift(sand,.5));
     dune_('M-5 1012C140 1004 260 1000 390 962C520 924 610 896 720 892C840 888 920 916 1005 910V1520H-5Z','M470 938C560 910 640 895 720 892C840 888 920 916 1005 910V1022C900 1034 800 1022 700 992C620 968 560 940 470 938Z',lift(sand,.2),blend(sand,dune,.6),5);
     dune_('M-5 1128C80 1122 160 1090 262 1088C400 1086 520 1146 700 1160C820 1168 910 1146 1005 1152V1520H-5Z','M262 1088C400 1086 520 1146 700 1160C820 1168 910 1146 1005 1152V1236C880 1268 720 1266 590 1232C450 1196 380 1108 262 1088Z',lift(sand,.32),blend(sand,dune,.48),9);
     dune_('M-5 1330C150 1286 310 1318 480 1354C680 1394 850 1360 1005 1330V1520H-5Z','M-5 1330C150 1286 310 1318 480 1354C390 1392 270 1410 150 1400C80 1394 40 1384-5 1386Z',lift(sand,.4),blend(sand,dune,.34),13);
     within(DR,()=>specks(.8*land,H,blend(dune,rock,.3),lift(sand,.7),1.2,4,.07));
   }
   const k=wide?min(u*1.35,(H*.134-6*u)/70):tall;
   if(wide&&Math.min(x,W-x)>.156*W){
     // Continue the headland under a beacon moved clear of Back.
     at(x,y,flip?-k:k,k);
     P('M-55 0L-28-4L18-4L62 25L34 22L-21 27L-52 9Z',rock);
     P('M-55 0L-28-4L18-4L42 12L8 6L-20 11Z',shelf);end()
   }
   // Short beacon high on the headland. Never leave half its roof behind Help.
   if(k>.34*u&&!(W<600&&ollieSky())&&(!wide||free(x,y-31*k,35*k))){
     at(x,y,k);
     const stone=dark?'#ae8c91':'#ffebce',glass=dark?'#ffdf9b':'#89d1df';
     P('M-13 1L-8-42H8L13 1Z',stone,1.4,ink);
     P('M-10-25L9-33L10-22L-12-13Z',cap);P('M-8.3-40L-1-42H-8ZM-11.6-9L11.2-14L12.6-3L-12.8 1Z',cap);
     P('M-7.4-40H-4.6L-8.2 0H-12.4Z','#ffffff3d');P('M-9.4-30.6L9.4-35M-11.2-16.4L10.6-21.4M-12-5.4L11.8-9.6','#0000',.6,nearInk+'50');
     P('M-7-46V-56H7V-46Z',glass,1.45,ink);
     P('M-12-44H12V-40H-12ZM-11-56L0-65L11-56Z',cap,1.45,ink);P('M-11-44V-48.4H11V-44M-7.4-48.4V-44M7.4-48.4V-44','#0000',.8,ink);P('M-8.6-57L-.6-63.4L-2.6-57Z',lift(cap,.4));
     P('M-19 3L-16-2L-10-3L-7 1L-10 4ZM8 3L11-3L18-2L21 3Z',blend(shelf,rock,.4),.9,soft);
     P('M3-38L7-39L10 0H4Z',nearInk+'35');
     P('M-3 0V-6Q0-12 3-6V0Z',rock);
     dot(-1,-21,2.46,rock);dot(-1,-21,1.23,glass);end();
     if(dark)accents.push(t=>{
       const a=.5+.5*cos(t*1.23);
       haloAt(x,y-51*k,k*(12+21*a),'#ffdb807f');
       dot(x,y-51*k,(2+1.56*a)*k,'#fff8c3')
     })
   }
   // A glimmer stays in the beacon's glass. Even at night there is no beam
   // sweeping across the board.
   let gullX=W*(flip?.627:.373),size=min(topGap/66,wide?u*1.2:.9*u);const gullY=wide?.155*H:roof-(topGap*.51);
   if(!wide){let q=null;for(;size>.45*u&&q==null;size-=.05*u)q=room(gullX,gullY,28*size,12*size,10*size);if(q==null)size=0;else{gullX=q;size+=.05*u;take(q,gullY,28*size,12*size,10*size)}}
   if(size>.37*u&&!(S&&[63,65].includes(S.lvl))&&(!wide||free(gullX,gullY,17*size))){   // (behind Ollie on those two)
     accents.push(t=>{
       for(const [a,b,k] of [[-12,2,1],[13,-5,.7]]){
         at(gullX+size*(a+3*sin(.3*t)),gullY+size*(b+1.7*cos(.7*t+a)),size*k);
         for(const d of [-1,1]){
           at(0,0,d,1);
           g.rotate(.12*sin(t*1.64+a));
           P('M0 3Q2-6 12-5Q6-4 1 4Z',dark?'#f6d7c0c7':'#526282b0');end()
         }
         end()
       }
     })
   }
   const capY=land-min(footGap*.43,58*u);
   const pebbleX=W*(flip?.795:.205),f=flip?-1:1;
   const sy=min((footGap-9*u)/57,wide?1.53*u:.95*u);
   if(sy>.36*u&&free(pebbleX,capY,15*sy)){
     at(pebbleX,capY,f*sy,sy);
     for(const [a,b,r] of [[-30,-4,2],[-23,-7,2],[-26,-1,3.3],[17,4,2.7],[26,6,1.9],[31,3,1.2],[34,9,3]]){
       oval(a,b,r,r*.59,dune)
     }
     oval(0,6,16,4,dune+'9c');
     g.rotate(-.18);
     P('M-2-12Q0-18 3-11L6-5L13-4Q19-3 14 1L8 5L9 12Q9 16 5 13L0 9L-8 13Q-12 14-10 8L-8 4L-14-1Q-17-5-11-5L-5-6Z',dark?'#cd7b82':'#f98867',1.03,ink);
     P('M-1-11L1-3L11-2L3 1L5 9L0 4L-6 9L-4 0L-10-3L-2-3Z',dark?'#ef996d':'#ffa650');
     dot(0,0,2,'#ffe6aa');for(const [a,b] of [[0,-5],[0,-8.6],[4.6,-1.6],[8,-2],[-4.4,-1.8],[-8,-2.2],[2.8,4],[4.6,7.4],[-2.8,4.2],[-4.8,7.6]])dot(a,b,.78,'#ffe6aa');end()
   }
   shore=shallow;glint=foam;wave=bay;
   if(footGap>29*u){
     const x=flip?.203*W:.797*W,k=min(1.15*u,(footGap-9*u)/56);
     const y=land-min(.055*land,footGap*.37);
     if(!free(x,y,19*k+4*u))return;
     at(x,y,k);g.rotate(.21);
     oval(0,5,19,3,dune);
     P('M-7 4L-18-8Q-18-16-10-15Q-8-21-2-18Q4-22 9-16Q18-17 17-8L7 4Z',dark?'#d2828e':'#f39787',1.5,ink);
     P('M-3 4L-8-14L-1 1L0-16L2 1L9-12L4 4Z',dark?'#e9a59c':'#ffe0ae');P('M-5 3L-14-9M5 3L14-7M-15-6Q-8-10 0-9.6T15-5M-11 0Q-4-3 11-1','#0000',.8,dark?'#8c4c62':'#d06c68');
     P('M-6 1Q-1-2 6 1L7 5Q0 8-7 5Z',dark?'#c27e86':'#ffa08b',1.3,soft);end()
   }
 }
 function swash(t){
   // Let the foam breathe along one continuous, shallow arc of sand.
   vista();g.translate(0,11*sin(t*.54)+4*sin(t*.83));
   const edge='M-5 708C315 629 656 798 1005 687V739C663 850 310 691-5 771Z';
   P(edge,glint);g.translate(0,-8+2*cos(.52*t));P(edge,shore);
   P('M-5 611C275 623 616 776 1005 620V645C626 797 291 639-5 640Z',wave+'51');end();
   ripple(W*.255,land*.537,u*1.2,glint+'9e',t);
   ripple(W*.78,land*.568,u*.8,glint+'9e',t+1)
 }

 function caves(){
   const [sky,far,haze,ridge,wall,deep,lip,rock,hue,lit,river,slate,waterfall]=palette([
    'f6dedb c8bfe0 a397c9 897db2 675f93 4c4a7c 9183b7 625885 9897d8 caedef 78bacc 6398bb b5e4de',
    'c1e7ee 9ec4d6 88a7c7 6d8ab6 536994 3f4b7d 778cb9 515d91 6fbcd5 c7eee9 639fbd 5384ad b3e7e5',
    'fbd4d8 deb3d7 bf90bd 996dae 73568e 514173 a573a1 74538e d994c4 ffcfd6 a78bbc 876ea7 dcc5e2'
   ][v],[
    'a391bb 807ab1 595691 45457e 38376b 242448 68558f 403761 7468a0 98bdd5 396283 304e73 699eb7',
    '84b6c9 6586b5 4c669c 3c5186 343d71 232442 575686 30315b 4788a5 91c7d2 2e6083 294972 629bbc',
    'ca8ebb 975e9f 7e538f 634381 523666 332043 865181 55335e ac659c dfa0be 644e7d 47375d 986d9b'
   ][v]);
   field(sky,haze,land*.11,land*.59);
   vista();
   P('M-5 351L184 317L342 406L719 293L1005 348V1106H-5Z',far);
   P('M184 317L342 406L286 418L230 372L196 392ZM719 293L784 376L700 430L640 398L560 420L600 362Z',blend(far,sky,.34));
   P('M-5 431L261 397L585 462L784 376L1005 411V1110H-5Z',haze);
   P('M261 397L330 470L268 500L210 446ZM784 376L860 452L800 500L742 452L690 470ZM470 440L585 462L540 492Z',blend(haze,far,.42));
   P('M-5 431L292 510L440 462L524 489L1005 382V1105H-5Z',ridge);
   P('M292 510L440 462L470 520L400 580L350 548ZM524 489L720 445L700 520L620 560ZM860 414L1005 382V470L900 500Z',blend(ridge,haze,.36));
   P('M-5 572L219 533L385 548L651 628L918 531L1005 547V944H-5Z',wall);
   P('M219 533L385 548L520 588L430 612L320 584L240 600ZM918 531L1005 547V600L900 590L800 622L651 628Z',blend(wall,ridge,.42));
   box(-6,646,1012,898,fade(slate,river,646,949));
   P('M-5 644H1005V714L722 698L396 703L196 685L-5 711Z',wall+'64');
   P('M-5 674L113 674L82 690L220 704L-5 719ZM1005 689L609 736L886 724L785 744L1005 741Z',slate);
   end();
   within('M-5 660H1005V1520H-5Z',()=>swell(.665*land,H,blend(river,waterfall,.36),blend(river,slate,.5),wide?1.6:1.1,4,.5,.62*land));
   vista();
   // The ceiling spans the whole caption. The opening starts below it.
   const clearance=wide?155:clamp(((frame[1]?.bottom||top)+18*u)/Y,154,330);
   g.save();g.translate(0,clearance);g.scale(1,(755-clearance)/580);
   P('M-5-505H1005V449L869 392L919 253L816 128L760 84L628 51L461 64L382 49L219 134L155 295L182 454L-5 490Z',wall);
   P('M-5-505H1005V364L940 240L887 122L770 54L664 30L475 43L331 11L146 99L88 257L122 385L-5 439Z',deep);
   P('M-5 59L74 32L158-61L282-29L368-49L285 23L168 48L66 166L-5 260ZM1005-202L904-82L819-107L745-43L831-24L877 23L974 103L1005 195Z',wall+'9a');
   P('M146 99L331 11L475 43L351 40L224 96L155 194ZM770 54L887 122L940 240L873 185L836 121Z',lip+'6c');
   P('M-5 206L114 343L188 472L87 536L-5 567ZM1005 211L924 221L826 456L878 520L1005 556Z',deep);
   for(const d of ['M-5-505H1005V364L940 240L887 122L770 54L664 30L475 43L331 11L146 99L88 257L122 385L-5 439Z','M-5 206L114 343L188 472L87 536L-5 567ZM1005 211L924 221L826 456L878 520L1005 556Z']){
     inside_(d,()=>{
     facets(0,.8*land,blend(deep,wall,.42),sink(deep,.26),wide?1.7:1.15,d.length%7,.62);cracks(0,.8*land,blend(deep,nearInk,.5),wide?1.5:1.05,3,.44,.2);cracks(0,.8*land,blend(deep,lip,.3),wide?1.4:1,8,.3,-.2)
     },['M-5 59L74 32L158-61L282-29L368-49L285 23L168 48L66 166L-5 260ZM1005-202L904-82L819-107L745-43L831-24L877 23L974 103L1005 195Z','M-5 672L176 689L107 705L-5 736ZM1005 651L852 685L904 698L1005 704Z'])
   }
   // The lit rim of the opening is chipped, not drawn as one line.
   P('M146 99L331 11L352 26L330 24L286 44L262 42L240 62L214 62L190 86L168 90L158 108ZM475 43L664 30L700 42L640 42L600 50L560 45L520 54ZM770 54L887 122L913 180L904 188L896 170L872 148L862 128L830 110L816 88Z',blend(lip,sky,.3)+'b8');
   g.restore();
   P('M-5 672L176 689L107 705L-5 736ZM1005 651L852 685L904 698L1005 704Z',rock);
   end();
   // Thin seams branch from the roof. A little cluster above the cave
   // opening catches the same light as the larger stones in the foreground.
   vista();
   P('M-4 83L64 26L128 12L172-8H216L144 20L74 35L-4 97ZM1010 59L919 81L903 60L831 36L902 51L928 73Z',lip+'55');end();
   let m=wide?u*1.18:min(.94*u,(topGap-8*u)/78);
   const height=wide?.112*H:roof-topGap*.75;
   let pos=wide?flank(W*(flip?.83:.17),height+22*m,47*m):W*(flip?.763:.237);
   if(!wide){let q=null;for(;m>.5*u&&q==null;m-=.04*u)q=room(pos,height,25*m,8*m,46*m);if(q==null)m=0;else{pos=q;m+=.04*u;take(q,height,25*m,8*m,46*m)}}
   if(m>.31*u&&(!wide||free(pos,height+m*21,m*23))){
     at(pos,height,m);
     haloAt(0,19,48,lit+'3e');
     P('M-38-2L-29-8L-11-6L-2-12L13-11L26-3L42-2L15 9L-17 8Z',wall);
     P('M-31-3L-15 0L-4-7L17-7L29-1L15-2L0 5L-10 2Z',lip+'8a');
     end();
     for(const [a,b,d,r,col] of [[-12,3,.35,.25,slate],[15,2,.44,-.22,hue],[0,3,.61,.055,hue]]){
       at(pos+a*m,height+b*m,d*m,d*m);g.rotate(r);
       P('M-13 0L-11 38L0 62L13 37L11 1Z',col,.94,soft);
       P('M-13 1L-11 37L-4 41L-4 3Z',lit+'af');
       P('M-10 37L-1 47L12 36L0 60Z',lit+'86');end()
     }
     accents.push(t=>{
       const q=max(0,sin(t*.85-1.17))**5;
       if(q>0)twinkle(pos+1*m,height+39*m,(1+6*q)*m,'#fff6cd')
     })
   }
   // Small groups of facets grow directly from the shelf at the water's edge.
   function crystal(k,x,y,r,gleam=false){
     at(x,y,k);g.rotate(r);
     const body='M-12 0L-15-45L-3-71L12-49L11-1L0 4Z';
     P(body,hue);P('M-15-45L-3-71L-1-43L-1 1L-12 0Z',lit);
     P('M-1-43L12-49L11-1L-1 3Z',wall+'8c');
     P('M-15-45L-3-71L12-49L-1-40Z',lit+'df');
     P('M-11.6-39L-8-41L-6.4-6L-8.6-5ZM-10-48L-4-61L-5.4-49Z','#ffffff52');P('M3-41L6.4-43L6-14L4-20ZM2-30L4-34L4-26Z',hue+'9c');P('M-12-20L-5-26L-1-23M-1-14L5-18L11-16M-9-3L-4-9','#0000',.7,nearInk+'42');
     edge(body,1.35,ink);
     P('M-17 2L-13-9L-8 0L-3-7L2 1L7-10L13 2Q-2 6-17 2Z',hue,.95,ink);P('M-13-9L-8 0H-14ZM-3-7L2 1H-4ZM7-10L9 1H4Z',lit);end()
     if(gleam)accents.push(t=>{
       at(x,y,k);g.rotate(r);
       g.clip(pathOf('M-13-45L-3-68L10-48L9-18L-10-19Z'));
       g.translate(0,-46+34*sin(.53*t-1.32));
       P('M-16 1L12-13V-6L-16 7ZM-16 11L12-3V0L-16 14Z','#fff9ef52');
       end()
     })
   }
   for(const f of [0,1]){
     const main=+flip===f,side=f?-1:1;
     const k=min((main?1:.69)*u*(wide?1.55:1),max(.25*u,(footGap-6*u)/(main?99:138)));
     const x=f?W:0,scale=min(.00112*W,.96*u*(wide?1.83:1));
     const cy=wide?land*(main?.892:.949):land-min((main?.043:.019)*land,.21*footGap);
     const cx=flank(x+side*50*scale,cy-34*k,54*k);
     at(x,cy,side*scale,u);
     if(wide)g.translate(max(0,Math.abs(cx-x)/scale-50),0);
     const on_=wide&&Math.abs(cx-x)>50*scale,far_=-W/scale;
     if(on_)box(far_,20,W/scale+50,H/u,deep);
     P('M-6-8L63-7L89 5L129 18L82 46L-6 57Z',rock);
     P('M-6 9L56 20L83 14L129 18L91 63L134 103L-6 167Z',deep);P('M-6 9L56 20L83 14L129 18L91 63L134 103L-6 167','#0000',1.35,soft);
     P('M-6-9L63-7L89 5L60 2L39 9L-6 4Z',lip);
     P('M-6-9L63-7L89 5L70-1L40 0L22-4L-6-3Z',blend(lip,sky,.34));
     if(on_){const w=W/scale-5;box(far_,3.6,w,6,rock);box(far_,9,w,14,deep);box(far_,-9,w,13,lip);box(far_,-9,w,6,blend(lip,sky,.34));P('M'+far_+' 9H-5','#0000',1.35,soft)}
     P('M8 22L30 17L44 30L26 44ZM64 28L88 24L96 40L76 52ZM18 60L42 52L58 72L36 86ZM78 66L98 72L112 92L88 90Z',blend(deep,rock,.55));P('M44 30L56 20L64 28L50 40ZM42 52L60 54L58 72ZM96 40L108 26L118 28L104 44Z',sink(deep,.3));
     P('M24 13L30 17L26 44L42 52L36 86M83 14L88 24L76 52L78 66M104 14L96 40L98 72','#0000',.9,nearInk+'70');
     end();
     if(k>.30*u&&free(cx,cy-34*k,33*k)){
       crystal(k*.68,cx-side*17*k,cy-2*k,-.44*side);
       crystal(k,cx,cy-2*k,.14*side,main);
       crystal(k*.49,cx+side*12*k,cy+2*k,.52*side)
     }
   }
   vista();
   P('M-5 971L148 992L218 982L307 1024L528 1063L827 1008L1005 985V1520H-5Z',deep);
   P('M-5 971L148 992L218 982L307 1024L164 1012L105 1071L-5 1050ZM1005 985L845 1034L1005 1053Z',rock);
   end();
   within('M-5 971L148 992L218 982L307 1024L528 1063L827 1008L1005 985V1520H-5Z',()=>{facets(.97*land,H,blend(deep,rock,.5),sink(deep,.24),1.15,6,.6);cracks(.97*land,H,blend(deep,nearInk,.55),1,5,.5,.15)},flip,0,['M-5 971L148 992L218 982L307 1024L164 1012L105 1071L-5 1050ZM1005 985L845 1034L1005 1053Z','M-5 979L148 1000L216 990L300 1032L528 1072L827 1016L1005 992Z']);
   plane('M-5 971L148 992L218 982L307 1024L528 1063L827 1008L1005 985V992L827 1016L528 1072L300 1032L216 990L148 1000L-5 979Z',blend(lip,rock,.3));
   glint=waterfall+'b0'
 }

 function blossom(){
   const [peak,fold,snow,hill,forest,lo,mid,hi,bark,shore,lake,sheen]=palette([
     'bd91b1 a6799c ffe6cf aa79a0 895b83 9e4d70 da7590 f7a2ae 794967 b76881 79b2bd f5d2c1',
     'aa8caf 886f98 fff1e2 9c7a9f 89698d 9f5679 dc8195 ffb7b1 6e435d c97790 859ec0 f4ceba',
     '9897b7 7e7fa6 ffe5dd 9286a9 756285 a65279 e47d96 fda3b9 624164 b46a88 74afba eacdd0'
    ][v],[
     '865881 6b4a73 d295a1 60466d 4c345d 69375e a35070 d17b87 442a50 79405c 485b82 987596',
     '805484 674770 c18eab 614471 4d385d 70355b a84d6c d67486 462d50 8e496d 525d82 b38191',
     '715884 5c466f b498bc 4a4170 413460 663058 974773 c76a8b 3a264f 77385f 405b80 8f7398'
    ][v]);
   sky(['ffd2ab ffad9f ffe1ae','ffbfc5 ffb79e ffe3ab','a6dbe1 ffd1b6 ffe8c8'][v],
       ['483964 79507d c8798b','39355e 6c5384 ba7986','303759 56547c 9b7194'][v],flip?.714:.293);
   vista();
   const summit=wide?194:strip()<56*u?(roof+8*u)/Y:clamp((roof-33*u)/Y,174,242);
   const side=wide?738:599;
   g.save();g.translate(side,summit);if(wide)g.scale(.69,1.28);
   // The summit is a single simple cut against the sky. The shade follows its fold.
   P('M-564 280Q-222 205-48 14Q-28-6 19 0L41 11Q160 162 489 271V650H-602Z',peak);
   P('M12 12Q133 142 421 245L92 186L138 165L34 109L52 93Z',fold);
   P('M-300 196Q-240 170-196 138L-150 170L-196 210L-232 196L-280 232ZM-120 150L-76 120L-40 170L-70 226L-116 200ZM-20 130L22 106L10 170L-24 210ZM-360 214L-330 206L-300 240L-350 262Z',blend(peak,snow,.13));
   P('M60 120L120 176L104 232L52 190ZM170 196L240 214L262 252L190 246Z',sink(fold,.13));
   P('M-160 114Q-91 59-48 14Q-28-6 19 0L41 11Q70 52 140 109L42 72L13 89L-14 51L-69 99L-74 76Z',snow);
   P('M12 2L41 11Q70 52 140 109L42 72L30 80L34 44Z',blend(snow,fold,.34));
   P('M-92 92L-70 62L-60 70L-68 96ZM-40 46L-22 26L-20 48L-30 58Z',blend(snow,peak,.24));
   g.restore();
   end();plane('M-5 284C143 291 434 511 607 493C767 477 909 382 1005 379V850H-5Z',hill);
   within('M-5 284C143 291 434 511 607 493C767 477 909 382 1005 379V850H-5Z',()=>{sward(.3*land,.6*land,blend(hill,forest,.42),1.3,3,.5)},flip,0,['M-5 570Q299 508 546 587C682 495 810 523 1005 457V831H-5Z','M-5 560Q201 515 309 620Q425 668 590 659Q752 579 1005 591V808H-5Z']);
   grove(crest('M-5 284C143 291 434 511 607 493C767 477 909 382 1005 379V850H-5Z'),15*u,.56*u,blend(hill,forest,.62),blend(hill,peak,.6),{seed:4,gaps:.5});
   vista();
   end();plane('M-5 570Q299 508 546 587C682 495 810 523 1005 457V831H-5Z',forest);
   grove(crest('M-5 570Q299 508 546 587C682 495 810 523 1005 457V831H-5Z'),15*u,.8*u,blend(forest,lo,.55),blend(forest,mid,.42),{seed:6,gaps:.36,sink_:3});
   within('M-5 570Q299 508 546 587C682 495 810 523 1005 457V831H-5Z',()=>{const l=crest('M-5 570Q299 508 546 587C682 495 810 523 1005 457V831H-5Z');grove(l.map(([a,b])=>[a,b+24*u]),19*u,.9*u,blend(forest,lo,.4),blend(forest,mid,.28),{seed:11,gaps:.44,sink_:4,quiet:true})});
   plane('M-5 560Q201 515 309 620Q425 668 590 659Q752 579 1005 591V808H-5Z',lo);
   // An orchard in flower lines the lake.
   grove(crest('M-5 560Q201 515 309 620Q425 668 590 659Q752 579 1005 591V808H-5Z'),17*u,.98*u,blend(lo,mid,.55),blend(mid,hi,.42),{seed:3,gaps:.34,sink_:4});
   within('M-5 560Q201 515 309 620Q425 668 590 659Q752 579 1005 591V808H-5Z',()=>{const l=crest('M-5 560Q201 515 309 620Q425 668 590 659Q752 579 1005 591V808H-5Z');grove(l.map(([a,b])=>[a,b+26*u]),21*u,1.08*u,blend(lo,mid,.38),blend(lo,hi,.42),{seed:9,gaps:.42,sink_:4,quiet:true});sward(.6*land,.72*land,blend(lo,forest,.4),1.1,5,.4)});
   vista();
   box(-6,695,1012,829,fade(lake,peak,695,1124));
   P('M-6 695H1006V758C717 720 459 788-6 737Z',fold+'77');
   P('M-5 664Q118 662 351 752C234 768 65 713-5 733ZM1005 619Q888 692 713 724Q881 699 1005 726Z',shore);
   end();
   within('M-5 700H1005V1520H-5Z',()=>swell(.705*land,H,blend(lake,sheen,.42)+'b0',blend(lake,fold,.42)+'80',wide?1.6:1.1,5,.52,.66*land));
   function blossomSpray(x,y,k,flipped){
     at(x,y,flipped?-k:k,k);
     const foliage='M-87 34C-116 30-110-11-89-21Q-102-53-56-52C-47-82-9-83 7-61C37-81 65-47 61-31C103-32 112 11 81 27Q83 47 53 48C45 70 11 75-5 55Q-26 76-47 55Q-74 69-87 34Z';
     P(foliage,lo);
     P('M-99 15C-118-13-86-18-89-21Q-102-52-56-52C-47-82-9-83 7-61C37-81 65-47 61-31C91-32 108 2 88 14Q72-5 47 8Q33 29 2 22Q-16 41-48 20Q-68 2-99 15Z',mid);
     P('M-82-34Q-81-52-56-52C-47-82-9-83 7-61Q40-78 55-41Q19-51 4-29Q-17-42-28-19Q-52-45-82-34Z',hi);
     // Clusters of petals turn over the crown: pale on top, deep beneath.
     {const p=(l,c,r)=>{const q=new Path2D();for(const [a,b] of l)for(let e=0;e<5;e++){const w=e*2*PI/5+a,m=a+r*cos(w),n=b+r*.86*sin(w);q.moveTo(m+r*.72,n);q.arc(m,n,r*.72,0,2*PI)}fill(q,c)};
      p([[-90,8],[-66,24],[-40,36],[-10,40],[20,46],[44,34],[70,16],[-26,56],[84,8]],blend(lo,mid,.4),3.1);
      p([[-84,-6],[-62,-4],[-38,2],[-12,8],[14,4],[40,-6],[66,-14],[84,-2],[-50,-24]],blend(mid,hi,.42),3.1);
      p([[-66,-42],[-44,-58],[-20,-68],[6,-50],[30,-60],[-30,-40],[44,-50]],lift(hi,.36),2.8);
      p([[-54,-10],[-6,-22],[52,-24],[-76,10],[24,20]],lift(hi,.5)+'cc',1.7)}
     P('M-60 30Q-30 20-8 34M10 30Q30 26 58 14M-30 50Q-8 42 20 56','#0000',1.3,blend(bark,lo,.4));
     edge(foliage,1.25,soft);
     // A pair of pale petals in the lighter part of the canopy.
     at(-22,-31,.85);
     P('M0-2Q-12-14-4-17Q0-16 1-12Q6-18 10-13Q12-7 0-2ZM11 4Q17-8 23-6Q27-3 21 0Q22 5 11 4Z',snow+'a1');
     end();end()
   }
   const k=min(.0022*W,land*.0013),s=flip?-1:1;
   const tree=flip?0:W;
   at(tree,0,-s*min(W*.0014,u),Y);
   P('M-14 78Q19 247-1 411Q-5 560 12 700Q26 840 78 1010H-14Z',bark);
   P('M-8 391Q0 252 122 171Q68 246 56 270Q109 226 157 223C35 282 23 339 8 438Z',bark);end();
   blossomSpray(tree-s*.042*W,.309*land,k*.79,!flip);
   blossomSpray(tree-s*(wide?.103:.079)*W,.164*land,k*1.04,flip);
   blossomSpray(tree,.045*land,k*.94,!flip);
   const base=rim(.948);
   let scale=wide?min(u*1.36,W/820):min(u,(footGap-10*u)/61);
   bridgeX=(wide?(flip?.826:.174):.5)*W;
   if(wide&&frame[0]){
     let l=flip?frame[0].right:0,r=flip?W:frame[0].left;
     for(const box of frame.slice(2)){
       if(box.bottom<base-37*scale||box.top>base+16*scale)continue;
       if(flip)r=min(r,box.left>l?box.left:r);
       else l=max(l,box.right<r?box.right:l)
     }
     scale=min(scale,max(0,(r-l-8*u)/178));
     bridgeX=clamp(bridgeX,l+89*scale,r-89*scale)
   }
   if(scale>.49*u){
     // Position both headlands from the ends of the bridge. The abutments
     // still meet the banks when the available width or sky height changes.
     const bx=bridgeX;
     at(bx,base,scale);
     oval(0,8,79,3,forest+'85');
     P('M-78 1Q0-38 78 1L70 6Q0-23-70 6Z',bark,1.25,soft);P('M-66-1.6L-64 3.6M-52-7L-50.6-1.6M-38-11.6L-37-6.4M-24-15L-23.4-9.8M-8-17.2V-12M8-17.2V-12M24-15L23.4-9.8M38-11.6L37-6.4M52-7L50.6-1.6M66-1.6L64 3.6','#0000',.8,lift(bark,.26));
     P('M-60 7Q0-16 60 7Q0-8-60 7Z',forest+'70');
     P('M-52-11V-6M-17-23V-16M17-23V-16M52-11V-6','#0000',1.5,lo);P('M-70-6Q0-44 70-6V-2Q0-41-70-2Z',mid,1.25,soft);P('M-66-7.4Q0-42.6 66-7.4','#0000',.9,hi);
     for(const [x,y] of [[-69,-7],[-34,-21],[0,-25],[34,-21],[69,-7]]){
       box(x-1.65,y-2,3.3,12,lo);dot(x,y-2,2.25,hi)
     }
     end();
     for(const s of [-1,1]){
       const edge=(s<0?bx:W-bx)/scale;
       at(bx,base,s*scale,scale);
       const span=edge-60;
       g.beginPath();g.moveTo(61,5);
       g.bezierCurveTo(69,-5,84,3,97,-5);
       g.quadraticCurveTo(92+span*.46,-19,edge+1,-38);
       g.lineTo(edge+1,51);
       g.bezierCurveTo(84+span*.68,11,104,19,61,5);
       g.fillStyle=shore;g.fill();
       P('M59 5L69-2L78-1L82 3L94 6L78 9Z',forest);
       P('M65 2L69-2L78-1L82 3Z',hi);end()
     }
   }
   vista();
   P(wide?'M-5 934C81 947 64 1027 235 1068C520 1101 840 953 1005 930V1520H-5Z':'M-5 929C238 929 232 1042 457 1068C663 1082 840 953 1005 930V1520H-5Z',forest);end();
   within(wide?'M-5 934C81 947 64 1027 235 1068C520 1101 840 953 1005 930V1520H-5Z':'M-5 929C238 929 232 1042 457 1068C663 1082 840 953 1005 930V1520H-5Z',()=>{sward(.92*land,H,blend(forest,lo,.4),1.1,4,.6);blades(.92*land,H,sink(forest,.3),blend(forest,hi,.4),.95,6,.44);blooms(.93*land,H,[hi,snow],.7,3,.16)});
   blossomSpray(flip?W:0,land*.917,k*.94,flip);
   blossomSpray(flip?0:W,land*.995,k*.97,!flip);
   // Two small lights mark the ends of the crossing. Their reflections
   // breathe with the water, the bridge itself never moves.
   if(scale>.49*u){
     for(const s of [-1,1]){
       const x=bridgeX+s*62*scale,y=base-15*scale;
       at(x,y,scale);
       box(-1.5,-1,3,12,bark);
       if(dark)haloAt(0,-2,19,'#ffb7547d');
       P('M-5-6Q-8-2-5 4H5Q8-1 5-6Z',dark?'#ffdc8d':'#ffcf80',1,ink);
       P('M-7-6L0-10L7-6V-5H-7ZM-5 4H5V6H-5Z',lo,.82,ink);end();
       accents.push(t=>{
         const r=1+sin(t*.81+s);
         oval(x-s*12*scale,base+6*scale,(3+r)*scale,1.1*scale,dark?'#ffd79384':'#fff0c872')
       })
     }
   }
   const reach=wide?u*1.27:min(1.04*u,(topGap-10*u)/56);
   if(reach>.33*u){
     const right=flip?-1:1;
     const edge=wide?flank(W*(flip?.163:.837),.19*H,42*reach):W*(flip?.216:.784);
     const bank=wide?.19*H:roof-4*u-28*reach;
     accents.push(t=>{
       for(let i=0;i<4;i++){
         const p=(t*.092+i*.277)%1,r=sin(PI*p);
         const a=edge+right*reach*(27-62*p+12*cos(8*p+i*1.71));
         const b=bank+reach*(-21+42*p+2*sin(p*9));
         if(!free(a,b,8*reach)||sun&&Math.hypot(a-sun.x,b-sun.y)<sun.r+10*reach)continue;
         at(a,b,reach);g.rotate(2.35*p+i+.32*sin(t));
         g.scale(.66+.24*sin(i+7*p),.92);
         g.globalAlpha=r*.95;
         P('M0 6C-8 0-6-9 0-5Q6-8 4 0Q3 3 0 6Z',dark?'#ffb4c1':'#f78baa',.73,soft);end()
       }
     })
   }
   glint=sheen+'a6'
 }

 function depths(){
   const [surface,sky,bright,far,mid,ridge,rock,weed,sand,lip]=palette([
     '93d8d5 4b99b1 66b7bc 4282a7 39699a 375582 333f71 376d82 776d98 9689af',
     '95dcd3 368fa6 57afae 387f98 35698e 36547b 343f6e 317a80 686892 8f87a6',
     '91bdd9 587fb6 749bd0 486fa6 425a9c 404b83 373969 4c668c 78619a a285bb'
   ][v],[
     '4d7e9d 30527f 3d648d 294771 253962 222e54 1e2245 26516a 403964 524c76',
     '41819a 275573 336582 244966 1f3b62 1d3052 1c2549 225268 39395e 474773',
     '59699d 394775 495983 30376b 292f5b 222650 211c40 374670 443864 574979'
   ][v]);
   field(sky,mid,land*.03,land*.79);
   // Let the open water carry the centre of the puzzle. Push the reefs out to the sides.
   vista(v===2);
   end();
   // Reefs sink into the water with distance: soft growth, then stone.
   const rv=v===2;
   plane('M-5 354Q171 389 339 538C570 668 828 398 1005 445V1051H-5Z',far,0,'',rv);reef(crest('M-5 354Q171 389 339 538C570 668 828 398 1005 445V1051H-5Z',rv),24*u,.7*u,far,blend(far,sky,.4),3);
   plane('M-5 488Q121 485 271 605L389 598C690 749 808 491 1005 480V1101H-5Z',mid,0,'',rv);reef(crest('M-5 488Q121 485 271 605L389 598C690 749 808 491 1005 480V1101H-5Z',rv),27*u,.95*u,mid,blend(mid,far,.75),6);
   plane('M-5 427C221 495 164 710 374 742C631 782 889 526 1005 584V1200H-5Z',ridge,0,'',rv);reef(crest('M-5 427C221 495 164 710 374 742C631 782 889 526 1005 584V1200H-5Z',rv),31*u,1.2*u,ridge,blend(ridge,mid,.62),9);
   plane('M-5 516L104 604L142 723L252 835L384 881L568 941L662 894L805 852L882 703L1005 621V1290H-5Z',rock,0,'',rv);
   within('M-5 516L104 604L142 723L252 835L384 881L568 941L662 894L805 852L882 703L1005 621V1290H-5Z',()=>{facets(.5*land,.95*land,blend(rock,ridge,.5),sink(rock,.2),wide?1.7:1.2,4,.6);cracks(.52*land,.95*land,blend(rock,nearInk,.45),wide?1.5:1.1,3,.4,.2)},rv,0,['M-5 516L104 604L142 723L252 835L384 881L568 941L662 894L805 852L882 703L1005 621V630L888 712L812 862L664 904L568 951L380 890L246 843L134 728L96 610L-5 525Z','M-5 841C265 818 554 1019 1005 843V1520H-5Z']);
   plane('M-5 516L104 604L142 723L252 835L384 881L568 941L662 894L805 852L882 703L1005 621V630L888 712L812 862L664 904L568 951L380 890L246 843L134 728L96 610L-5 525Z',blend(ridge,mid,.42),0,'',rv);
   vista(rv);
   P('M-5 837C337 773 621 1001 1005 823V1520H-5Z',fade(lip,sand,840,1070));
   P('M-5 841C265 818 554 1019 1005 843V1520H-5Z',sand);
   P('M-5 1078C293 1005 768 833 1005 910V1520H-5Z',ridge);
   end();
   within('M-5 841C265 818 554 1019 1005 843V1520H-5Z',()=>{const l=crest('M-5 841C265 818 554 1019 1005 843V1520H-5Z',rv);grains(l,46*u,blend(sand,ridge,.42),1.1,6,.9);specks(.8*land,H,blend(sand,ridge,.45),lift(lip,.2),1.2,6,.09)},rv,0,['M-5 1078C293 1005 768 833 1005 910V1520H-5Z']);
   within('M-5 1078C293 1005 768 833 1005 910V1520H-5Z',()=>{specks(.84*land,H,blend(ridge,rock,.6),blend(ridge,mid,.8),1.4,8,.42);sward(.86*land,H,blend(ridge,rock,.45),1.1,5,.5)},rv);
   function kelp(x,y,k,d){
     at(x,y,k*d,k);
     P('M0 0C-5-37-43-38-24-71Q-21-53-10-42Q9-20 7 0Z',weed,1.25,soft);
     P('M2 0C-3-56 23-55 13-89Q44-63 22-40Q11-30 9 0Z',weed,1.25,soft);
     P('M6 0Q13-36 42-33Q30-26 25-14L12 1Z',weed);
     P('M-24-65Q-28-49-13-39L-8-30Q-17-39-20-50ZM16-84Q36-61 15-36C24-64 18-70 16-84ZM18-11Q18-24 37-30Z',bright+'a6');
     P('M-24-66Q-28-44-8-26Q0-16 1-3M14-84Q34-58 14-36Q4-20 4-3M40-32Q22-26 9-3','#0000',.9,blend(weed,bright,.62));
     P('M-38 4L-23-7L-7-7L1-17L20-16L36 4Q14 11-38 4Z',rock,1.1,soft);
     P('M-34 2L-22-6H-8L-12 0L-24 1ZM-7-6L1-15L20-15L10-10L9-7Z',mid);end()
   }
   const footK=wide?u*1.16:min(u*1.32,max(.33*u,(footGap+10*u)/106));
   const k=min((wide?1.55:.98)*u,max(.29*u,(footGap-12*u)/109));
   if(k>.36*u){
     const x=flip?.728:.272;
     const cx=W*x,cy=land*.963;
     const nearBank=(x,d)=>!wide||Math.abs(flank(d<0?33*footK:W-33*footK,land*.89,55*footK)-x)>91*footK;
     const show=nearBank(cx,flip?1:-1)&&free(cx,cy,36*k);
     if(show){
       oval(cx,cy+6*k,40*k,7*k,rock+'65');
       kelp(cx,cy,k,flip?-1:1)
     }
     if(nearBank(W*(1-x),flip?-1:1)&&free(W*(1-x),land*.95,24*k))kelp(W*(1-x),land*.95,k*.69,flip?1:-1);
     if(show&&k>.62*u&&free(cx+(flip?-49:49)*k,cy+9*k,15*k)){
       at(cx+(flip?-49:49)*k,cy+9*k,k);
       oval(0,2,13,3,rock+'90');
       P('M-10-5L-3-4L1-12L4-4L12-2L6 2L7 8L0 4L-8 7L-6 0Z',dark?'#ac6379':'#ee937f',1.2,soft);
       P('M1-10L2-3L-6-4L-2-2Z',dark?'#e3a599':'#ffe5b9');end()
     }
   }
   // Corals rise from the two foreground rocks. Their silhouette always
   // starts below the puzzle, including on the 5 by 8 portrait layout.
   function coral(cx,cy,k,d){
     at(cx,cy,k*d,k);
     P('M-17 2Q-12-21-25-36C-37-50-39-74-29-74Q-21-74-21-54Q-13-35-8-44Q-3-48-6-60Q-15-84-4-86Q4-89 6-66Q9-41 16-53Q24-59 21-73Q18-88 27-88C42-90 40-49 24-38Q3-28 3-14L4-1Z',dark?'#ce7496':'#f7858e',1.28,ink);
     P('M-10-2Q-11-25-23-38Q-30-53-29-61Q-25-44-11-39Q1-34 0-56Q7-40 12-44Q5-38-2-35Q-6-23-1-4Z',dark?'#964d81':'#cf577b');
     P('M-2-82Q2-81 1-67Q-3-78-2-82ZM27-83Q32-84 30-70Q28-78 27-83Z','#ffe8c9a9');
     for(const [a,b,r] of [[-33,-62,1],[-29,-48,1.1],[-24,-39,1],[-16,-28,1.1],[-12,-16,1],[-3,-70,1],[-2,-59,1.1],[2,-49,1],[27,-74,1],[29,-62,1.1],[23,-50,1],[14,-43,1.1],[4,-31,1],[-7,-8,1.1]])dot(a,b,r*1.05,dark?'#efb0b4b8':'#ffd9c7c8');
     P('M-35-69Q-34-73-30-73M-10-81Q-8-85-4-85M20-84Q22-87 27-87','#0000',1.3,dark?'#f2bcb4':'#ffe6d2');
     at(23,0);g.rotate(.44);
     P('M-1 0C1-44-23-43-13-70C-6-52 7-57 11-33Q13-20 4 1Z',weed,1.05,ink);
     P('M-11-61Q-6-49 5-43Q9-38 9-22Q5-37-11-61Z',bright+'ad');end();
     P('M-66 5Q-64-26-40-25Q-29-27-20-16Q-7-28 11-22Q19-19 23-9Q38-15 46 2Q42 9 16 8Q4 16-24 8Q-58 13-66 5Z',rock,1.4,ink);
     P('M23-9L32-9L41-4Q34-5 26-2L13 1Z',mid);P('M-60 0L-46-18L-34-19L-44-4ZM-16-8L-6-17L8-18L2-7Z',blend(rock,mid,.5));P('M-44-4L-34-19L-24-10L-26 4M2-7L12-16M-14 6L-6-4M22-2L30 4','#0000',.85,nearInk+'70');
     for(const [a,b,r] of [[-52,-14,1.5],[-48,-18,1.2],[-20,-14,1.4],[14,-15,1.4],[30,-7,1.2]])dot(a,b,r,bright+'b0');
     P('M-62-5Q-46-39-24-14L-41-17ZM-18-10Q-2-32 17-13L-1-17Z',bright+'89');
     end()
   }
   for(const d of [-1,1]){
     const m=d===(flip?-1:1),z=footK*(m?1:.78);
     const X=d>0?W:0,sign=-d;
     const y=wide?.947*H:land+14*z;
     // The stone bank continues behind the controls and off the edge.
     const ox=flank(X+sign*33*z,y-41*z,55*z);
     at(ox-sign*33*z,y,sign*z,z);
     if(wide)box(-W/z,0,W/z+15,H/z,rock);
     P('M-9-5Q36-4 62 1C144 10 71 80 187 146Q275 193 386 511H-9Z',rock);
     P('M-6 2Q33 22 61 6Q88 3 96 16Q41 8 17 39L-6 29Z',ridge+'bf');
     P('M50 27Q65 5 81 29Q72 35 50 27Z',rock,1.2,soft);
     P('M55 24Q64 13 72 20Z',mid);
     end();
     coral(ox,y,z,sign)
   }
   // The distant fish never cross the caption or approach the clues. The
   // tail sweeps around its root, leaving the head on its original profile.
   let size=min(u*(wide?1.24:.99),(topGap-7*u)/53);
   let x=flank(W*(wide?(flip?.813:.187):(flip?.702:.298)),H*.192,47*size);const dir=flip?-1:1;
   if(!wide){let q=null;for(;size>.45*u&&q==null;size-=.04*u)q=room(x,roof-size*21-3*u,39*size,18*size,14*size);if(q==null)size=0;else{x=q;size+=.04*u;take(q,roof-size*21-3*u,39*size,18*size,14*size)}}
   const y=wide?H*.192:roof-size*21-3*u;
   if(size>.43*u&&(!wide||free(x,y,size*19))){
     accents.push(t=>{
       const drift=5.5*sin(.33*t);
       for(const [dx,dy,k] of [[24,-3,.96],[0,-11,.76],[-5,6,.65],[-29,-2,.54]]){
         const T=t*2.7+dx*.13;
         at(x+dir*(dx+drift+.73*cos(T))*size,y+(dy+1.5*sin(.68*t+k*8))*size,dir*k*size,k*size);
         const shadow=dark?rock+'d9':ridge+'da';
         P('M-8 0Q1-9 11 0Q1 10-8 1Z',shadow);
         P('M-2-3L-4-6Q1-6 4-3Z',shadow);
         at(-7,0,.81+.25*sin(T),1);g.rotate(.21*cos(T));
         P('M0 0L-7-5Q-5-1-7 5L0 1Z',shadow);end();
         P('M-1-3Q3-5 7-2Z',bright+'91');end()
       }
     })
   }
   // One column of pearl bubbles. Fade out before reaching the controls.
   const bx=wide?(flip?.187:.813)*W:W*(flip?.222:.778);
   const depth=wide?min(145*u,H*.20):min(111*u,topGap-12*u);
   if(depth>21*u)accents.push(t=>{
     for(let i=0;i<4;i++){
       const p=(.072*t+i*.27)%1,r=(i===0?5.5:i===2?3.9:2)*u*min(1,depth/(45*u));
       const a=bx+u*(i*4+8*sin(8*p+3*i)),b=(wide?.31*H:roof-6*u)-depth*p;
       if(!free(a,b,r+4*u))continue;
       g.save();g.globalAlpha=.64*min(1,5*p,5-5*p);
       dot(a,b,r,'#a1e6ef45');g.lineWidth=.87*u;g.strokeStyle='#adf4f491';g.stroke();
       dot(a-r*.33,b-r*.42,r*.255,'#effffadc');end()
     }
   })
   beam=surface;wave=bright
 }
/* reef growth along a ridge */
 function reef(l,step,k,base,lit,seed){
   const A=[new Path2D(),new Path2D()],B=[new Path2D(),new Path2D()],F=['M-13 2C-15-6-9-10-7-8C-6-14 0-14 1-10C5-14 11-10 10-5C14-5 15 0 13 2Z','M-6 2Q-15-9-11-22Q-5-12-3-7Q-6-20 0-30Q4-18 3-7Q7-14 13-19Q14-7 7 2Z','M-5 2Q-9-12-3-20Q-1-10 0-6Q2-18 8-26Q8-12 5 2Z'],G=['M-11-3Q-9-7-6-6Q-4-11 0-9Q-3-7-4-3Q-8-5-11-3Z','M-11-20Q-5-12-4-5Q-10-11-11-20ZM0-28Q3-18 1-8Q-3-18 0-28Z','M6-22Q6-12 3-1Q2-12 6-22Z'];
   for(let x=-step,i=0;x<W+step;i++){const n=seed*17.3+i*5.9;x+=step*(.45+1.1*chance(n));if(.5+.5*sin(x/(step*3.3)+seed)<.34)continue;const q=Math.floor(chance(n+1)*3),z=k*(.6+.7*chance(n+2)),y=on(l,x)+1.5*k,m=chance(n+3)<.5?-1:1;if(hid(x,y-8*k,0))continue;const e=m<0?1:0;stamp_(A[e],F[q],x,y,m*z,z);stamp_(B[e],G[q],x,y,m*z,z)}
   A.forEach(p=>fill(p,base));B.forEach(p=>fill(p,lit))
 }
 function sunbeams(t){
   const swing=sin(.26*t);
   vista();g.transform(1,0,-.022*swing,1,0,0);
   const light=fade(beam+'56',beam+'00',12,610);
   P('M-190 606L201-2H366L5 606ZM46 606L401-2H435L132 606ZM336 606L602-2H861L574 606ZM726 606L921-2H975L845 606Z',light);
   // Keep surface contours below the header and out of the level name.
   const safe=wide?107:clamp(((frame[1]?.bottom||top)+7*u)/Y,110,320);
   g.translate(0,safe+5*sin(t*.43));
   P('M-12-545H1025V26C861 83 747-19 515 28Q308 66-12 22Z',wave+'9c');
   P('M-12-545H1025V-7C726 33 620-21 446 1Q215 27-12-4Z',beam+'96');
   P('M-12-5Q215 26 446 0C620-22 726 32 1025-8V-4C724 34 620-12 446 4Q215 31-12 0Z',dark?'#83c4e64a':'#c7fffa59');
   g.translate(6*sin(.51*t),0);
   P('M10 19Q56 10 112 20Q42 15 10 19ZM701 14Q735 11 777 16Q750 16 701 14ZM237 31Q276 25 337 30L281 33Z','#e1fffe39');
   end()
 }

 function base(ctx){
   M0=ctx.getTransform();pen(ctx);crests.clear();flats.clear();rims=[];curls=[];
   const box=frame[0];
   topGap=wide?H*.28:max(0,roof-(frame[1]?.bottom||top));
   footGap=wide?H*.23:max(0,land-(box?.bottom??.77*land));
   sun=null;
   accents.length=0;
   [meadow,woods,cloudGarden,tide,caves,blossom,depths][c]();
   if(c===0||c===2)breeze();
   end()
 }
 function live(ctx,seconds){
   pen(ctx);
   const t=seconds+2.4*v;
   if(c===6)sunbeams(t);
   for(const draw of accents)draw(t);
   if(c===1||c===4||c===5){
     // Keep reflected light on open water, between the bridge feet or
     // off the bank in the woods. Let the two lines pass independently.
     const k=u*(wide?1:clamp(footGap/(68*u),.55,1));
     const x=c===5?bridgeX/W:wide?(flip?.26:.74):c===1?(flip?.43:.57):(flip?.62:.38);
     const y=c===5?max(rim(.98),rim(.948)+5*k):rim(.937);
     const b=c===5?x:wide?1-x:c===1?(flip?.52:.484):(x<.5?.55:.45);
     const yy=c===5?y+4*k:rim(.96)+3*k;
     ripple(W*x+k*(8*sin(t*.57)-4),y+1.32*k*sin(t*.79),k*(.85+.14*sin(.71*t)),glint,t);
     ripple(W*b+k*(5-6*sin(t*.54+.35)),yy+k*cos(.72*t),k*(.53+.11*cos(.74*t)),glint,t+2.1)
   }
   if(c===3)swash(t);
   end()
 }
 return {base,live,fitScenery,things:()=>frame.filter(f=>f.thing)}
}
