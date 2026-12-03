const app = document.querySelector('#app');

if (app && 'IntersectionObserver' in window) {
  const observed = new WeakSet();
  const cards = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      cards.unobserve(entry.target);
      entry.target.classList.add('comez-card-enter');
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

  function observeCards() {
    // A nested card moves with its parent. Keep tall cards observable from the top.
    for (const card of app.querySelectorAll('.card:not(.card .card)')) {
      if (observed.has(card)) continue;
      observed.add(card);
      cards.observe(card);
    }
  }

  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (!(node instanceof Element) || node.isConnected) continue;
        cards.unobserve(node);
        node.querySelectorAll('.card').forEach(card => cards.unobserve(card));
      }
    }
    observeCards();
  }).observe(app, { childList: true, subtree: true });

  observeCards();
}
