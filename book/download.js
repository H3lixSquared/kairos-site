// No analytics on this page. The fragment never travels in a request URL.
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const origin = 'https://fisqzqcfodppnxtazbhl.supabase.co';
  const valid = /^cs_(test|live)_[A-Za-z0-9]{12,200}\.[0-9a-f]{64}$/;
  const raw = location.hash;
  let order = new URLSearchParams(raw.slice(1)).get('order');
  if (raw || location.search) {
    try { history.replaceState(null, '', location.pathname); } catch (_) {}
  }
  // Keep access through reload in this tab only. No cookie or localStorage.
  try {
    if (raw) sessionStorage.removeItem('kairos.book');
    if (!raw) order = sessionStorage.getItem('kairos.book');
    if (valid.test(order)) sessionStorage.setItem('kairos.book',order);
  } catch (_) {}
  const link = byId('download'), retry = byId('retry'), help = byId('help');
  let generation = 0, expires = 0, refreshing;
  function show(title, message, canRetry) {
    byId('title').textContent = title;
    byId('message').textContent = message;
    retry.hidden = !canRetry;
    link.hidden = true; link.removeAttribute('href'); help.hidden = false;
  }
  async function refresh() {
    clearTimeout(refreshing);
    if (!valid.test(order)) {
      show('Open your email link','To get your copy, use the private link in the email we sent after checkout.',false);
      return;
    }
    const ticket = ++generation;
    show('Checking your order','We’re confirming payment with Stripe.',false);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch(origin + '/functions/v1/book', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'download',order}),
        cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal
      });
      const res = await response.json();
      if (ticket !== generation) return;
      if (res.error === 'pending') {
        show('Waiting for payment','Stripe hasn’t confirmed this payment yet. Give it a moment, then check again.',true);
        if (ticket < 4) refreshing = setTimeout(refresh, 5000);
        return;
      }
      if (res.error === 'revoked' || res.error === 'invalid_order' || res.error === 'expired') {
        show('Check your private link','This link couldn’t be verified. Open the latest email from Kairos or contact us for help.',false);
        return;
      }
      if (!response.ok || typeof res.url !== 'string' || !res.url.startsWith(origin+'/storage/v1/object/sign/kairos-book-private/')) throw Error();
      show('Your copy is ready','Save the PDF to Files or Books on your phone. Keep your email link to download it again on another device.',false);
      expires = Date.now()+260000;
      link.href = res.url; link.hidden = false; help.hidden = true;
      refreshing = setTimeout(() => {
        show('Refresh your link','Your download link timed out. You can get a new one here without paying again.',true);
        retry.textContent = 'Refresh download';
      },260000);
    } catch (_) {
      if (ticket === generation) show('Try again in a moment','We couldn’t reach the download service. Check your connection or use the link in your email.',true);
    } finally { clearTimeout(timeout); }
  }
  retry.addEventListener('click',refresh);
  link.addEventListener('click', event => { if (Date.now() >= expires) { event.preventDefault(); refresh(); } });
  window.addEventListener('pageshow',event => { if (event.persisted) refresh(); });
  refresh();
})();
