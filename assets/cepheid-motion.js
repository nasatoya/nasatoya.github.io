(() => {
  'use strict';
  const group = document.querySelector('article.story#cepheids') ||
    document.querySelector('#smc .narrative a[href$="#cepheids"]')?.closest('.narrative');
  const label = group?.querySelector(':scope > .kicker');
  const title = label?.nextElementSibling;
  const section = label?.closest('.feature, .story');
  if (!section || title?.tagName !== 'H2') return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const trace = document.createElement('span');
  trace.className = 'cep-motion-trace';
  trace.setAttribute('aria-hidden', 'true');
  trace.innerHTML = '<svg aria-hidden="true" width="1" height="1"><path class="cep-motion-guide"/><path class="cep-motion-halo"/><path class="cep-motion-curve"/></svg><span class="cep-motion-light"></span>';
  const [guide, halo, curve] = trace.querySelectorAll('path');
  const light = trace.lastElementChild;
  const clamp = t => Math.max(0, Math.min(1, t));
  function ramp(t) {
    const x = clamp(t);
    return x * x * (3 - 2 * x);
  }
  // Illustrative Cepheid brightness, with a rapid rise and a slower decline.
  function flux(u) {
    const phase = (3 * u + .11) % 1;
    if (phase < .22) return .5 - .5 * Math.cos(Math.PI * phase / .22);
    return .5 + .5 * Math.cos(Math.PI * ((phase - .22) / .78) ** .77);
  }
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    trace.remove();
    label.classList.remove('cep-motion-playing');
  }
  function play() {
    if (frame || reduced.matches || document.hidden) return;
    const rect = label.getBoundingClientRect();
    const header = document.querySelector('header');
    const top = Math.max(section.getBoundingClientRect().top, header?.getBoundingClientRect().bottom || 0);
    const space = Math.min(rect.top - top, 104);
    const lead = parseFloat(getComputedStyle(label, '::before').width);
    if (!lead || !rect.width) return;
    // Use the padding above the kicker. If the fixed header covers that area,
    // use the space between the kicker and the headline instead.
    const above = space >= 38;
    const gap = above ? space : title.getBoundingClientRect().top - rect.bottom;
    if (gap < 17) return;
    const lift = (above ? -1 : 1) * (rect.height + gap) / 2;
    const amplitude = Math.min(gap / 2 - (above ? 7 : 4), 40);
    const width = Math.min(500, rect.width - 8);
    const n = Math.ceil(width / 2);
    const samples = Array.from({length:n+1}, (_, i) => {
      const u = i / n;
      return [u, (width * u).toFixed(1), amplitude * (1 - 2 * flux(u))];
    });
    label.append(trace);
    label.classList.add('cep-motion-playing');
    const start = performance.now();
    function draw(now) {
      const t = clamp((now - start) / 3920);
      if (t === 1) { stop(); return; }
      // Lift the short rule clear of the text before extending it.
      const raised = ramp(t / .085) * ramp((1 - t) / .085);
      const span = ramp((t - .085) / .105) * ramp((.915 - t) / .105);
      const travel = clamp((t - .19) / .60);
      const active = ramp((t - .16) / .04) * ramp((.81 - t) / .04);
      const amount = ramp((t - .19) / .022) * ramp((.81 - t) / .055);
      const base = 'M0 0H' + (lead + span * (width - lead)).toFixed(1);
      trace.style.transform = 'translateY(' + (lift * raised).toFixed(2) + 'px)';
      guide.setAttribute('d', base);
      let path = base;
      if (amount > 0) {
        path = 'M0 0';
        for (const [u,x,y] of samples) {
          const envelope = ramp((travel + .085 - u) / .085);
          path += 'L' + x + ' ' + (y * amount * envelope).toFixed(2);
        }
      }
      curve.setAttribute('d', path);
      halo.setAttribute('d', path);
      const luminosity = flux(travel);
      const y = amplitude * (1 - 2 * luminosity) * amount;
      light.style.opacity = active.toFixed(3);
      light.style.transform = 'translate(' + width * travel + 'px,' + y + 'px) scale(' + (1 + luminosity * .75) + ')';
      frame = requestAnimationFrame(draw);
    }
    draw(start);
  }
  function mode() {
    stop();
    const enabled = !reduced.matches;
    label.classList.toggle('cep-motion-label', enabled);
    title.classList.toggle('cep-motion-title', enabled);
    if (enabled) {
      label.setAttribute('role', 'button');
      label.tabIndex = 0;
      const hint = document.documentElement.lang === 'ja' ? '光度曲線を再生' : 'Play light curve';
      label.setAttribute('aria-label', label.textContent.trim() + ' · ' + hint);
    } else {
      for (const attr of ['role','tabindex','aria-label']) label.removeAttribute(attr);
    }
  }
  for (const item of [label, title]) {
    item.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') play();
    });
    item.addEventListener('click', play);
  }
  label.addEventListener('keydown', e => {
    if (!reduced.matches && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      if (!e.repeat) play();
    }
  });
  window.addEventListener('pagehide', stop);
  window.addEventListener('resize', stop);
  document.addEventListener('visibilitychange', stop);
  reduced.addEventListener('change', mode);
  mode();
})();
