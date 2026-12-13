/* Public storefront only. Never load this on the receipt or customer download.
   Use the existing project and count anonymous visits and fixed actions only.
   No autocapture, URL query text, page copy, emails, payment IDs or recordings. */
(() => {
  'use strict';
  const host = location.hostname;
  if (!['textkairos.com', 'www.textkairos.com'].includes(host) ||
      !['/', '/index.html'].includes(location.pathname) || window.kairosReturning ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const project = 'phc_oUSHgiFA9wBfmMAW8VaNhEy2wrj4bm43UYheQ5kn8HZW';
  const allowed = new Set(['$pageview', 'book_section_seen', 'book_sample_open',
    'book_preview_next', 'book_preview_expand', 'book_part_open', 'book_checkout_start', 'book_checkout_open']);
  const sections = ['book', 'preview', 'contents', 'questions', 'closing'];
  const positions = ['cover', 'nav', 'closing'];
  const sources = ['ig','instagram','yt','youtube','fb','facebook','tt','tiktok','x','threads','newsletter'];
  const source = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
  let channel;
  try {
    const domain = new URL(document.referrer).hostname;
    channel = ['instagram.com','youtube.com','facebook.com','tiktok.com','threads.com','textkairos.com']
      .find(d => d === domain || domain.endsWith('.' + d)) || 'other';
  } catch { channel = '$direct'; }

  function clean(event) {
    if (!event || !allowed.has(event.event)) return null;
    const p = event.properties || {};
    const props = {token:project, $process_person_profile:false,
      app:'kairos', product:'book', $host:host, $pathname:'/',
      $current_url:location.origin+'/', $referring_domain:channel};
    for (const k of ['distinct_id','$device_id','$session_id','$insert_id','$browser','$device_type','$os']) {
      if (typeof p[k] === 'string' && /^[a-zA-Z0-9._ ()-]{1,96}$/.test(p[k])) props[k] = p[k];
    }
    if (sources.includes(source)) props.utm_source = source;
    if (sections.includes(p.section)) props.section = p.section;
    if (positions.includes(p.place)) props.place = p.place;
    if ([1,2,3,4].includes(p.part)) props.part = p.part;
    if ([1,2,3,4,5].includes(p.page)) props.page = p.page;
    event.properties = props;
    delete event.$set;
    delete event.$set_once;
    return event;
  }

  try {
    // Public SDK bootstrap and browser project identifier from the existing Kairos site.
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init(project, {
      api_host:'https://us.i.posthog.com',
      person_profiles:'never',
      autocapture:false,
      capture_pageview:true,
      capture_pageleave:false,
      disable_session_recording:true,
      enable_heatmaps:false,
      capture_dead_clicks:false,
      capture_exceptions:false,
      capture_performance:false,
      rageclick:false,
      mask_all_text:true,
      mask_all_element_attributes:true,
      disable_surveys:true,
      advanced_disable_feature_flags:true,
      before_send:clean
    });
  } catch { return; }
  function count(event, properties) {
    try { posthog.capture(event, properties, {send_instantly:true}); } catch {}
  }
  ['start', 'open'].forEach(step => window.addEventListener('kairos:checkout-' + step, e => {
    count('book_checkout_' + step, {place:e.detail?.place});
  }));
  window.addEventListener('kairos:page', e => count('book_preview_next', {page:e.detail?.page}));
  window.addEventListener('kairos:enlarge', () => count('book_preview_expand'));
  document.querySelectorAll('[data-sample]').forEach(link =>
    link.addEventListener('click', () => count('book_sample_open')));
  document.querySelectorAll('[data-part] summary').forEach(item =>
    item.addEventListener('click', () => {
      const part = item.parentElement;
      if (!part.open) count('book_part_open', {part:Number(part.dataset.part)});
    }));
  if (!('IntersectionObserver' in window)) return;
  const seen = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      seen.unobserve(entry.target);
      count('book_section_seen', {section:entry.target.dataset.section});
    });
  }, {rootMargin:'-18% 0px -28% 0px'});
  document.querySelectorAll('[data-section]').forEach(section => seen.observe(section));
})();
