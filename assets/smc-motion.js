(() => {
'use strict';
const hero=document.querySelector('.hero'),smc=hero?.querySelector('img.sky.smc'),expand=hero?.querySelector('[data-openimage]'),viewer=document.getElementById('viewer');
if(!smc||!expand||!viewer||!window.ResizeObserver||!window.PointerEvent||!window.AbortController)return;
const asset=name=>new URL(name,smc.src).href;
const en=document.documentElement.lang==='en',tr=(ja,eng)=>en?eng:ja;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:700px)'),narrow=matchMedia('(max-width:890px)');
const caption=[
 ['',''],
 [tr('セファイドの固有運動','Cepheid proper motions'),tr('長押しで最大500万年先まで進み、離すと元に戻ります。小マゼラン銀河全体の運動を差し引き、各星の運動を直線で延ばしています。','Press and hold to advance up to 5 million years. Release to rewind. The dots follow straight lines at their measured proper motions relative to the Small Magellanic Cloud.')],
 [tr('セファイドまでの距離','Cepheid distances'),tr('ドラッグして視点を変えられます。緑の星は手前に、赤紫の星は奥にあります。星ごとに求めた距離を使い、視点を動かしたときの見え方の違いを強調しています。','Drag to change the viewpoint. Green Cepheids are nearer to us and magenta ones are farther away. The effect uses the individual distances and exaggerates the shift in perspective.')],
 [tr('古典的セファイド 4,105個','4,105 classical Cepheids'),tr('写真の範囲から視野を広げて、距離で色分けした星とその固有運動を示します。緑は手前、赤紫は奥の星です。最後の論文図では投影法と矢印の縮尺が変わります。','The view widens to include the whole sample. Arrows trace internal proper motions. Green marks nearer stars and magenta marks more distant ones. The published figure uses a different projection and arrow scale.')]
];
const modes=[tr('写真','Photo'),tr('固有運動','Motion'),tr('奥行き','Depth'),tr('観測モード','Observe')];
const stages=[tr('写真','Photo'),tr('星の分布','Stars'),tr('矢印','Vectors'),tr('論文図','Fig. 2')];
const make=(tag,cls,parent,txt)=>{const el=document.createElement(tag);el.className=cls;if(txt!=null)el.textContent=txt;parent.append(el);return el};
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
  let left=Infinity,right=-Infinity,upper=Infinity,lower=-Infinity;
  for(let i=0;i<stars.length;i++){
    const [u,v,d,dx,dy]=stars[i],a=u*2288,b=v*1664;
    left=Math.min(left,a);right=Math.max(right,a);
    upper=Math.min(upper,b);lower=Math.max(lower,b);
    const p={a,b,dx,dy,z:62/d-1,mag:Math.hypot(dx,dy),x:0,y:0};
    tiers[i%5].push(p);
    layers[Math.min(8,Math.max(0,Math.round((d-62)/3)+4))].push(p);
    if(i%53===5)bright.push(p);
  }
  const cx=(left+right)/2,cy=(upper+lower)/2;
  const fw=Math.max(1,right-left),fh=Math.max(1,lower-upper);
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
  function arrows(group,factor,color,alpha,width){
    g.globalAlpha=alpha;g.lineWidth=width;g.strokeStyle=color;g.beginPath();
    for(const p of group){
      const dx=p.dx*factor,dy=p.dy*factor,m=p.mag*factor;
      if(m<.45)continue;
      const u=p.x+dx,v=p.y+dy;
      g.moveTo(p.x,p.y);g.lineTo(u,v);
      if(m<2.9)continue;
      const q=Math.min(.34,3.3/m);
      g.lineTo(u-q*(dx+.47*dy),v-q*(dy-.47*dx));
      g.moveTo(u,v);g.lineTo(u-q*(dx-.47*dy),v-q*(dy+.47*dx));
    }
    g.stroke();
  }
  return function draw({w,h,ox,oy,scale,mode,time=0,x=0,y=0,phase=0,top=0,bottom=0,pinned=false}){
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
    const plot=mode===10;
    const fade=plot?smooth(phase/.46)*(1-smooth(phase-2)):pinned?1:smooth(Math.hypot(x,y)/.25);
    if(!fade)return;
    const side=Math.min(w,h),amp=plot?0:side*.97;
    const vect=plot?smooth((phase-1.14)/.86):0;
    if(plot){
      const zoom=smooth((phase-.14)/.86),height=Math.max(1,h-top-bottom);
      const fit=.89*Math.min(w/fw,height/fh);
      scale+=(fit-scale)*zoom;
      ox+=(w*.5-fit*cx-ox)*zoom;oy+=(top+height*.5-fit*cy-oy)*zoom;
    }
    const radius=Math.min(1.52,Math.max(.82,side/380));
    for(let k=8;k>=0;k--){
      const layer=layers[k],edge=Math.abs(k-4);
      for(const p of layer){
        p.x=ox+scale*p.a+amp*x*p.z;p.y=oy+scale*p.b+amp*y*p.z;
      }
      const size=plot?radius*(.68+.079*edge)*(1-.36*vect):radius*(1+.06*(4-k));
      const alpha=fade*(.66+.074*edge)*(1-.42*vect);
      dots(layer,size,depth[k],alpha,w,h);
      if(vect>0)arrows(layer,scale*4.2*vect,depth[k],fade*vect*(.41+.11*edge),Math.max(.63,Math.min(1,w/800)));
    }
  };
}

