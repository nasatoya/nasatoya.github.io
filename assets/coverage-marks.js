// Keep the static marks if scripts or animations are disabled.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const mark of document.querySelectorAll('.coverage-mark')) {
    const sync = () => {
      mark.disabled = reduced.matches;
      mark.classList.remove('running');
      if (reduced.matches) mark.setAttribute('aria-hidden', 'true');
      else mark.removeAttribute('aria-hidden');
    };
    const play = () => {
      if (mark.disabled) return;
      mark.classList.remove('running');
      void mark.offsetWidth;
      mark.classList.add('running');
    };
    sync();
    reduced.addEventListener('change', sync);
    mark.closest('.coverage-heading').addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') play();
    });
    mark.addEventListener('click', play);
  }
})();
