'use strict';
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const language=$('#language');
function lang(){return document.documentElement.lang}
function setLang(value){
  document.documentElement.lang=value;
  document.title=(value==='ja'?['中野 覚矢 | Observational Astrophysicist','研究紹介 | 中野 覚矢','論文・公開データ | 中野 覚矢']:['Satoya Nakano — Observational Astrophysics','Research · Satoya Nakano','Publications & Data · Satoya Nakano'])[document.body.classList.contains('home')?0:document.body.classList.contains('research')?1:2];
  for(const [selector,en,ja] of [['[data-figure="massive"]','Enlarge the map of massive star candidates','大質量星候補の図を拡大'],['[data-figure="cepheids"]','Enlarge Cepheid map','セファイドの図を拡大'],['.menu-toggle','Menu','メニュー'],['.copier','Copy email','メールアドレスをコピー'],['.thumbs','Magellanic Clouds','大小マゼラン銀河の画像を切り替え'],['[data-close]','Close','閉じる'],['nav','Navigation','主なページ']]){
    $$(selector).forEach(el=>el.setAttribute('aria-label',value==='ja'?ja:en));
  }
  syncCloudLabels();
  const imgLabels=[['.bio-portrait','中野 覚矢'],['.issue img','『天文月報』2025年12月号の表紙。左下に大質量星候補の固有運動図を掲載（PDF）'],['[data-figure="massive"] img','小マゼラン銀河の大質量星候補の動き。東側で南東、西側で北西に向かう矢印が目立つ。'],['[data-figure="cepheids"] img','小マゼラン銀河のセファイドの動き。手前の星は緑、奥の星は赤紫の矢印で表示。'],['.mw-figure .mw-frame','天の川銀河の全景から太陽周辺に拡大し、大質量星候補が集中する2つの領域と星の運動を表示。'],['img[src$="ngc6357-winter.webp"]','X線、可視光、赤外線で見たロブスター星雲（NGC 6357）']];
  for(const [selector,jp] of imgLabels){
    document.querySelectorAll(selector).forEach(im=>{if(!im.alt)return;im.dataset.orig??=im.alt;im.alt=value==='ja'?jp:im.dataset.orig});
  }
  const video=$('#video iframe');
  if(video){
    const src=value==='ja'?video.dataset.srcJa:video.dataset.srcEn;
    video.title=value==='ja'?'小マゼラン銀河の大質量星の研究を紹介する動画（中野覚矢、2025年のApJS論文）':'Exploring Galactic Disruption Processes through Stellar Motion';
    if(video.getAttribute('src')!==src)video.src=src;
  }
  language.setAttribute('aria-label',value==='ja'?'Switch to English':'日本語に切り替え');
  $$('.copy-state').forEach(el=>el.textContent='');
  $$('a[href*=".html"]').forEach(el=>{
    const url=new URL(el.href);
    if(url.origin!==location.origin||!['index.html','research.html','publications.html'].includes(url.pathname.split('/').pop()))return;
    url.searchParams.set('lang',value);
    url.searchParams.set('v','24');
    el.href=url.href;
  });
}
setLang(lang());
function japaneseSectionTarget(){
  return document.getElementById(location.hash.slice(1))?.closest('.reading-list.jp-only');
}
if(lang()==='en'&&japaneseSectionTarget()&&location.protocol!=='file:'){
  history.replaceState(null,'','#proceedings');
  $('#proceedings').scrollIntoView({block:'start',behavior:'instant'});
}
language.addEventListener('click',()=>{
  const focusEntry=[...document.querySelectorAll('.reading-list, .citation-entry[id], .catalogs, .catalog, .story[id], .story-text > p, .press[id], .review[id], .follow-up[id], .bio[id]')].filter(el=>{const b=el.getBoundingClientRect();return b.top<=Math.min(180,innerHeight*.36)&&b.bottom>Math.min(180,innerHeight*.36)}).pop();
  const offset=focusEntry?.getBoundingClientRect().top;
  const video=$('#video iframe');
  const frame=video?.getBoundingClientRect();
  const keepBio=location.hash==='#about'&&bio&&bio.getBoundingClientRect().top<innerHeight/2&&bio.getBoundingClientRect().bottom>innerHeight/2;
  const inView=frame&&frame.top<innerHeight*.85&&frame.bottom>innerHeight*.28;
  setLang(lang()==='ja'?'en':'ja');
  const leftJapaneseList=lang()==='en'&&focusEntry?.closest('.reading-list.jp-only');
  if(leftJapaneseList)$('#proceedings').scrollIntoView({block:'start',behavior:'instant'});
  else if(focusEntry)window.scrollBy({top:focusEntry.getBoundingClientRect().top-offset,behavior:'instant'});
  if(keepBio)bio.scrollIntoView({block:'start',behavior:'instant'});
  if(inView)video.closest('figure').scrollIntoView({block:'start',behavior:'instant'});
  try{localStorage.setItem('sn-lang',lang())}catch(e){}
  if(location.protocol!=='file:'){
    const address=new URL(location.href);
    address.searchParams.set('lang',lang());
    if(leftJapaneseList||(lang()==='en'&&japaneseSectionTarget()))address.hash='proceedings';
    history.replaceState(null,'',address.href);
  }
});
const menu=$('.menu-toggle'),nav=$('nav');
function collapse(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}
menu.addEventListener('click',()=>{
  const open=nav.classList.toggle('open');
  menu.setAttribute('aria-expanded',String(open));
  if(open)nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('focusin',e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))collapse()});
