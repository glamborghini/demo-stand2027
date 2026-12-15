// Inlined before the player resources in the VPS entry only.
export function enterMobile() {
  if (!/^\/mobile\/(?:index\.html)?$/.test(location.pathname)) return;
  const ua = navigator.userAgent;
  const tablet = /iPad|Tablet|Silk\//i.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const phone = !tablet && (/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)
    || navigator.userAgentData?.mobile === true);
  if (!phone) {
    // A redirect from the web entry already made a device decision.
    // Trust it on a disagreement instead of sending the browser back in a loop.
    const from = document.referrer && new URL(document.referrer);
    if (!from || from.origin !== location.origin || from.pathname !== '/') location.replace('/');
    return;
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .catch(error => console.warn('Mobile offline cache unavailable', error));
    });
  }
}
