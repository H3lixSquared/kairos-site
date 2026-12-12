/* No Stripe key or customer details on this page. Checkout is hosted by Stripe. */
(function () {
  'use strict';
  const endpoint = 'https://fisqzqcfodppnxtazbhl.supabase.co/functions/v1/book';
  let busy = false, request, restoreTimer;
  const buttons = new Map();
  function reset() {
    clearTimeout(restoreTimer);
    busy = false;
    buttons.forEach(function (state, el) {
      el.disabled = state.disabled;
      el.removeAttribute('aria-busy');
      if (state.children) el.replaceChildren(...state.children);
    });
    buttons.clear();
  }
  function notice(message) {
    document.getElementById('book-checkout-notice')?.remove();
    if (!message) return;
    const el = document.createElement('div');
    el.id = 'book-checkout-notice'; el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;bottom:max(18px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(91vw,490px);box-sizing:border-box;background:#172231;color:#fff;padding:16px 43px 16px 18px;font:500 16px/1.4 system-ui,sans-serif;box-shadow:0 8px 28px #12172233;border:1px solid #fff5;z-index:2147483646;border-radius:6px;text-align:left;';
    const a = document.createElement('a');
    a.href = 'mailto:support@textkairos.com'; a.textContent = 'Contact Kairos';
    a.style.cssText = 'color:#fff;text-decoration:underline';
    const close = document.createElement('button');
    close.type = 'button'; close.setAttribute('aria-label','Dismiss');
    close.style.cssText = 'position:absolute;top:0;right:0;width:42px;height:42px;background:none;color:white;border:0;font-size:26px;cursor:pointer';
    close.textContent = '×'; close.onclick = function () { el.remove(); };
    el.append(message + ' ', a, close); document.body.append(el);
  }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const data = crypto.getRandomValues(new Uint8Array(16));
    data[6] = (data[6] & 15) | 64; data[8] = (data[8] & 63) | 128;
    return Array.from(data, (v,i) => ([4,6,8,10].includes(i) ? '-' : '') + v.toString(16).padStart(2,'0')).join('');
  }
  function track(name, button) {
    const place = button?.dataset?.place;
    const location = ['nav','cover','closing','mobile','sticky'].includes(place) ? place : 'other';
    window.dispatchEvent(new CustomEvent('kairos:checkout-' + name, {detail: {place: location}}));
  }
  async function checkout(button) {
    if (busy || button?.disabled) return;
    busy = true; notice('');
    const controller = new AbortController();
    const timeout = setTimeout(function () { controller.abort(); }, 16000);
    try {
      const cents = Number(document.body.dataset.bookPrice || 1900);
      const choices = new Set(document.querySelectorAll('[data-book-buy]'));
      if (button) choices.add(button);
      choices.forEach(function (el) {
        buttons.set(el, {disabled: el.disabled, children: el === button ? Array.from(el.childNodes) : null});
        if (el === button) el.textContent = 'Opening Stripe…';
        el.setAttribute('aria-busy','true'); el.disabled = true;
      });
      if (!request || Date.now() - request.time > 30 * 60000) request = {time: Date.now(), id: uuid()};
      track('start', button);
      const response = await fetch(endpoint, {
        method: 'POST', headers: {'Content-Type':'application/json'}, credentials:'omit',
        referrerPolicy:'no-referrer', cache:'no-store', signal:controller.signal,
        body: JSON.stringify({action:'checkout', cents: cents, request_id: request.id})
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== 'string' || !data.url.startsWith('https://checkout.stripe.com/')) {
        reset();
        notice(data.error === 'price_changed' ? 'The price changed. Refresh this page before checking out.' :
          data.error === 'slow_down' ? 'Please wait a minute before trying again.' :
          'Checkout is temporarily unavailable. Please try again shortly.');
        return;
      }
      track('open',button);
      request = undefined;
      restoreTimer = setTimeout(reset, 10000);
      window.location.assign(data.url);
    } catch (_) {
      reset(); notice('We couldn’t open Stripe. Check your connection and try again.');
    } finally { clearTimeout(timeout); }
  }
  window.KairosBook = Object.freeze({checkout: checkout});
  window.addEventListener('pageshow', function (event) { if (event.persisted) reset(); });
  document.addEventListener('click', function (event) {
    const button = event.target.closest?.('[data-book-buy]');
    if (button && !event.defaultPrevented) { event.preventDefault(); checkout(button); }
  });
})();
