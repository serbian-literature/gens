/* Preserve two visible, synchronized reading panes for poems and tales.
 * The next pane follows the reading progress of whichever pane is scrolled.
 * Do not infer line correspondence for historical translations. */
(() => {
  const pending = new WeakMap();
  const linked = new WeakSet();
  function bind(container) {
    if (!container || linked.has(container)) return;
    const panes = [...container.children].filter(x => x.matches('.pane,.tale-prose,section'));
    if (panes.length !== 2) return;
    linked.add(container);
    container.classList.add('synchronized-reading');
    panes.forEach((pane, i) => {
      pane.tabIndex = 0;
      const match = pane.querySelector('.pane-lang,h2');
      if (match && !match.id) match.id = 'sync-reading-label-' + i;
      if (match) pane.setAttribute('aria-labelledby', match.id);
      pane.addEventListener('scroll', () => {
        const target = pending.get(pane);
        if (target != null) {
          pending.delete(pane);
          if (Math.abs(pane.scrollTop - target) <= 2) return;
        }
        const available = pane.scrollHeight - pane.clientHeight;
        if (available <= 1) return;
        const peer = panes[1-i];
        const peerAvailable = peer.scrollHeight - peer.clientHeight;
        if (peerAvailable <= 1) return;
        const position = Math.round((pane.scrollTop / available) * peerAvailable);
        if (Math.abs(peer.scrollTop-position) <= 1) return;
        pending.set(peer, position);
        peer.scrollTop = position;
      }, {passive:true});
    });
  }
  const poem = window.showReader, tale = window.showTale;
  if (typeof poem === 'function') window.showReader = function(...args) {
    if (state.readMode === 'both') state.readMode = 'split';
    const result = poem.apply(this,args);
    bind(document.querySelector('.reader.split'));
    return result;
  };
  if (typeof tale === 'function') window.showTale = function(...args) {
    if (state.readMode === 'split') state.readMode = 'both';
    const result = tale.apply(this,args);
    bind(document.querySelector('.tale-reading.parallel'));
    return result;
  };
  function refresh() {
    bind(document.querySelector('.reader.split'));
    bind(document.querySelector('.tale-reading.parallel'));
  }
  refresh();
  // Defensive fallback for render paths that replace content without opening a new reader.
  const root=document.querySelector('main');
  if (root) new MutationObserver(refresh).observe(root,{childList:true,subtree:true});
})();
