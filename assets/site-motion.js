(() => {
'use strict';
const normal=document.createElement('template'),compact=document.createElement('template');
normal.innerHTML='<svg aria-hidden="true" class="a2" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg"><path class="wingL" fill="#f3f7ff" d="M388 196 373 260H245Q176 260 141.5 288.0Q107 316 107 404V596Q107 684 141.5 712.0Q176 740 245 740H373L388 804H245Q35 804 35 596V404Q35 196 245 196Z"/><path class="wingR" fill="#f3f7ff" d="M612 804 627 740H755Q824 740 858.5 712.0Q893 684 893 596V404Q893 316 858.5 288.0Q824 260 755 260H627L612 196H755Q965 196 965 404V596Q965 804 755 804Z"/><path class="spark" fill="#93d4ff" d="M500 12Q513 106 523.5 173.0Q534 240 544.0 285.0Q554 330 565.0 358.5Q576 387 590 405Q610 430 636.5 446.0Q663 462 698.0 474.5Q733 487 778 500Q733 513 698.0 525.0Q663 537 636.5 553.5Q610 570 590 595Q576 613 565.0 641.5Q554 670 544.0 715.0Q534 760 523.5 827.0Q513 894 500 988Q487 894 476.5 827.0Q466 760 456.0 715.0Q446 670 435.0 641.5Q424 613 410 595Q390 570 363.5 553.5Q337 537 302.0 525.0Q267 513 222 500Q267 487 302.0 474.5Q337 462 363.5 446.0Q390 430 410 405Q424 387 435.0 358.5Q446 330 456.0 285.0Q466 240 476.5 173.0Q487 106 500 12Z"/></svg>';
compact.innerHTML='<svg aria-hidden="true" class="a2" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg"><path class="wingL" fill="#f3f7ff" d="M375 190 361 256H237Q190 256 162.5 267.5Q135 279 120.0 313.5Q105 348 105 401V599Q105 652 120.0 686.5Q135 721 162.5 732.5Q190 744 237 744H361L375 810H237Q133 810 81.5 757.5Q30 705 30 599V401Q30 295 81.5 242.5Q133 190 237 190Z"/><path class="wingR" fill="#f3f7ff" d="M625 810 639 744H763Q810 744 837.5 732.5Q865 721 880.0 686.5Q895 652 895 599V401Q895 348 880.0 313.5Q865 279 837.5 267.5Q810 256 763 256H639L625 190H763Q867 190 918.5 242.5Q970 295 970 401V599Q970 705 918.5 757.5Q867 810 763 810Z"/><path class="spark" fill="#93d4ff" d="M491 16H509Q521 107 531.0 172.5Q541 238 550.5 283.5Q560 329 570.5 358.0Q581 387 594 405Q614 431 637.0 447.0Q660 463 691.0 474.5Q722 486 764 500Q722 513 691.0 525.0Q660 537 637.0 553.0Q614 569 594 595Q581 613 570.5 642.0Q560 671 550.5 716.5Q541 762 531.0 827.5Q521 893 509 984H491Q479 893 469.0 827.5Q459 762 449.5 716.5Q440 671 430.0 642.0Q420 613 406 595Q387 569 363.5 553.0Q340 537 309.5 525.0Q279 513 236 500Q279 486 309.5 474.5Q340 463 363.5 447.0Q387 431 406 405Q420 387 430.0 358.0Q440 329 449.5 283.5Q459 238 469.0 172.5Q479 107 491 16Z"/></svg>';
const ctx=Object.freeze({
  logo(small=false){return (small===true?compact:normal).content.firstElementChild.cloneNode(true)}
});
window.A2Motion=ctx;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:700px)');
const silent=()=>document.hidden||reduce.matches;
const controllers=[];
const reset=()=>controllers.forEach(c=>c.reset());
window.addEventListener('pagehide',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
reduce.addEventListener('change',reset);
mobile.addEventListener('change',reset);
function pilotClock(){
 let raf=0;
 const halt=()=>{cancelAnimationFrame(raf);raf=0};
 function run(duration,paint,done){
   halt();let start=null;
   function draw(now){
     if(start===null)start=now;
     const t=Math.min(1,(now-start)/duration);paint(t);
     if(t<1)raf=requestAnimationFrame(draw);else{raf=0;done?.()}
   }
   paint(0);raf=requestAnimationFrame(draw);
 }
 return {run,halt};
}
function part(x,a=0,b=1){return Math.min(1,Math.max(0,(x-a)/(b-a)))}
function smooth(x,a=0,b=1){x=part(x,a,b);return x*x*(3-2*x)}
function sine(x){return Math.sin(Math.PI*x)}
function mixed(a,b,u){return a+(b-a)*u}
function xy(host,el){
 const a=host.getBoundingClientRect(),b=el.getBoundingClientRect();
 // Rotation changes the bounding box, not the scale of a star in flight.
 const width=el.classList.contains('motionStar')?parseFloat(el.style.width):b.width;
 return [b.left-a.left+b.width/2,b.top-a.top+b.height/2,width||b.width]
}
function singleStar(ctx){
 const star=ctx.logo(mobile.matches);star.querySelector('.wingL').remove();star.querySelector('.wingR').remove();return star
}
function arcTrail(host,ctx){
 const tail=Array.from({length:36},()=>{let el=document.createElement('span');el.className='streak';host.append(el);el.hidden=true;return el});
 const node=singleStar(ctx);node.classList.add('motionStar');host.append(node);node.style.display='none';
 const clear=()=>{for(const d of tail)d.hidden=true;node.style.display='none'};
 function move(path,t,sz,deg,alpha=1,len=.29){
   const [x,y]=path(t);
   node.style.cssText='display:block;width:'+sz+'px;height:'+sz+'px;opacity:'+alpha+';transform:translate('+(x-sz/2)+'px,'+(y-sz/2)+'px) rotate('+deg+'deg)';
   let u=x,v=y;
   tail.forEach((d,i)=>{
     const w=(i+1)/tail.length, [a,b]=path(Math.max(0,t-w*len)),dx=u-a,dy=v-b,q=Math.hypot(dx,dy);
     d.hidden=q<.09;
     if(!d.hidden){d.style.opacity=alpha*(1-w)**1.45;d.style.transform='translate('+a+'px,'+(b-1)+'px) rotate('+Math.atan2(dy,dx)+'rad) scale('+(q+.68)+','+(1.22-w)+')'}
     u=a;v=b;
   })
 }
 return {clear,move,node}
}
function catchStar(el,dir){
 if(!el.animate)return;
 el.getAnimations().forEach(a=>a.cancel());
 const pivot=el.classList.contains('a2-address')?dir:0;
 const tr=(x,y)=>'scale('+x+','+y+') translateY('+pivot*(1-y)*17+'%)';
 el.animate([{transform:tr(1,1)},{transform:tr(1.25,.68),offset:.15},{transform:tr(.89,1.16),offset:.38},{transform:tr(1.065,.93),offset:.63},{transform:tr(.98,1.035),offset:.8},{transform:tr(1,1)}],{duration:545,easing:'ease-out'})
}

function layer(parent=document.body){
  const box=document.createElement('div');
  box.className='a2-flight';
  box.setAttribute('aria-hidden','true');
  if(parent!==document.body)box.setAttribute('popover','manual');
  parent.append(box);
  if(parent!==document.body){
    try{box.showPopover()}catch{box.remove();return null}
  }
  const trail=arcTrail(box,ctx);
  return {box,trail,remove(){box.remove()}}
}
const hold=m=>document.dispatchEvent(new CustomEvent('a2:hold',{detail:m}));
const release=m=>document.dispatchEvent(new CustomEvent('a2:release',{detail:m}));

// Carry only the current star's normalized position and size across the
// navigation. Consume the fragment before site.js reads the section anchor.
const tripMs=4530;
const incoming=(()=>{
 if(!/^\/(?:ja\/)?$/.test(location.pathname))return;
 const token=/^#a2-return\.(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(location.hash);
 if(!token)return;
 try{history.replaceState(history.state,'',location.pathname+location.search)}catch{return}
 const start=token.slice(1).map(n=>Number(n)/1000);
 if(start.every(n=>n<=1)&&start[2]>0&&!silent())return start;
})();
function returningStar(air,start,t,head){
 const w=air.box.clientWidth,h=air.box.clientHeight;
 const [x,y,m]=head?xy(air.box,head):[0,0,mobile.matches?30:38];
 const off=w+2*m,u=part(t,0,.207),v=part(t,.305,.627);
 function path(a){
   if(a<.207){
     const f=part(a,0,.207),d=f*f*f;
     return [mixed(start[0]*w,off,d)-.08*w*sine(f),mixed(start[1]*h,h*.25,d)+.105*h*sine(f)];
   }
   if(a<.305)return [off,.25*h];
   if(a<.627){
     const f=part(a,.305,.627),g=1-f;
     return [off*g*g*g+3*w*(.955*g+.52*f)*g*f+x*f*f*f,h*(.25*g*g*g+3*(.963*g+.157*f)*g*f)+y*f*f*f];
   }
   if(a<.712){
     const f=part(a,.627,.712),d=f*(2-f);
     return [mixed(x,-1.48*m,d),mixed(y,y*.46,d)];
   }
   const f=part(a,.712,.912);
   return [mixed(-1.48*m,x,f*f*(2-f)),y*(.46+.54*f)+1.55*m*sine(f)*sine(f)];
 }
 const width=t<.207?mixed(start[2]*w,m*.47,u*u):t<.627?m*(.47+.53*v+.96*sine(v)):m*(1+.37*sine(part(t,.712,.912)));
 const spin=360*(smooth(t,0,.207)+smooth(t,.305,.627)+smooth(t,.712,.912));
 const len=t<.305?.064*smooth(t,0,.095):t<.712?.091*smooth(t,.305,.396):.055*(1-smooth(t,.817,.912));
 air.trail.move(path,t,width,spin,1,len);
}

function registerBrand(head,foot){
 const clock=pilotClock();
 let below=false,flight=null,hero=null,pending=0;
 const hidden=(m,flag)=>m.classList.toggle('a2-away',flag);
 function endSky(){
   if(!hero)return;
   clock.halt();hero.remove();hero=null;
   for(const p of head.querySelectorAll('.sn-face path')){
     p.removeAttribute('transform');p.style.removeProperty('filter');
   }
   head.classList.remove('a2-swapping');
   release(head);
 }
 function settle(){
   clock.halt();
   flight?.remove();flight=null;
   hidden(head,below);hidden(foot,!below);
   release(below?foot:head);
   hold(below?head:foot);
 }
 function arrive(){
   // Preserve the entire inbound arc, even on a slow connection.
   const start=Math.min(.305,performance.now()/tripMs);
   hold(head);hidden(head,true);
   flight=layer();
   clock.run((.912-start)*tripMs,t=>returningStar(flight,incoming,mixed(start,.912,t),head),
     ()=>{settle();catchStar(head,-1)});
 }
 function transfer(down){
   if(below===down)return;
   endSky();
   below=down;
   const start=down?head:foot,dest=down?foot:head;
   const from=flight?.trail.node??start;
   const next=layer();
   const [x,sourceY,w]=xy(next.box,from);
   const y=Math.min(sourceY,next.box.clientHeight+8);
   flight?.remove();flight=next;
   hold(head);hold(foot);hidden(head,true);hidden(foot,true);
   clock.run(1360,t=>{
     const [ex,ey,ew]=xy(next.box,dest);
     const wide=next.box.clientWidth,high=next.box.clientHeight;
     const reach=Math.max(0,Math.min(.63*wide,wide-Math.max(x,ex)-w,high*1.05));
     const path=u=>[mixed(x,ex,u)+reach*sine(u)*(.93+.07*Math.cos(Math.PI*u)),mixed(y,ey,smooth(u))+(down?-1:1)*.024*high*Math.sin(2*Math.PI*u)];
     const u=t<.14?.057*smooth(t,0,.14):.057+.943*(.36*part(t,.14,1)+.64*smooth(t,.14,1));
     next.trail.move(path,u,mixed(w,ew,u)*(1+.5*sine(u)-.16*sine(part(t,0,.15))),360*smooth(u)*(down?1:-1),1,Math.min(.29,2*(1-u)+.024));
   },()=>{settle();catchStar(dest,down?1:-1)})
 }
 function update(){
   pending=0;
   if(silent())return;
   const rect=foot.getBoundingClientRect(),h=window.innerHeight;
   if(!below&&rect.bottom<h-16&&rect.top>head.getBoundingClientRect().bottom+4)transfer(true);
   else if(below&&(rect.top>=h-3||rect.bottom<0))transfer(false);
 }
 const enqueue=()=>{if(!pending&&!silent())pending=requestAnimationFrame(update)};
 function reset(){
   cancelAnimationFrame(pending);pending=0;
   endSky();clock.halt();flight?.remove();flight=null;below=false;
   for(const el of [head,foot]){hidden(el,false);release(el)}
   if(!reduce.matches){hidden(foot,true);hold(foot);enqueue()}
 }
 function switchCloud(v){
   if(silent()||below||flight)return;
   endSky();
   hold(head);
   const face=head.querySelector('.sn-face');
   const logo=ctx.logo(mobile.matches);
   const [l,r,s]=face?face.querySelectorAll('path'):logo.children;
   const flipped=head.classList.contains('star-turned')&&face?-1:1;
   const companion=face?logo.querySelector('.spark'):s.cloneNode(true);
   companion.setAttribute('fill','#ffd6a0');companion.setAttribute('opacity','0');
   if(face)logo.replaceChildren(companion);else logo.append(companion);
   const halo=document.createElement('span');halo.className='a2-halo';
   hero=document.createElement('span');hero.className='a2-cloud';hero.append(halo,logo);
   if(!face)head.classList.add('a2-swapping');
   head.append(hero);
   const warp=(target,x,y,sx,sy,angle)=>target.setAttribute('transform','translate('+(500+x)+' '+(500+y)+') rotate('+angle+') scale('+sx+' '+sy+') translate(-500 -500)');

   const dir=v?1:-1;
   clock.run(3680,t=>{
     const k=smooth(t,.08,.38)*(1-smooth(t,.55,.86));
     const a=(.21+1.91*smooth(t,.11,.86))*Math.PI*dir;
     const pull=smooth(t,.12,.35)*(1-smooth(t,.35,.54))+.98*smooth(t,.5,.69)*(1-smooth(t,.69,.87));
     const recoil=.15*sine(part(t,.83,.99))*Math.sin(2*Math.PI*part(t,.83,.99));
     const dx=k*(185+480*pull)*Math.cos(a),dy=k*(174+235*pull)*Math.sin(a);
     const deform=pull+.21*k-recoil;
     const shock=Math.exp(-(((t-.855)/.039)**2));
     const size=1-.33*k+.14*shock,otherSize=.47*k;
     warp(s,-dx*.34*flipped,-dy*.36*flipped,size,size*(1-.25*pull),-dir*19*k*Math.cos(a));
     warp(companion,dx*.66,dy*.64,otherSize,otherSize,dir*360*smooth(t,.08,.86));
     companion.setAttribute('opacity',smooth(t,.09,.25)*(1-smooth(t,.735,.86)));
     for(const [i,p] of [l,r].entries()){
       const sign=i?1:-1;warp(p,sign*(162*deform+56*shock),sign*42*k*Math.sin(2*a),1+.125*deform,1-.23*deform+.11*shock,sign*14*deform*Math.sin(a));
     }
     halo.style.opacity=.45*k+shock;halo.style.transform='scale('+(1+k*.33+shock*.9)+')';
     s.style.filter='drop-shadow(0 0 '+Math.round(k*25+shock*50)+'px #9de5ff)';

   },endSky);
 }
 const tab=document.querySelector('.thumb[data-set="1"]');
 if(tab){
   let large=tab.getAttribute('aria-pressed')==='true';
   new MutationObserver(()=>{
     const state=tab.getAttribute('aria-pressed')==='true';
     if(state===large)return;
     large=state;switchCloud(state);
   }).observe(tab,{attributes:true,attributeFilter:['aria-pressed']});
 }
 window.addEventListener('scroll',enqueue,{passive:true});
 window.addEventListener('resize',enqueue,{passive:true});
 window.addEventListener('pageshow',enqueue);
 document.addEventListener('visibilitychange',enqueue);
 window.addEventListener('load',enqueue,{once:true});
 if(window.ResizeObserver)new ResizeObserver(enqueue).observe(document.body);
 if(!reduce.matches){hidden(foot,true);hold(foot);enqueue()}
 if(incoming&&!silent())arrive();
 return {reset}
}

function contactMotion(dialog){
 const row=dialog.querySelector('.mailrow'),slot=document.createElement('span');
 slot.className='a2-address';slot.setAttribute('aria-hidden','true');
 slot.append(singleStar(ctx));row.prepend(slot);
 const clock=pilotClock();
 let air=null,origin=null,flap=null,ticket=0;
 function reset(){
    cancelAnimationFrame(ticket);ticket=0;clock.halt();
    air?.remove();air=null;
    if(flap)flap.setAttribute('d','m3 6 9 7 9-7');
    origin=null;flap=null;slot.classList.remove('a2-inflight');
 }
 function openLid(q){if(flap)flap.setAttribute('d','M3 6 L12 '+(13-14.9*q)+' L21 6')}
 function hover(button,icon){
   if(silent()||!icon||dialog.open||origin===button)return;
   reset();origin=button;flap=icon.querySelector('path');air=layer();
   const [x,y,w]=xy(air.box,icon);
   clock.run(1440,t=>{
     const k=smooth(t,0,.19)*(1-smooth(t,.79,1));
     openLid(k);
     const j=smooth(t,.13,.45)*(1-smooth(t,.45,.87));
     air.trail.move(u=>[x+w*.48*sine(u*2)*sine(u),y-w*1.7*sine(u)],part(t,.14,.89),w*(.1+1.08*j),180*k,j,.13);
   },reset);
 }
 function send(button,icon){
    if(silent()||dialog.open)return;
    let rect=(icon||button).getBoundingClientRect();
    if(air&&origin===button&&air.trail.node.getBoundingClientRect().width>10)rect=air.trail.node.getBoundingClientRect();
    const x=rect.x+(icon?rect.width/2:6),y=rect.y+rect.height/2;
    reset();
    origin=button;flap=icon?.querySelector('path');
    openLid(1);
    slot.classList.add('a2-inflight');
    ticket=requestAnimationFrame(()=>{
      if(!dialog.open||silent()){reset();return}
      air=layer(dialog);
      if(!air){reset();catchStar(slot,1);return}
      const h=window.innerHeight,w=window.innerWidth;
      clock.run(1480,t=>{
        const [ex,ey,ew]=xy(air.box,slot),sz=ew||23;
        const top=Math.max(28,Math.min(y,ey)-Math.min(210,h*.28));
        const path=u=>{const v=1-u;return [v*v*v*x+3*v*v*u*x+3*v*u*u*(w*.86)+u*u*u*ex,v*v*v*y+3*v*v*u*top+3*v*u*u*(top-25)+u*u*u*ey]};
        const u=smooth(t);
        air.trail.move(path,u,sz*(1+.65*sine(u)),360*u,1,.24*(1-smooth(t,.76,1)));
        openLid(1-smooth(t,.05,.45));
      },()=>{reset();catchStar(slot,1)});
    });
 }
 for(const button of document.querySelectorAll('[data-contact]')){
    const icon=button.querySelector('svg');
    button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover(button,icon)});
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))hover(button,icon)});
    button.addEventListener('click',e=>{if(e.isTrusted)send(button,icon)},{capture:true});
 }
 dialog.addEventListener('close',reset);
 return {reset}
}

