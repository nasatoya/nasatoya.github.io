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
  const active = new Map();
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
    // Keep completed half turns on the same layers, also during the next motion.
    if (finished && motion.turnFrame) mark.classList.toggle('frame-turned');
    if (finished && motion.turnStar) mark.classList.toggle('star-turned');
    active.delete(mark);
    mark.querySelectorAll('.aux').forEach(node => node.remove());
    for (const part of mark.children) part.style.removeProperty('animation');
  }
  function play(mark) {
    if (reduce.matches || active.has(mark) || document.hidden) return;
    const motion = next();
    active.set(mark, motion);
    const { stem, ms, extra } = motion;
    for (const role of extra) {
      const trail = document.createElement('i');
      trail.className = 'p' + role + ' aux';
      mark.append(trail);
    }
    [...mark.children].forEach((part, i) => {
      part.style.animation = stem + i + ' ' + ms + 'ms linear both';
    });
  }
  const reset = () => active.forEach((_, mark) => stop(mark));
  reduce.addEventListener('change', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', e => { if (e.persisted) play(marks[0]); });
  for (const mark of marks) {
    // All parts share one timeline. Only the first part signals completion.
    const onFinish = event => {
      const motion = active.get(mark);
      if (motion && event.target === mark.firstElementChild && event.animationName === motion.stem + '0') {
        stop(mark, event.type === 'animationend');
      }
    };
    mark.addEventListener('animationend', onFinish);
    mark.addEventListener('animationcancel', onFinish);
    const link = mark.closest('a');
    link.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') play(mark); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(mark); });
  }
  function start() {
    play(marks[0]);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          play(entry.target);
        }
      }, { threshold: 0.5 });
      marks.slice(1).forEach(mark => observer.observe(mark));
    }
  }
  if (document.fonts) document.fonts.load('200px NakanoA2').then(start, start);
  else start();
})();