document.addEventListener('click',e=>{if(!menu.contains(e.target))collapse()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){collapse();menu.focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))collapse()});
window.addEventListener('resize',()=>{if(window.innerWidth>890)collapse()});
const contact=$('#contact'),viewer=$('#viewer'),area=$('.viewer-area');
const mail=$('[data-mail-link]',contact),copyState=$('.copy-state',contact);
function clearContact(){
  mail.removeAttribute('href');
  mail.textContent='';
  copyState.textContent='';
}
function showContact(event){
  if(!event.isTrusted||contact.open)return;
  // Keep the address out of static markup and the initial DOM. This is not access control.
  const address=String.fromCharCode(110,97,107,97,110,111,115,97,116,111,121,97,64,103,109,97,105,108,46,99,111,109);
  mail.textContent=address;
  mail.href='mailto:'+address;
  copyState.textContent='';
  contact.showModal();
}
contact.addEventListener('close',()=>{if(!contact.open)clearContact()});
window.addEventListener('pagehide',()=>{
  if(contact.open)contact.close();
  clearContact();
});
if(typeof contact.showModal==='function'){
  $$('[data-contact]').forEach(el=>{
    el.addEventListener('click',showContact);
    el.hidden=false;
  });
  $('[data-contact-fallback]').hidden=true;
}
$('.copier').addEventListener('click',async()=>{
  if(!contact.open||!mail.textContent)return;
  try{
    await navigator.clipboard.writeText(mail.textContent);
    copyState.textContent=lang()==='ja'?'コピーしました。':'Email address copied.';
  }catch(e){
    const selection=getSelection(),range=document.createRange();
    range.selectNodeContents(mail);selection.removeAllRanges();selection.addRange(range);
    copyState.textContent=lang()==='ja'?'選択したアドレスをコピーしてください。':'Copy the selected email address.';
  }
});
$$('dialog').forEach(el=>{
  $('[data-close]',el).addEventListener('click',()=>el.close());
  el.addEventListener('click',ev=>{
    if(ev.target!==el)return;
    const r=el.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)el.close();
  });
});
viewer.addEventListener('close',()=>area.replaceChildren());
function syncCloudLabels(){
  const active=$('.thumb[aria-pressed="true"]');
  if(!active)return;
  $$('.thumb').forEach(btn=>{
    btn.title=btn.dataset[lang()];
    btn.setAttribute('aria-label',btn.title);
  });
  for (const t of ['ja','en']) $('.object-name [lang='+t+']').textContent=active.dataset[t];
  const expand=$('[data-openimage]');
  expand.title=lang()==='ja'?active.title+'の画像を拡大':'Enlarge the '+active.title;
  expand.setAttribute('aria-label',expand.title);
}
let current=0;
function show(k){
  current=k;
  $$('.sky').forEach((el,n)=>el.classList.toggle('current',k===n));
  $$('.thumb').forEach((el,n)=>el.setAttribute('aria-pressed',String(k===n)));
  $$('[data-source]').forEach((el,n)=>el.hidden=n!==k);
  syncCloudLabels();
  if(location.protocol!=='file:'){
    const address=new URL(location.href);
    if(k===1)address.searchParams.set('cloud','lmc');
    else address.searchParams.delete('cloud');
    history.replaceState(null,'',address.href);
  }
}
if($('.sky.lmc')&&new URLSearchParams(location.search).get('cloud')==='lmc')show(1);
$$('.thumb').forEach((el,n)=>el.addEventListener('click',()=>show(n)));
$('.thumbs')?.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();const count=$$('.thumb').length;
  const k=(current+(e.key==='ArrowRight'?1:-1)+count)%count;
  show(k);$$('.thumb')[k].focus();
});
$('[data-openimage]')?.addEventListener('click',()=>{
  area.replaceChildren($('#spec'+current).content.cloneNode(true));
  const photo=$('img',area);
  const label=$$('.thumb')[current].title;
  photo.alt=label;
  const zoom=$('.lmc-zoom',area);
  if(zoom){
    zoom.addEventListener('click',()=>{
      const focused=$('.lmc-view',area).classList.toggle('focused');
      zoom.setAttribute('aria-pressed',String(focused));
      $('.zoom-in',zoom).hidden=focused;
      $('.zoom-out',zoom).hidden=!focused;
      photo.alt=focused?(lang()==='ja'?'大マゼラン銀河北東部の超巨大シェル LMC 4':'Supergiant shell LMC 4 and nearby nebulae in the northeastern Large Magellanic Cloud'):label;
      viewer.scrollTop=0;
    });
  }
  viewer.showModal();
});
$$('[data-figure]').forEach(btn=>btn.addEventListener('click',()=>{
  const fig=document.createElement('figure');
  fig.className='full-fig map';
  const im=$('img',btn).cloneNode(true);im.removeAttribute('height'); im.removeAttribute('loading');
  fig.append(im);
  const cap=$('figcaption',btn.parentElement).cloneNode(true);
  const heading=document.createElement('h2');
  heading.id='view-title';
  const massive=btn.dataset.figure==='massive';
  heading.textContent=massive?(lang()==='ja'?'大質量星候補の固有運動':'Motions of massive star candidates'):(lang()==='ja'?'セファイドの固有運動':'Cepheid motions');
  const desc=document.createElement('p');
  desc.textContent=massive
    ? (lang()==='ja'?'大質量星候補7,426個のうち、固有運動の外れ値を除いた7,261個を示しています。矢印の色は運動の位置角を表します。位置角は北を0°として反時計回りに測り、東が90°です。':'The map shows 7,261 of the 7,426 massive star candidates after excluding outliers in proper motion. Colors indicate position angle, measured counterclockwise from north (0°) through east (90°).')
    : (lang()==='ja'?'緑の星印は手前のセファイド276個、赤紫の星印は奥のセファイド241個の天球面上での平均位置を示します。':'The green star marks the mean position of the 276 nearer Cepheids on the sky. The magenta star marks the mean position of the 241 more distant Cepheids.');
  cap.prepend(heading,desc);fig.append(cap);area.replaceChildren(fig);viewer.showModal();
}));
const header=$('header'),dataSection=$('#data'),bio=$('#about'),links=$$('nav a');
let isData,scrolled;
function syncHeader(){
  const past=window.scrollY>18;
  if(scrolled!==past){scrolled=past;header.classList.toggle('floating',past)}
  const section=dataSection||bio;
  if(!section)return;
  const rect=section.getBoundingClientRect();
  const active=rect.top<Math.max(160,Math.min(320,window.innerHeight*.42))||(rect.top<innerHeight*.8&&scrollY+innerHeight>=document.documentElement.scrollHeight-2);
  if(isData===active)return;
  isData=active;
  const tab=active?(dataSection?3:4):(dataSection?2:0);
  links.forEach((a,n)=>{if(n===tab)a.setAttribute('aria-current',active?'location':'page');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',syncHeader,{passive:true});
window.addEventListener('resize',syncHeader);
window.addEventListener('pageshow',syncHeader);
syncHeader();
for(const box of $$('.mw-loop')){
  const frame=$('.mw-frame',box),toggle=$('.loop-control',box);
  const poster=frame.getAttribute('src'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let near=false,auto=!motion.matches&&!navigator.connection?.saveData;
  const update=()=>{
    const play=near&&auto;
    const small=frame.dataset.smallGif&&matchMedia('(max-width: 700px)').matches;
    const source=play?(small?frame.dataset.smallGif:frame.dataset.gif):poster;
    if(frame.getAttribute('src')!==source)frame.src=source;
    box.classList.toggle('is-playing',play);
  };
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{auto=!auto;near=true;update()});
  frame.addEventListener('error',()=>{
    if(frame.getAttribute('src')!==poster){auto=false;update()}
  });
  motion.addEventListener('change',e=>{auto=!e.matches&&!navigator.connection?.saveData;update()});
  if('IntersectionObserver' in window){
    const watch=new IntersectionObserver(([entry])=>{near=entry.isIntersecting;update()},{rootMargin:'90px 0px'});
    watch.observe(box);
  }else{near=true;update()}
}
