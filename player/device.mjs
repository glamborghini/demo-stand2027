export function detectDevice({ userAgent, maxTouchPoints }) {
  // iPadOS desktop browsing can report the same user agent as macOS.
  if (/iPad|Tablet/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) {
    return 'tablet';
  }
  if (/iPhone|iPod|Mobi/i.test(userAgent)) return 'phone';
  if (/Android/i.test(userAgent)) return 'tablet';
  return 'desktop';
}
