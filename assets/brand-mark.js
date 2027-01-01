(() => {
  'use strict';
  const marks = [...document.querySelectorAll('.brand .mark')];
  if (!marks.length) return;
  const motions = [
    {"stem": "snPulseAp", "ms": 1490, "extra": ""},
    {"stem": "snV1p", "ms": 1770, "extra": "01"},
    {"stem": "snV2p", "ms": 1760, "extra": "0101", "turnFrame": true, "turnStar": true},
    {"stem": "snV3p", "ms": 1850, "extra": "22222"},
    {"stem": "snV4p", "ms": 1500, "extra": "222222"},
    {"stem": "snV5p", "ms": 1910, "extra": "222222222222", "turnStar": true}
  ];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:700px)');
  const active = new Map();
  const held = new Set();
  // Keep all three original layers mounted. The font is only a fallback
  // when SVG is unavailable. Even the rare effects move the resting paths.
  const faces = new Map();
  const layers = mark => faces.get(mark)?.icon || mark;
  function mount(mark) {
    if (typeof window.A2Motion?.logo !== 'function') return;
    const source = window.A2Motion.logo(compact.matches);
    let icon = layers(mark);
    if (icon === mark) {
      icon = document.createElement('span');
      icon.className = 'sn-face';
      icon.append(...mark.children);
      mark.append(icon);
    }
    const paths = [...source.children];
    paths.forEach((path, i) => {
      const svg = source.cloneNode(false);
      path.setAttribute('fill','currentColor');
      svg.append(path);
      icon.children[i].replaceChildren(svg);
    });
    const [l,r,s] = paths;
    faces.set(mark,{icon,l,r,s,original:paths.map(p=>p.getAttribute('d'))});
  }
  marks.forEach(mount);
  const key = 'nakano-a2-order-v1';
  let order = [], last = -1;

  // Keep the shuffle across navigation in this tab. Storage may be disabled.
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    const valid = i => Number.isInteger(i) && i >= 0 && i < motions.length;
    if (saved && valid(saved.last) && Array.isArray(saved.order) &&
        saved.order.every(valid) && new Set([...saved.order, saved.last]).size === saved.order.length + 1) {
      ({ order, last } = saved);
    }
  } catch {}
  function next() {
    if (!order.length) {
      order = motions.map((_, i) => i);
      for (let i = order.length - 1; i > 0; --i) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      if (order[0] === last) {
        const j = 1 + Math.floor(Math.random() * (order.length - 1));
        [order[0], order[j]] = [order[j], order[0]];
      }
    }
    last = order.shift();
    try { sessionStorage.setItem(key, JSON.stringify({ order, last })); } catch {}
    return motions[last];
  }
  function stop(mark, finished = false) {
    const motion = active.get(mark);
    if (!motion) return;
    active.delete(mark);
    if (motion.board) {
      cancelAnimationFrame(motion.request);
      const {icon,l,r,s,original} = faces.get(mark);
      icon.removeAttribute('style');
      [l,r,s].forEach((p,i)=>{
        p.setAttribute('d',original[i]);
        p.removeAttribute('style');
        p.removeAttribute('transform');
      });
      motion.back.remove();
      motion.board.remove();
      mark.classList.remove('sn-special');
      return;
    }
    // Keep completed half turns on the same layers, also during the next motion.
    if (finished && motion.turnFrame) mark.classList.toggle('frame-turned');
    if (finished && motion.turnStar) mark.classList.toggle('star-turned');
    mark.querySelectorAll('.aux').forEach(node => node.remove());
    for (const part of layers(mark).children) part.style.removeProperty('animation');
  }
  function play(mark) {
    if (reduce.matches || held.has(mark) || active.has(mark) || document.hidden) return;
    // Each of five special effects gets one of 50 slots. The other 45
    // draw from the ordinary shuffle, without consuming a turn on a special.
    if (faces.has(mark)) {
      const draw = Math.floor(Math.random() * 50);
      if (draw < 5) {
        try {
          special(mark, draw);
          return;
        } catch {
          stop(mark);
        }
      }
    }
    const motion = next();
    active.set(mark, motion);
    const { stem, ms, extra } = motion;
    const face = layers(mark);
    for (const role of extra) {
      const trail = faces.has(mark) ? face.children[role].cloneNode(true) : document.createElement('i');
      trail.className = 'p' + role + ' aux';
      face.append(trail);
    }
    [...face.children].forEach((part, i) => {
      part.style.animation = stem + i + ' ' + ms + 'ms linear both';
    });
  }
  const reset = () => active.forEach((_, mark) => stop(mark));
  document.addEventListener('a2:hold', ({ detail: mark }) => {
    if (!marks.includes(mark)) return;
    held.add(mark);
    stop(mark);
  });
  document.addEventListener('a2:release', ({ detail: mark }) => held.delete(mark));
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  reduce.addEventListener('change', reset);
  compact.addEventListener('change', () => { reset(); marks.forEach(mount); });
  window.addEventListener('pagehide', () => { reset(); held.clear(); });
  window.addEventListener('pageshow', e => { if (e.persisted) play(marks[0]); });
  for (const mark of marks) {
    // All parts share one timeline. Only the first part signals completion.
    const onFinish = event => {
      const motion = active.get(mark);
      if (motion?.stem && event.target === layers(mark).firstElementChild && event.animationName === motion.stem + '0') {
        stop(mark, event.type === 'animationend');
      }
    };
    mark.addEventListener('animationend', onFinish);
    mark.addEventListener('animationcancel', onFinish);
    const link = mark.closest('a');
    link.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') play(mark); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(mark); });
  }
  // Only particles and secondary objects need temporary surfaces.
  function special(mark, index) {
    const face = faces.get(mark);
    const back = document.createElement('span'), board = document.createElement('span');
    back.className = 'sn-board sn-back';
    board.className = 'sn-board';
    const small = compact.matches;
    const state = { board, back, request: 0 };
    active.set(mark, state);
    mark.append(back,board);
    mark.classList.add('sn-special');
    let foreground = false;
    const cyan='#87d7ff',white='#fff9ed',gold='#ffc381',violet='#ad9aff';
    const {PI,sin,cos,exp,pow,abs,hypot,atan2}=Math,TAU=2*PI;
    const clamp=x=>Math.min(1,Math.max(0,x));
    const span=(t,a,b)=>clamp((t-a)/(b-a));
    const ease=x=>x*x*(3-2*x);
    const ramp=(t,a,b)=>ease(span(t,a,b));
    const windowed=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
    const bell=(x,w)=>exp(-((x/w)**2));
    const seed=(j,k)=>{const r=sin(37.42*j+k*19.23)*5393.434;return r-Math.floor(r)};
    function logo(){
      if (!foreground) { foreground=true; return face; }
      const icon=window.A2Motion.logo(small);board.appendChild(icon);
      return {icon,l:icon.querySelector('.wingL'),r:icon.querySelector('.wingR'),s:icon.querySelector('.spark')};
    }
    function star(color){
      const a=logo();a.l.remove();a.r.remove();a.s.style.fill=color;return a;
    }
    function light(type,color){
      const e=document.createElement('span');e.className='sn-'+type;e.style.color=color;(foreground?board:back).appendChild(e);return e;
    }
    function dots(n,palette){
      return Array.from({length:n},(_,i)=>{
        const node=light('point',palette[i%palette.length]);
        const u=seed(i+1,1),v=seed(i,2),w=seed(i,3);
        const sz=(.018+.023*w*w)+'em';node.style.width=sz;node.style.height=sz;
        return {node,i,u,v,w,a:i*2.399963};
      });
    }
    function pose(e,x,y,sx,sy,angle,opacity=1){
      const alpha=clamp(opacity);e.style.opacity=alpha;
      if(alpha<.001)return;
      e.style.transform='translate('+x*100+'%,'+y*100+'%) rotate('+angle+'rad) scale('+sx+','+sy+')';
    }
    function point(p,x,y,alpha,angle=0,length=1,scale=1){
      alpha*=1-ramp(abs(x),.65,.82);
      const e=p.node;e.style.opacity=clamp(alpha);
      if(alpha<.001)return;
      e.style.transform='translate('+x+'em,'+y+'em) rotate('+angle+'rad) scale('+length+','+scale+')';
    }
    function center(e,d,alpha){pose(e,0,0,d,d,0,alpha)}
    function part(p,x=0,y=0,sx=1,sy=1,angle=0,opacity=1){
      if(p===face.s && mark.classList.contains('star-turned')){x=-x;y=-y}
      p.setAttribute('transform','translate('+(500+1000*x)+' '+(500+1000*y)+') rotate('+(180*angle/PI)+') scale('+sx+' '+sy+') translate(-500 -500)');
      p.style.opacity=clamp(opacity);
    }
    function wings(a,dx,dy=0,angle=0,strength=1){
      part(a.l,-dx,-dy,1,1,-angle,strength);part(a.r,dx,dy,1,1,angle,strength);
    }
    // Split the original straight lines and quadratic curves without rounding
    // their corners. At zero distortion each subcurve exactly retraces the logo.
    function contour(path){
      const tokens=path.getAttribute('d').match(/[MLHVQZ]|-?[\d.]+/g);
      const pts=[];
      function add(x,y){
        x-=500;y-=500;
        const rad=Math.max(hypot(x,y),.001),theta=atan2(y,x);
        const sx=abs(x/rad),sy=abs(y/rad);
        const edge=(a,b)=>pow(pow(sx/a,5)+pow(sy/b,5),-.2);
        const inner=small?edge(395,244):edge(393,240),outer=small?edge(470,310):edge(465,304);
        pts.push({x,y,rad,theta,depth:(rad-inner)/(outer-inner)-.5});
      }
      let i=1,ax=+tokens[i++],ay=+tokens[i++];
      const firstX=ax,firstY=ay;
      add(ax,ay);
      while(i<tokens.length){
        const cmd=/[A-Z]/.test(tokens[i])?tokens[i++]:'L';
        let cx,cy;
        if(cmd==='Q'){cx=+tokens[i++];cy=+tokens[i++]}
        const bx=cmd==='Z'?firstX:cmd==='V'?ax:+tokens[i++];
        const by=cmd==='Z'?firstY:cmd==='H'?ay:+tokens[i++];
        if(cmd!=='Q'){cx=(ax+bx)/2;cy=(ay+by)/2}
        const n=Math.max(1,Math.ceil(hypot(bx-ax,by-ay)/42));
        for(let j=0;j<n;j++){
          const t=j/n,u=1-t,v=(j+1)/n,w=1-v;
          add(u*w*ax+(u*v+t*w)*cx+t*v*bx,u*w*ay+(u*v+t*w)*cy+t*v*by);
          add(w*w*ax+2*w*v*cx+v*v*bx,w*w*ay+2*w*v*cy+v*v*by);
        }
        ax=bx;ay=by;
      }
      return map=>{
        let d='M';
        for(let j=0;j<pts.length;j++){
          if(j===1)d+='Q';
          const [x,y]=map(pts[j]);d+=(x+500).toFixed(3)+' '+(y+500).toFixed(3)+' ';
        }
        path.setAttribute('d',d+'Z');
      };
    }
    function nova(){
      const haze=light('glow',gold),rings=[white,cyan,violet].map(c=>light('orbit',c));
      const a=logo(),dust=dots(30,[white,cyan,gold,cyan,violet]);
      const flash=light('glow',white),spike=light('flare',cyan);
      return t=>{
        const pre=windowed(t,0,.18,.18,.30),coil=windowed(t,.13,.27,.27,.32);
        const p=span(t,.27,.82),burst=windowed(t,.27,.318,.318,.55);
        const fade=windowed(t,.3,.44,.50,.88),reform=bell(t-.82,.055)*windowed(t,.7,.79,.9,1);
        const kick=windowed(t,.27,.36,.36,.75);
        const sh=-.06*coil+.205*kick-.026*reform;
        wings(a,sh,0,kick*.13);
        const size=1+.1*pre-.91*coil+.39*burst-.76*fade+.09*reform;
        part(a.s,0,0,size,size,PI*ramp(t,.29,.83),1-.5*fade);
        center(haze,.7+1.75*kick,.47*pre+.68*kick+.13*fade);
        center(flash,.45+1.08*burst,.45*coil+.93*burst+.17*reform);
        pose(spike,0,0,.34+1.28*burst,.45+.8*burst,-.10,burst);
        rings.forEach((ring,i)=>{
          const q=span(t,.275+i*.047,.72+i*.066),r=.10+1.80*(1-pow(1-q,2.1));
          pose(ring,0,0,r,r*(1-.025*i),-.32,(1-.19*i)*windowed(q,0,.08,.08,.87)*(1-q));
        });
        for(const pnt of dust){
          const {a:ang,u,v,w}=pnt,q=span(p,.13*v,.70+.30*u);
          const d=.035+(.58+.9*w)*(1-pow(1-q,2));
          const f=windowed(q,0,.06,.32,1);
          point(pnt,d*cos(ang),d*sin(ang),f*(.65+.35*u),ang,1+7*pow(1-q,4),.95);
        }
      };
    }
    function lens(){
      const glow=light('glow',cyan),halo=light('orbit',cyan),inner=light('orbit',gold);
      const dust=dots(22,[cyan,white,violet]),a=logo(),maps=[contour(a.l),contour(a.r)];
      const source=star(gold),image=star(white);
      return t=>{
        const p=windowed(t,.02,.4,.64,.985),u=ramp(t,.06,.94),travel=2*u-1,focus=bell(travel,.37)*p;
        const theta=.69*PI*travel;
        maps.forEach(map=>map(({x,y,depth,theta:ang})=>{
          const r=525+depth*(47+12*cos(2*ang))+.8*travel*49*cos(ang);
          const arc=ang+.065*sin(2*ang);
          return [x*(1-p)+p*r*cos(arc),y*(1-p)+p*r*sin(arc)];
        }));
        pose(a.icon,0,0,1,1,PI*u);
        part(a.s,0,0,1-.26*p+.25*focus,1-.26*p+.25*focus,-.5*PI*u*(1-u)*4);
        center(glow,1.47,.35*p+.35*focus);
        center(halo,.89+.31*p,p*(.21+.38*focus));center(inner,.7+.09*p,.24*focus);
        pose(source.icon,.53*cos(theta),.53*sin(theta),.07+.12*focus,.14+.22*focus,theta,p);
        pose(image.icon,-.53*cos(theta),-.53*sin(theta),.06+.09*focus,.10+.19*focus,theta,p*(.14+.86*focus));
        for(const pt of dust){
          const r=.22+pt.u*.98,phi=pt.a+.16*u;
          const x=r*cos(phi)+.54*travel,y=r*sin(phi);
          const d=hypot(x,y),angle=atan2(y,x),R=.5*(d+Math.sqrt(d*d+4*.46*.46*p));
          point(pt,R*cos(angle),R*sin(angle),p*(.3+.45*pt.v),angle+PI/2,1+7*bell(d,.23)*focus,1);
        }
      };
    }
    function blackHole(){
      const haze=light('glow',gold),disk=[cyan,white,gold,violet].map(c=>light('orbit',c));
      const a=logo(),maps=[contour(a.l),contour(a.r),contour(a.s)],dust=dots(26,[cyan,gold,white,gold]);
      const core=light('core',gold),echo=light('orbit',cyan),flash=light('glow',white);
      return t=>{
        const p=ramp(t,.03,.59),reveal=ramp(t,.69,.91),hole=windowed(t,.045,.4,.57,.709);
        const release=windowed(t,.67,.73,.73,.88),overshoot=windowed(t,.79,.907,.907,1);
        maps.forEach((map,i)=>map(({x,y,rad,theta})=>{
          const loss=clamp((p-.00035*rad)/.79),warp=loss*loss*(2.5-.0018*rad);
          const r=rad*(1-loss),angle=theta+warp*Math.PI*(i===2?1.65:1);
          const late=theta-1.35*(1-reveal);
          return [r*cos(angle)+rad*cos(late)*(reveal+.055*overshoot),r*sin(angle)+rad*sin(late)*(reveal+.055*overshoot)];
        }));
        a.icon.style.opacity=1-ramp(t,.455,.57)+reveal;
        center(haze,1.55*hole,.32*hole);center(core,.47*hole,hole);
        disk.forEach((e,i)=>{
          const r=hole*(.78+i*.155);
          pose(e,0,0,r,r*(.18+i*.032),-.34+i*.038,.54*hole*(1-i*.19));
        });
        for(const pt of dust){
          const q=(t*1.72+pt.u)%1;
          const r=(1.12-.88*q)*(.68+.35*pt.w),ang=pt.a+TAU*(1-pow(1-q,.55))*1.4;
          const x=r*cos(ang),y=r*sin(ang)*(.28+.31*pt.v);
          point(pt,x*.96+y*.28,-x*.28+y*.96,hole*windowed(q,0,.07,.8,1),ang+1.3,1+4*q,.8);
        }
        center(flash,.3+release,.78*release);
        center(echo,.2+2.15*ramp(t,.675,.93),.6*release);
      };
    }
    function binary(){
      const orbit=light('orbit',cyan),blue=light('glow',cyan),amber=light('glow',gold);
      const a=logo(),b=star(gold),incline=-.21;
      return t=>{
        const open=windowed(t,.015,.195,.806,.985),phase=TAU*ramp(t,.10,.90);
        const front=sin(phase),d=.30*open*cos(phase),h=.021*open*front;
        const x=d*cos(incline)-h*sin(incline),y=d*sin(incline)+h*cos(incline);
        const eclipse=bell(cos(phase),.285)*open;
        const main=1-.45*open,comp=.435*open;
        const dimA=1-eclipse*(front>0 ? .86 : .22),dimB=1-eclipse*(front>0 ? .11 : .9);
        wings(a,.105*open,0,0,1-.16*open);
        part(a.s,-x,-y,main,main,.075*open,dimA);
        pose(b.icon,x,y,comp,comp,-.105*open,open*dimB);
        board.style.zIndex=front>0?'2':'0';
        pose(orbit,0,0,.76*open,.145*open,incline,.29*open*(1-.62*eclipse));
        pose(blue,-x,-y,.95,.95,0,.58*open*dimA);
        pose(amber,x,y,.72,.72,0,.48*open*dimB);
      };
    }
    function collision(){
      const dust=dots(34,[cyan,violet,white,gold]),ca=light('glow',cyan),cb=light('glow',gold);
      const a=logo(),b=logo();b.s.style.fill=gold;
      const shock=light('orbit',cyan),flash=light('glow',white);
      function orbit(t){
        const launch=ramp(t,0,.24),infall=ramp(t,.25,.8);
        const d=.515*launch*pow(1-infall,.79),phi=.28-PI*1.84*(1-pow(1-infall,.62));
        return [d*cos(phi),.75*d*sin(phi),phi];
      }
      return t=>{
        const [x,y,phi]=orbit(t),split=windowed(t,0,.23,.648,.865),pull=windowed(t,.28,.61,.61,.79);
        const hit=windowed(t,.735,.802,.802,.953),bounce=windowed(t,.78,.88,.88,1);
        const size=1-.46*split+.085*bounce,angle=phi*split;
        pose(a.icon,-x,-y,size*(1+.28*pull),size*(1-.21*pull),angle);
        pose(b.icon,x,y,.52*split*(1+.35*pull),.52*split*(1-.27*pull),angle-.52*split,split);
        pose(ca,-x,-y,1.3,1.3,0,.35*split);pose(cb,x,y,1.25,1.25,0,.32*split);
        wings(a,.05*pull,0,.23*pull);wings(b,.055*pull,0,.25*pull);
        for(const pt of dust){
          const q=pt.u,trail=.12*q+.18*q*q;
          const [xx,yy,p]=orbit(t-trail);
          const dir=pt.i%2?1:-1,r=(.075+.12*pt.v)*(1+q*pull);
          const ang=pt.a+4*p+.75*t;
          point(pt,dir*(xx+r*cos(ang)),dir*(yy+r*sin(ang)),windowed(t,.1+trail,.29+trail,.79,.975)*(.35+.6*pt.w),p,1.3,1);
        }
        center(shock,.1+2.0*ramp(t,.75,.985),.43*hit);
        center(flash,1.45*hit,.81*hit);
      };
    }
    const effects=[nova,lens,blackHole,binary,collision],durations=[3100,3350,3500,3700,3850];

    const render = effects[index](), duration = durations[index];
    let startTime;
    function loop(now) {
      if (active.get(mark) !== state) return;
      if (startTime === undefined) startTime = now;
      const t = (now - startTime) / duration;
      if (t >= 1) { stop(mark); return; }
      try {
        render(t);
        state.request = requestAnimationFrame(loop);
      } catch {
        stop(mark);
      }
    }
    render(0);
    state.request = requestAnimationFrame(loop);
  }
  play(marks[0]);
})();
