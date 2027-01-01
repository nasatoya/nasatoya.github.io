'use strict';
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const language=$('#language');
function lang(){return document.documentElement.lang}
// The language link is usable without JavaScript. Keep the current section when possible.
const counterpart=language.href;
let movedFromAnchor=false;
function noteScrollIntent(){movedFromAnchor=true}
window.addEventListener('wheel',noteScrollIntent,{passive:true});
window.addEventListener('touchmove',noteScrollIntent,{passive:true});
window.addEventListener('keydown',e=>{
  if(['ArrowDown','ArrowUp','Home','End','PageDown','PageUp',' '].includes(e.key))noteScrollIntent();
});
function updateLanguageLink(followViewport=false){
  const target=new URL(counterpart);
  const currentUrl=new URL(location.href);
  currentUrl.searchParams.delete('v');
  currentUrl.searchParams.delete('lang');
  target.search=currentUrl.search;
  let anchor=location.hash.slice(1);
  if(followViewport && (!anchor||movedFromAnchor)){
    const line=Math.min(185,innerHeight*.34);
    const sections=$$('main :is(article,section,aside,figure,div.home-focus,.section-index)[id]');
    const visible=sections.filter(el=>{
      const box=el.getBoundingClientRect();
      return box.top<=line&&box.bottom>line;
    });
    const current=visible.at(-1);
    // Side-by-side cards share a scroll position. Keep an explicit choice or use their section.
    const cards=visible.filter(el=>el.matches('.data-grid > .catalog, .journal-pair > .citation-entry'));
    const atBottom=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
    if(cards.length>1)anchor=cards.find(el=>el.id===anchor)?.id||current.closest('section[id]').id;
    else if(current)anchor=current.id;
    else if(atBottom && $('#about'))anchor='about';
    else if(atBottom && $('#data'))anchor='data';
    else anchor='';
  }
  if(document.getElementById(anchor)?.closest('.jp-only'))anchor='contents';
  target.hash=anchor;
  language.href=target.href;
}
updateLanguageLink();
language.addEventListener('click',()=>updateLanguageLink(true));
window.addEventListener('hashchange',()=>{
  movedFromAnchor=false;
  updateLanguageLink();
  if(lang()==='en' && location.pathname.endsWith('/publications.html') &&
     /^#(?:summer-school|school-202[124])$/.test(location.hash))location.replace(language.href);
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
  $('.object-name span').textContent=active.dataset[lang()];
  const expand=$('[data-openimage]');
  expand.title=lang()==='ja'?active.title+'の画像を拡大':'Enlarge the '+active.title;
  expand.setAttribute('aria-label',expand.title);
}
syncCloudLabels();
let current=0;
function show(k){
  current=k;
  const lmc=$('.sky.lmc img[data-srcset]');
  if(k===1 && lmc){
    lmc.srcset=lmc.dataset.srcset;
    delete lmc.dataset.srcset;
  }
  $$('.sky').forEach((el,n)=>el.classList.toggle('current',k===n));
  $$('.thumb').forEach((el,n)=>el.setAttribute('aria-pressed',String(k===n)));
  $$('[data-source]').forEach((el,n)=>el.hidden=n!==k);
  syncCloudLabels();
  if(location.protocol!=='file:'){
    const address=new URL(location.href);
    if(k===1)address.searchParams.set('cloud','lmc');
    else address.searchParams.delete('cloud');
    history.replaceState(null,'',address.href);
    updateLanguageLink();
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
    const connection=navigator.connection;
    const small=frame.dataset.smallGif&&(matchMedia('(max-width: 700px)').matches||
      connection?.saveData||['slow-2g','2g','3g'].includes(connection?.effectiveType));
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