const hit=make('div','smc-hit',hero);
hit.setAttribute('aria-hidden','true');
let panorama,expanded=null,fromGesture=false;
function observe(){
 if(!onSMC())return;
 if(viewer.open){expanded?.select(10);return}
 fromGesture=true;
 try{expand.click()}finally{fromGesture=false}
}

function bindSurface(surface,img,ui){
 const full=!!ui,abort=new AbortController(),signal=abort.signal;
 const on=(el,type,cb,options={})=>el.addEventListener(type,cb,{...options,signal});
 const layer=make('div','smc-layer',full?surface:smc.parentElement);
 layer.setAttribute('aria-hidden','true');
 const dim=make('div','smc-dim',layer),canvas=make('canvas','',layer),badge=make('div','smc-chip',surface);
 badge.hidden=true;badge.setAttribute('aria-hidden','true');
 let frame,draw,raf=0,prev=0,mode=0,run=false,elapsed=0,time=0,phase=0,aim=0,stage=-1,stale=true;
 let x=0,y=0,tx=0,ty=0,pointer=null,tap=null,hold=false,holdDelay=0,idle=0,tilted=false,base=null,sensorTimer=0,sequence=0,chipType=-1;
 let count,progress;
 function measure(){
   const r=img.getBoundingClientRect(),css=getComputedStyle(img);
   const w=r.width,h=r.height;
   const scale=(full?Math.min:Math.max)(w/2288,h/1664);
   const [px,py]=css.objectPosition.split(' ').map(v=>parseFloat(v)*.01);
   frame={w,h,ox:(w-2288*scale)*px,oy:(h-1664*scale)*py,scale,top:full&&narrow.matches?45:10,bottom:full?57:0};
   if(!full){
     const b=hero.getBoundingClientRect(),bar=document.querySelector('header').getBoundingClientRect().height;
     const content=hero.querySelector('.lead h1').getBoundingClientRect(),controls=hero.querySelector('.sky-line').getBoundingClientRect();
     const left=r.x-b.x,top=r.y-b.y;
     layer.style.cssText='left:'+left+'px;top:'+top+'px;width:'+w+'px;height:'+h+'px';
     layer.style.maskImage=css.maskImage||css.webkitMaskImage;layer.style.maskComposite=css.maskComposite||'add';
     if(!layer.style.maskImage)layer.style.webkitMaskImage=css.webkitMaskImage;
     const l=mobile.matches?0:Math.max(content.right-b.left+10,left+w*.17);
     const k=Math.max(bar,top),bottom=Math.min(top+h,controls.top-b.y-5);
     const right=Math.min(b.width,left+w);
     surface.style.cssText='left:'+l+'px;top:'+k+'px;width:'+Math.max(0,right-l)+'px;height:'+Math.max(0,bottom-k)+'px';
     badge.style.top=mobile.matches?'14px':'24px';badge.style.right=mobile.matches?'5%':'9%';
   }
   stale=false;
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
     progress.textContent=run?elapsed>5340?'↶':'→':hold?'→':'↶';
   }else if(type===-2)badge.textContent=txt;
   badge.hidden=type===0;
 }
 function paint(){
   if(stale)measure();
   if(!frame.w||!frame.h)return;
   const moving=mode===8||mode===9;
   if(mode===0){layer.hidden=true;message(0);return}
   if(!draw)return;
   layer.hidden=false;
   const strength=mode===8?smooth(time/.72):mode===9?(full?1:smooth(Math.hypot(x,y)/.38)):smooth(phase);
   dim.style.opacity=String(strength*(moving?.68:1));
   if(full){
     ui.paper.style.opacity=mode===10?String(smooth(phase-2)):'0';
     ui.paper.setAttribute('aria-hidden',String(mode!==10||phase<2.5));
   }
   draw({...frame,mode,time,x,y,phase,pinned:full&&mode===9});
   message(moving&&strength>.008?mode:0);
 }
 function schedule(){if(!raf&&!signal.aborted&&!document.hidden)raf=requestAnimationFrame(tick)}
 function tick(now){
   raf=0;
   const dt=prev?Math.min(70,now-prev):16;prev=now;
   let next=false;
   if(run)elapsed+=dt;
   if(mode===8){
     if(run){
       time=5*smooth(elapsed/4800)*(1-smooth((elapsed-5340)/1980));
       if(elapsed>=7320)run=false;
     }else time=hold?Math.min(5,time+dt/940):Math.max(0,time-dt/360);
     if(!time&&!run&&!hold){clear();return}
     next=run||(!hold&&time>0)||(hold&&time<5);
   }
   if(mode===9){
     if(run){
       const f=Math.min(1,elapsed/7100);
       tx=.95*Math.sin(2*Math.PI*f);ty=.62*Math.sin(4*Math.PI*f);
       if(f>=1){run=false;tx=ty=0}
     }
     const a=1-Math.exp(-dt/110);
     x+=(tx-x)*a;y+=(ty-y)*a;
     next=run||Math.abs(x-tx)+Math.abs(y-ty)>.0006;
     if(!next&&!tx&&!ty&&!tilted&&!pointer&&!full){clear();return}
   }
   if(mode===10){
     if(run){
       phase=smooth((elapsed-570)/1650)+smooth((elapsed-3110)/1780)+smooth((elapsed-6210)/1460);
       const step=Math.round(phase);if(step!==stage){stage=step;ui.highlight(step)}
       if(elapsed>=7670){phase=aim=3;run=false}
     }else phase+=Math.sign(aim-phase)*Math.min(Math.abs(aim-phase),dt/500);
     next=run||phase!==aim;
   }
   paint();
   if(next)schedule();else prev=0;
 }
 function stopTilt(){
   tilted=false;base=null;clearTimeout(sensorTimer);
   window.removeEventListener('deviceorientation',orient);
   if(full)ui.tiltLabel(false);
 }
 function clear(){
   sequence++;clearTimeout(idle);clearTimeout(holdDelay);stopTilt();
   cancelAnimationFrame(raf);raf=prev=mode=elapsed=phase=aim=x=y=tx=ty=time=0;
   run=hold=false;stage=-1;
   layer.hidden=true;message(0);
   if(full){ui.paper.style.opacity='0';ui.paper.setAttribute('aria-hidden','true');ui.show(0)}
 }
 function cancel(){
   pointer=tap=null;clear();
 }
 function begin(m,automatic=false){
   if(mode!==m||automatic)clear();
   mode=m;run=automatic;elapsed=0;
   if(full){ui.show(mode);if(m===10){stage=0;ui.highlight(0)}}
   if(data){if(!draw)draw=makeStarRenderer(canvas,data);schedule();return}
   const id=++sequence;
   const timer=setTimeout(()=>{if(id===sequence)message(-2,tr('観測データを読込中','Loading measurements…'))},220);
   loadStars().then(stars=>{
     clearTimeout(timer);
     if(signal.aborted||id!==sequence)return;
     if(!stars){
       clear();message(-2,tr('データを読み込めませんでした','Data unavailable'));
       idle=setTimeout(clear,2400);return;
     }
     if(!draw)draw=makeStarRenderer(canvas,stars);
     schedule();
   });
 }
 function select(m){
   pointer=tap=null;
   if(!m){clear();return}
   begin(m,true);
 }
 function orient(e){
   if(!tilted||e.beta==null||e.gamma==null)return;
   if(!base){base=[e.beta,e.gamma];clearTimeout(sensorTimer)}
   const a=(screen.orientation?.angle||0)*Math.PI/180,b=e.beta-base[0],c=e.gamma-base[1];
   tx=clamp((c*Math.cos(a)+b*Math.sin(a))/15,-1);ty=clamp((b*Math.cos(a)-c*Math.sin(a))/15,-1);
   if(draw)schedule();
 }
 if(full){
   ui.modes.forEach((btn,i)=>on(btn,'click',()=>select(i?7+i:0)));
   ui.steps.forEach((btn,i)=>on(btn,'click',()=>{
     if(mode!==10)return;
     run=false;aim=stage=i;ui.highlight(i);
     if(reduced.matches)phase=i;
     if(draw)schedule();
   }));
   const unavailable=()=>{if(!signal.aborted&&mode===9){stopTilt();ui.unavailable()}};
   on(ui.tilt,'click',async()=>{
     if(tilted){stopTilt();tx=ty=0;schedule();return}
     const id=sequence;
     try{
       if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){unavailable();return}
       if(signal.aborted||mode!==9||sequence!==id)return;
       run=false;tilted=true;ui.tiltLabel(true);tx=ty=0;
       on(window,'deviceorientation',orient);
       sensorTimer=setTimeout(unavailable,2300);schedule();
     }catch{unavailable()}
   });
 }
 function move(e){
   if(e.target.closest('button,.smc-steps')||!e.isPrimary||tilted||mode===10||hold)return;
   if(pointer){
     if(e.pointerId!==pointer.id)return;
     if(!pointer.moved&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<9)return;
     pointer.moved=true;clearTimeout(holdDelay);
   }else if(e.pointerType!=='mouse'||reduced.matches||e.buttons||((full||run)&&mode!==9))return;
   const r=surface.getBoundingClientRect();
   if(!pointer&&(!e.movementX&&!e.movementY))return;
   if(mode===8&&time>0&&!pointer)return;
   if(mode!==9)begin(9);
   run=false;
   tx=clamp(2*(e.clientX-r.left)/r.width-1,-1);ty=clamp(2*(e.clientY-r.top)/r.height-1,-1);
   if(draw)schedule();
   clearTimeout(idle);
   if(!pointer&&!full)idle=setTimeout(relax,1620);
 }
 function relax(){if(!pointer&&mode===9&&!run&&!tilted){tx=ty=0;if(draw)schedule()}}
 function down(e){
   if(e.button!==0||!e.isPrimary||e.target.closest('button,.smc-steps'))return;
   if(!full&&(!onSMC()||viewer.open))return;
   const p=pointer={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),moved:false};
   clearTimeout(idle);clearTimeout(holdDelay);
   try{surface.setPointerCapture(e.pointerId)}catch{}
   loadStars();
   if(mode!==10)holdDelay=setTimeout(()=>{
     if(pointer!==p||p.moved)return;
     if(mode!==8)begin(8);else run=false;
     tap=null;hold=true;if(draw)schedule();
   },275);
 }
 function up(e){
   if(!pointer||e.pointerId!==pointer.id)return;
   clearTimeout(holdDelay);
   const p=pointer;pointer=null;
   if(hold){hold=false;tap=null;if(draw)schedule();return}
   const now=performance.now();
   if(e.type==='pointerup'&&!p.moved&&now-p.at<300){
     if(tap&&now-tap.at<400&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<28){
       tap=null;
       if(mode===10&&phase>=2.75)clear();else observe();
       return;
     }
     tap={x:e.clientX,y:e.clientY,at:now};
   }else tap=null;
   relax();
 }
 on(surface,'contextmenu',e=>{if(!e.target.closest('button'))e.preventDefault()});
 on(surface,'pointerdown',down);
 on(surface,'pointermove',move);
 on(surface,'pointerleave',relax);
 for(const name of ['pointercancel','lostpointercapture','pointerup'])on(surface,name,up);
 on(window,'blur',()=>{if(pointer||!full)cancel()});
 on(document,'visibilitychange',()=>{if(document.hidden)cancel()});
 on(reduced,'change',cancel);
 const resize=()=>{stale=true;if(!full)measure();if(draw&&mode)schedule()};
 const ro=new ResizeObserver(resize);
 ro.observe(img);ro.observe(full?surface:hero);
 if(!full){ro.observe(hero.querySelector('.lead h1'));ro.observe(hero.querySelector('.sky-line'))}
 on(window,'resize',resize,{passive:true});
 if(!full&&document.fonts)document.fonts.ready.then(resize);
 measure();layer.hidden=true;
 return {select,cancel,destroy(){cancel();ro.disconnect();abort.abort();layer.remove();badge.remove()}};
}

