(() => {
  'use strict';
  const title = document.querySelector('.lead h1');
  if (!title) return;
  const lead = title.closest('.lead');
  const kicker = lead.querySelector('.kicker');
  const identity = lead.querySelector('.identity');
  const intro = lead.querySelector('.intro');
  const lines = [...title.children];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const vectors = [
    [[-.174,-.128],[-.09,-.165],[-.042,-.092],[.064,-.178],[.146,-.085],[.246,-.136]],
    [[-.147,.138],[-.064,.086],[.015,.176],[.084,.113],[.122,.145],[.227,.09]]
  ];
  if (!kicker || !identity || !intro || lines.length !== 2 ||
      lines.some((line,r) => line.childNodes.length !== 1 ||
        line.firstChild.nodeType !== Node.TEXT_NODE || line.textContent.length !== vectors[r].length)) return;

  let layer;
  function selected() {
    const selection = window.getSelection();
    return selection && !selection.isCollapsed && selection.containsNode(title,true);
  }
  function stop() {
    if (!layer) return;
    layer.remove();
    layer = null;
    lead.classList.remove('has-letter-motion');
    lead.style.removeProperty('--letter-rise');
    lead.style.removeProperty('--letter-drop');
    document.removeEventListener('selectionchange',onSelection);
    window.removeEventListener('resize',stop);
  }
  function onSelection() {
    if (selected()) stop();
  }
  function play() {
    if (layer || reduced.matches || selected() || document.hidden) return;
    const font = parseFloat(getComputedStyle(title).fontSize);
    const bounds = title.getBoundingClientRect();
    const [upper,lower] = lines.map(line => line.getBoundingClientRect());
    if (!font || !bounds.width || !upper.height || !lower.height) return;
    const label = kicker.getBoundingClientRect();
    const info = identity.getBoundingClientRect();
    const rise = Math.max(0,Math.min(.295*font,parseFloat(getComputedStyle(lead).paddingTop)-7));
    const drop = Math.max(0,Math.min(.16*font,intro.getBoundingClientRect().top-info.bottom-7));
    // Keep the arrows inside the actual gaps, including short desktop windows.
    const room = [
      (upper.top-label.bottom+rise-6)/(.49*font),
      (info.top+drop-6-lower.top-.89*font)/(.50*font)
    ].map(value => Math.min(1,value));
    if (room.some(value => value < .15)) return;
    const range = document.createRange();
    const overlay = document.createElement('i');
    overlay.className = 'letter-orbits';
    overlay.setAttribute('aria-hidden','true');
    // Place the temporary letters at the positions shaped by the actual font.
    // The two original text nodes remain the only selectable heading text.
    for (const [r,line] of lines.entries()) {
      const box = r ? lower : upper;
      const source = line.firstChild;
      for (const [i,[dx,dy]] of vectors[r].entries()) {
        range.setStart(source,i);
        range.setEnd(source,i+1);
        const glyph = range.getBoundingClientRect();
        const letter = document.createElement('i');
        const arrow = document.createElement('b');
        const y = dy*room[r];
        const reach = .85+.158/Math.hypot(dx,dy);
        letter.className = r ? 'letter-point letter-given' : 'letter-point';
        letter.dataset.letter = source.data[i];
        letter.style.left = (glyph.left-bounds.left)+'px';
        letter.style.top = (box.top-bounds.top)+'px';
        letter.style.setProperty('--letter-x',dx+'em');
        letter.style.setProperty('--letter-y',y+'em');
        letter.style.setProperty('--letter-delay',(i*38+r*65)+'ms');
        if (r) {
          letter.style.setProperty('--letter-width',box.width+'px');
          letter.style.setProperty('--letter-offset',(box.left-glyph.left)+'px');
        }
        arrow.className = 'letter-vector';
        arrow.style.top = r ? '.89em' : '.011em';
        if (source.data[i] === 'y') arrow.style.left = '84%';
        arrow.style.width = (Math.hypot(dx,y)*reach)+'em';
        arrow.style.setProperty('--letter-angle',Math.atan2(y,dx)+'rad');
        letter.append(arrow);
        overlay.append(letter);
      }
    }
    layer = overlay;
    lead.style.setProperty('--letter-rise',(-rise)+'px');
    lead.style.setProperty('--letter-drop',drop+'px');
    title.append(layer);
    lead.classList.add('has-letter-motion');
    document.addEventListener('selectionchange',onSelection);
    window.addEventListener('resize',stop);
    if (getComputedStyle(layer).animationName !== 'letter-duration') stop();
  }
  function finish(event) {
    if (event.target === layer && event.animationName === 'letter-duration') stop();
  }
  title.addEventListener('animationend',finish);
  title.addEventListener('animationcancel',finish);
  title.addEventListener('pointerenter',event => {
    if (event.pointerType === 'mouse' && !event.buttons) play();
  });
  // Native clicks exclude touch scrolls. Leave dragging and long presses alone.
  title.addEventListener('click',play);
  title.addEventListener('selectstart',stop);
  reduced.addEventListener('change',stop);
  window.addEventListener('pagehide',stop);
  if (document.fonts) document.fonts.addEventListener('loadingdone',stop);
})();
