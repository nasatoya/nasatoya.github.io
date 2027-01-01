(() => {
'use strict';
const hero=document.querySelector('.hero'),smc=hero?.querySelector('img.sky.smc'),expand=hero?.querySelector('[data-openimage]');
if(!smc||!expand||!window.ResizeObserver||!window.PointerEvent)return;
const asset=name=>new URL(name,smc.src).href;
const en=document.documentElement.lang==='en',tr=(ja,eng)=>en?eng:ja;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:700px)');
const make=(tag,cls,parent)=>{const el=document.createElement(tag);el.className=cls;parent.append(el);return el};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const onSMC=()=>smc.classList.contains('current');
let data,request;
function loadStars(){
 if(!request)request=fetch(asset('data/cepheid-motion.json?v=1')).then(r=>{if(!r.ok)throw Error();return r.json()}).then(json=>{
   if(json.stars?.length!==4105)throw Error();
   return data=json.stars;
 }).catch(()=>{request=null;return null});
 return request;
}
// Plate coordinates refer to the uncropped 2288 × 1664 north-up photograph.
function makeStarRenderer(canvas,stars){
  const g=canvas.getContext('2d',{alpha:true});
  if(!g||!stars.length)return ()=>{};
  const ice=['#90c8fb','#abdbff','#cdf0ff','#ebfaff','#fff9e7'];
  const depth=['#44df9e','#80f5b8','#b4fbd0','#dff6eb','#fffaff','#ffcff8','#f6a9e8','#f882ea','#ff60fa'];
  const tiers=ice.map(()=>[]),layers=depth.map(()=>[]),bright=[];
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  for(let i=0;i<stars.length;i++){
    const [u,v,d,dx,dy]=stars[i],a=u*2288,b=v*1664;
    const p={a,b,dx,dy,z:62/d-1,mag:Math.hypot(dx,dy),x:0,y:0};
    tiers[i%5].push(p);
    layers[Math.min(8,Math.max(0,Math.round((d-62)/3)+4))].push(p);
    if(i%53===5)bright.push(p);
  }
  function dots(group,r,color,alpha,w,h){
    g.globalAlpha=alpha;g.fillStyle=color;g.beginPath();
    for(const p of group){
      if(p.x<-r||p.x>w+r||p.y<-r||p.y>h+r)continue;
      g.moveTo(p.x+r,p.y);g.arc(p.x,p.y,r,0,2*Math.PI);
    }
    g.fill();
  }
  function drift(w,h,ox,oy,scale,time){
    const fade=smooth(time/.55),span=scale*Math.min(time,1.45);
    const r=Math.min(1.16,Math.max(.78,Math.min(w,h)/440));
    g.beginPath();
    for(const group of tiers){
      for(const p of group){
        p.x=ox+(p.a+p.dx*time)*scale;p.y=oy+(p.b+p.dy*time)*scale;
        if(p.mag*span<1)continue;
        g.moveTo(p.x-p.dx*span,p.y-p.dy*span);g.lineTo(p.x,p.y);
      }
    }
    g.globalAlpha=fade*.46;g.lineWidth=.76*r;g.strokeStyle='#78c4ff';g.stroke();
    for(let i=0;i<tiers.length;i++)dots(tiers[i],r*(.79+.14*i),ice[i],fade*(.53+.10*i),w,h);
    dots(bright,4.5*r,'#66caff',fade*.14,w,h);
    dots(bright,1.7*r,'#edfbff',fade*.93,w,h);
  }
  return function draw({w,h,ox,oy,scale,mode,time,x,y}){
    if(!(w>0&&h>0))return;
    const dpr=Math.min(window.devicePixelRatio||1,2,3000/Math.max(w,h),Math.sqrt(4000000/(w*h)));
    const ww=Math.max(1,Math.round(w*dpr)),hh=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==ww)canvas.width=ww;
    if(canvas.height!==hh)canvas.height=hh;
    g.setTransform(ww/w,0,0,hh/h,0,0);
    g.clearRect(0,0,w,h);
    if(mode===8){
      if(time>0)drift(w,h,ox,oy,scale,time);
      return;
    }
    const fade=smooth(Math.hypot(x,y)/.25);
    if(!fade)return;
    const side=Math.min(w,h),amp=side*.97;
    const radius=Math.min(1.52,Math.max(.82,side/380));
    for(let k=8;k>=0;k--){
      const layer=layers[k],edge=Math.abs(k-4);
      for(const p of layer){
        p.x=ox+scale*p.a+amp*x*p.z;p.y=oy+scale*p.b+amp*y*p.z;
      }
      dots(layer,radius*(1+.06*(4-k)),depth[k],fade*(.66+.074*edge),w,h);
    }
  };
}