function makePanel(fig){
 const img=fig.querySelector('img'),cap=fig.querySelector('figcaption');
 const deck=make('div','smc-deck',fig);fig.prepend(deck);
 const surface=make('div','smc-screen',deck);surface.append(img);
 img.draggable=false;
 const paper=make('img','smc-paper',surface);
 paper.alt=tr('セファイドの距離と内部固有運動。Nakano & Tachihara (2025) 図2','Cepheid distances and internal proper motions. Nakano & Tachihara (2025), Figure 2');
 paper.draggable=false;paper.setAttribute('aria-hidden','true');
 const tilt=make('button','smc-tilt',surface);tilt.type='button';tilt.hidden=true;
 const help=make('p','wavelength',cap),description=make('p','smc-detail',cap);
 const source=make('small','credit smc-citation',cap);
 const credit=cap.querySelector('.credit:not(.smc-citation)');
 const explain=Array.from(cap.querySelectorAll('p:not(.smc-detail)')).filter(p=>p!==help);
 const cite=make('a','',source,'Nakano & Tachihara (2025), ApJL 985, L5');
 cite.href='https://doi.org/10.3847/2041-8213/adce0b';cite.target='_blank';cite.rel='noopener noreferrer';
 source.append(' · ');const cc=make('a','',source,'CC BY 4.0');cc.href='https://creativecommons.org/licenses/by/4.0/';cc.target='_blank';cc.rel='noopener noreferrer';
 source.append(document.createElement('br'),tr('表1の座標・距離・固有運動を可視化。観測モードの最後に図2を表示。','Positions, distances and motions from Table 1. The sequence ends with Figure 2.'));
 cap.append(credit);
 function menu(parent,items,cls,label){
   const group=make('div',cls,parent);group.setAttribute('role','group');group.setAttribute('aria-label',label);
   const buttons=items.map(txt=>{const b=make('button','',group,txt);b.type='button';return b});
   return {group,buttons};
 }
 const main=menu(deck,modes,'smc-picks',tr('写真とセファイドの観測データ','SMC photograph and Cepheid data'));
 const steps=menu(surface,stages,'smc-steps',tr('観測モードの表示段階','Observation sequence'));
 const tiltAvailable='DeviceOrientationEvent' in window&&navigator.maxTouchPoints>0&&window.isSecureContext;
 const tiltLabel=active=>{tilt.textContent=active?tr('傾きをオフ','Stop tilt'):tr('傾きで操作','Use tilt');tilt.setAttribute('aria-pressed',String(active))};
 const highlight=i=>steps.buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 const show=m=>{
   const k=m?m-7:0;
   main.buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
   steps.group.hidden=m!==10;
   if(m===10&&!paper.hasAttribute('src'))paper.src=asset('CEP_inPM_ex_v2.png');
   tilt.hidden=!(m===9&&tiltAvailable);
   help.hidden=description.hidden=source.hidden=!m;
   for(const el of explain)el.hidden=!!m;
   help.textContent=caption[k][0];description.textContent=caption[k][1];
   surface.classList.toggle('smc-plot',m===10);
 };
 const unavailable=()=>{help.textContent=tr('傾きが取得できません。ドラッグで操作できます。','Tilt unavailable. Drag to change the viewpoint.')};
 show(0);tiltLabel(false);fig.classList.add('smc-view');
 return bindSurface(surface,img,{modes:main.buttons,steps:steps.buttons,paper,tilt,tiltLabel,highlight,show,unavailable});
}

panorama=bindSurface(hit,smc,null);
const sync=()=>{hit.hidden=!onSMC();panorama.cancel()};
sync();
new MutationObserver(sync).observe(smc,{attributes:true,attributeFilter:['class']});
expand.addEventListener('click',()=>{
 panorama.cancel();
 const fig=viewer.querySelector('.cloud-view:not(.lmc-view)');
 if(!viewer.open||!onSMC()||!fig)return;
 expanded?.destroy();
 expanded=makePanel(fig);
 viewer.scrollTop=0;
 if(fromGesture)expanded.select(10);
});
viewer.addEventListener('close',()=>{expanded?.destroy();expanded=null});
window.addEventListener('pagehide',()=>{panorama.cancel();expanded?.cancel()});
window.addEventListener('pageshow',sync);
})();
