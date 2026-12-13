(() => {
  'use strict';
  if (window.kairosReturning) return;

  // Keep the PDF and support link available even if the payment script is blocked.
  if (!window.KairosBook?.checkout) {
    const note = document.createElement('p');
    note.className = 'fallback';
    note.setAttribute('role', 'status');
    const email = document.createElement('a');
    email.href = 'mailto:support@textkairos.com';
    email.textContent = 'Contact support';
    note.append('Checkout couldn’t load. Refresh this page or ', email, '.');
    document.getElementById('book').prepend(note);
    document.querySelectorAll('[data-book-buy]').forEach(button => {
      button.disabled = true;
      button.textContent = 'Checkout offline';
    });
  }

  // At narrow widths let a reader browse one part without scrolling through all thirty rules.
  // The complete list remains visible if scripting is unavailable.
  const indexParts = [...document.querySelectorAll('.index-part')];
  const narrow = window.matchMedia('(max-width:550px)');
  function layoutIndex() {
    indexParts.forEach((part, i) => {
      if (narrow.matches) part.setAttribute('name', 'book-parts');
      else part.removeAttribute('name');
      part.open = !narrow.matches || i === 0;
    });
  }
  layoutIndex();
  narrow.addEventListener?.('change', layoutIndex);

  const pages = [
    {src: 'book/case.jpg?v=2', label: 'Case file', title: 'Napoleon and Joséphine, a case from history'},
    {src: 'book/page-one.jpg?v=2', label: 'Verdict', title: 'Never double text, the verdict'},
    {src: 'book/page-two.jpg?v=2', label: 'In practice', title: 'Never double text, how to use it'},
    {src: 'book/page-three.jpg?v=2', label: 'Diagram', title: 'Never double text, the whole rule in one picture'},
    {src: 'book/page-four.jpg?v=2', label: 'New rule', title: 'Height is everything, the verdict'}
  ];
  let current = 0;
  const dialog = document.getElementById('reader-dialog');
  const opener = document.querySelector('[data-enlarge]');
  const readers = document.querySelectorAll('[data-reader]');

  function change(delta) {
    current = (current + delta + pages.length) % pages.length;
    const page = pages[current];
    readers.forEach(reader => {
      const image = reader.querySelector('[data-paper]');
      image.classList.remove('page-enter');
      image.style.setProperty('--shift', delta > 0 ? '9px' : '-9px');
      image.alt = page.title;
      image.src = page.src;
      image.onload = () => image.classList.add('page-enter');
      reader.querySelector('[data-page-label]').textContent = page.label;
      reader.querySelector('[data-page-name]').textContent = (current + 1) + ' of ' + pages.length + '. ' + page.title;
    });
    window.dispatchEvent(new CustomEvent('kairos:page', {detail: {page: current + 1}}));
  }

  readers.forEach(reader => {
    reader.querySelectorAll('[data-step]').forEach(button =>
      button.addEventListener('click', () => change(Number(button.dataset.step))));
    reader.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        change(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
    const image = reader.querySelector('[data-paper]');
    let start, justSwiped = false;
    image.addEventListener('touchstart', e => {
      justSwiped = false;
      start = e.touches.length === 1 && (window.visualViewport?.scale || 1) <= 1
        ? {x: e.touches[0].clientX, y: e.touches[0].clientY} : null;
    }, {passive:true});
    image.addEventListener('touchcancel', () => { start = null; }, {passive:true});
    image.addEventListener('touchend', e => {
      if (!start || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < 1.7 * Math.abs(dy)) return;
      justSwiped = true;
      change(dx < 0 ? 1 : -1);
    }, {passive:true});
    image.addEventListener('click', e => {
      if (justSwiped) { e.stopPropagation(); justSwiped = false; }
    });
  });

  opener.addEventListener('click', () => {
    if (!dialog.showModal) { window.location.assign('book/sample.pdf?v=2'); return; }
    dialog.showModal();
    dialog.scrollTop = 0;
    window.dispatchEvent(new CustomEvent('kairos:enlarge'));
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener.focus({preventScroll:true}));
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.classList.contains('dialog-body')) dialog.close();
  });

  // Defer the next pages until the sample is nearby, and honor data saver.
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const preload = new IntersectionObserver(events => {
      if (!events.some(e => e.isIntersecting)) return;
      preload.disconnect();
      pages.slice(1).forEach(page => {
        const img = new Image();
        img.fetchPriority = 'low';
        img.src = page.src;
      });
    }, {rootMargin: '180px'});
    preload.observe(opener);
  }
})();