const hit=make('div','smc-hit',hero),layer=make('div','smc-layer',smc.parentElement);
hit.setAttribute('aria-hidden','true');layer.setAttribute('aria-hidden','true');
const dim=make('div','smc-dim',layer),canvas=make('canvas','',layer),badge=make('div','smc-chip',hit);
let frame,draw,raf=0,prev=0,mode=0,time=0,x=0,y=0,tx=0,ty=0;
let pointer=null,holdDelay=0,notice=0,count,progress,chipType=-1;
function measure(){
  const r=smc.getBoundingClientRect(),css=getComputedStyle(smc);
  const w=r.width,h=r.height,scale=Math.max(w/2288,h/1664);
  const [px,py]=css.objectPosition.split(' ').map(v=>parseFloat(v)*.01);
  frame={w,h,ox:(w-2288*scale)*px,oy:(h-1664*scale)*py,scale};
  const b=hero.getBoundingClientRect(),bar=document.querySelector('header').getBoundingClientRect().height;
  const content=hero.querySelector('.lead h1').getBoundingClientRect(),controls=hero.querySelector('.sky-line').getBoundingClientRect();
  const left=r.x-b.x,top=r.y-b.y;
  layer.style.cssText='left:'+left+'px;top:'+top+'px;width:'+w+'px;height:'+h+'px';
  layer.style.maskImage=css.maskImage||css.webkitMaskImage;layer.style.maskComposite=css.maskComposite||'add';
  if(!layer.style.maskImage)layer.style.webkitMaskImage=css.webkitMaskImage;
  const l=mobile.matches?0:Math.max(content.right-b.left+4,left+w*.075);
  const k=Math.max(bar,top),bottom=Math.min(top+h,controls.top-b.y-5);
  const right=Math.min(b.width,left+w*(mobile.matches?1:.91));
  hit.style.cssText='left:'+l+'px;top:'+k+'px;width:'+Math.max(0,right-l)+'px;height:'+Math.max(0,bottom-k)+'px';
  badge.style.top=mobile.matches?'14px':'24px';badge.style.right=mobile.matches?'5%':'9%';
  if(mode&&draw)schedule();
}
function message(type,txt){
  if(type!==chipType){
    chipType=type;badge.replaceChildren();
    if(type===8){
      count=make('b','',badge);progress=make('span','',badge);
    }else if(type===9){
      badge.append(tr('手前','Near'));make('i','',badge);badge.append(tr('奥','Far'));
    }
  }
  if(type===8){
    count.textContent=Math.round(time*1e6).toLocaleString('en-US')+tr(' 年後',' yr');
    progress.textContent=pointer?'→':'↶';
  }else if(type===-2)badge.textContent=txt;
  badge.hidden=type===0;
}
function schedule(){
  if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);
}
function tick(now){
  raf=0;
  const dt=prev?Math.min(70,now-prev):16;prev=now;
  let next,strength;
  if(mode===8){
    time=pointer?Math.min(5,time+dt/940):Math.max(0,time-dt/360);
    if(!time){cancel();return}
    next=!pointer||time<5;
    strength=smooth(time/.72);
  }else if(mode===9){
    const a=1-Math.exp(-dt/110);
    x+=(tx-x)*a;y+=(ty-y)*a;
    next=Math.abs(x-tx)+Math.abs(y-ty)>.0006;
    if(!next&&!pointer){cancel();return}
    strength=smooth(Math.hypot(x,y)/.38);
  }else return;
  layer.hidden=false;
  dim.style.opacity=String(.68*strength);
  draw({...frame,mode,time,x,y});
  message(strength>.008?mode:0);
  if(next)schedule();else prev=0;
}
function cancel(){
  const id=pointer?.id;
  pointer=null;clearTimeout(holdDelay);clearTimeout(notice);
  cancelAnimationFrame(raf);raf=prev=mode=time=x=y=tx=ty=0;
  layer.hidden=true;message(0);
  if(id!=null&&hit.hasPointerCapture(id))hit.releasePointerCapture(id);
}
async function begin(m){
  const active=pointer;
  mode=m;
  if(!draw){
    notice=setTimeout(()=>message(-2,tr('観測データを読込中','Loading measurements…')),220);
    const stars=data||await loadStars();
    if(pointer!==active)return;
    clearTimeout(notice);
    if(!stars){
      cancel();message(-2,tr('データを読み込めませんでした','Data unavailable'));
      notice=setTimeout(cancel,2400);return;
    }
    draw=makeStarRenderer(canvas,stars);
  }
  schedule();
}
function down(e){
  if(reduced.matches||e.button!==0||!e.isPrimary||!onSMC())return;
  cancel();
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{hit.setPointerCapture(e.pointerId)}catch{cancel();return}
  holdDelay=setTimeout(()=>{if(pointer&&!mode)begin(8)},275);
}
function move(e){
  if(!pointer||e.pointerId!==pointer.id||mode===8)return;
  if(!mode){
    if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<9)return;
    clearTimeout(holdDelay);begin(9);
  }
  const r=hit.getBoundingClientRect();
  tx=clamp(2*(e.clientX-r.left)/r.width-1,-1);
  ty=clamp(2*(e.clientY-r.top)/r.height-1,-1);
  if(draw)schedule();
}
function up(e){
  if(!pointer||e.pointerId!==pointer.id)return;
  if(e.type!=='pointerup'||!mode||!draw){cancel();return}
  clearTimeout(holdDelay);pointer=null;tx=ty=0;schedule();
}
hit.addEventListener('contextmenu',e=>e.preventDefault());
hit.addEventListener('pointerdown',down);
hit.addEventListener('pointermove',move);
for(const name of ['pointercancel','lostpointercapture','pointerup'])hit.addEventListener(name,up);
expand.addEventListener('click',cancel);
window.addEventListener('blur',cancel);
window.addEventListener('pagehide',cancel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
const sync=()=>{hit.hidden=reduced.matches||!onSMC();cancel()};
reduced.addEventListener('change',sync);
new MutationObserver(sync).observe(smc,{attributes:true,attributeFilter:['class']});
const ro=new ResizeObserver(measure);
for(const el of [smc,hero,hero.querySelector('.lead h1'),hero.querySelector('.sky-line')])ro.observe(el);
window.addEventListener('resize',measure,{passive:true});
if(document.fonts)document.fonts.ready.then(measure);
sync();measure();
})();
