// Google Tag Manager (GTM-T686C64L), for visit statistics on the hosted copy at goreyapps.com
// only. Local and self-hosted copies load nothing and make no outside requests.
//
// Analytics also reports clicks on links to other sites, with their addresses, and forms. Those in
// the preview belong to the user's document, so its events are stopped before Analytics sees them.
// Links still open: only other listeners are skipped, not what the browser does.
(function () {
  if (!/(^|\.)goreyapps\.com$/.test(location.hostname)) return;
  ['click', 'auxclick', 'submit', 'change', 'focusin'].forEach(function (type) {
    window.addEventListener(
      type,
      function (event) {
        var el = event.target;
        if (el && el.closest && el.closest('#preview')) event.stopPropagation();
      },
      true
    );
  });
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-T686C64L';
  document.head.appendChild(s);
})();