function lostMotion(button){
 const clock=pilotClock(),m=ctx.logo(mobile.matches),spark=m.querySelector('.spark');
 button.querySelector('.lostO').replaceChildren(m);
 button.setAttribute('aria-label',document.documentElement.lang==='ja'?'404　星の動きを再生':'404 · Replay the returning star');
 let air;
 function reset(){clock.halt();air?.remove();air=null;spark.style.opacity='1'}
 function play(){
   reset();if(silent())return;
   spark.style.opacity='0';air=layer();
   clock.run(3320,t=>{
     const f=smooth(t,.374,1);if(!f)return;
     const [x,y,w]=xy(air.box,m),width=air.box.clientWidth,height=air.box.clientHeight;
     const path=u=>[mixed(width+w*.6,x,u)-.23*width*sine(u)*sine(u),mixed(.82*height,y,u)-Math.min(.52*height,y+.16*height)*sine(u)*(.36+.64*sine(u))];
     air.trail.move(path,f,w*(.18+.82*f+.12*sine(2*f)),-520*(1-f),1,.32*(1-smooth(f,.82,1)));
   },()=>{reset();catchStar(m,1)});
 }
 button.addEventListener('click',play);
 for(const link of document.querySelectorAll('.lostHome')){
   link.addEventListener('click',e=>{
     if(silent()||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||link.target)return;
     const next=layer();
     const source=air?.trail.node;
     const [x,y,size]=xy(next.box,source?.getBoundingClientRect().width?source:m);
     const w=next.box.clientWidth,h=next.box.clientHeight;
     if(!w||!h||!size){next.remove();return}
     const start=[x/w,y/h,size/w].map(n=>Math.round(part(n)*1000));
     if(!start[2]){next.remove();return}
     reset();air=next;spark.style.opacity='0';
     const origin=start.map(n=>n/1000);
     clock.run(.28*tripMs,t=>returningStar(next,origin,.28*t),()=>{next.remove();air=null});
     // Start navigating immediately. The home page finishes the escape if
     // it loads before the trailing edge has left the 404 page.
     e.preventDefault();
     location.assign(link.href+'#a2-return.'+start.join('.'));
   });
 }
 if(document.hidden)document.addEventListener('visibilitychange',play,{once:true});
 else play();
 return {reset}
}
function init(){
 const h=document.querySelector('header .brand .mark'),f=document.querySelector('footer .brand .mark');
 if(h&&f)controllers.push(registerBrand(h,f));
 const dialog=document.querySelector('#contact');
 if(dialog&&typeof dialog.showModal==='function')controllers.push(contactMotion(dialog));
 const lost=document.querySelector('.lostNum');
 if(lost)controllers.push(lostMotion(lost));
}
if(document.readyState==='loading'||document.readyState==='interactive')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();
