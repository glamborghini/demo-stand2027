// Both role pickers open their selected card into the same player window.
export const cardRevealDuration = 350;

export function cardRevealProgress(elapsedMs) {
  const t = Math.min(1, Math.max(0, elapsedMs / cardRevealDuration));
  return 1 - (1 - t) ** 3;
}

export function measureCardReveal(surface, windowElement) {
  const start = surface.getBoundingClientRect();
  const end = windowElement.getBoundingClientRect();
  const stage = windowElement.closest('#stage') ?? windowElement;
  return {
    start, end,
    x: start.left - end.left, y: start.top - end.top,
    radius: parseFloat(getComputedStyle(surface).borderTopLeftRadius),
    endRadius: parseFloat(getComputedStyle(stage).borderBottomLeftRadius),
    initialScale: Math.max(start.width / end.width, start.height / end.height),
  };
}

export function drawCardReveal(geometry, p, mask, incoming, cover) {
  const { start, end, x, y, radius, endRadius, initialScale } = geometry;
  const remaining = 1 - p;
  const left = x * remaining;
  const top = y * remaining;
  const right = (end.width - x - start.width) * remaining;
  const bottom = (end.height - y - start.height) * remaining;
  const width = end.width - left - right;
  const height = end.height - top - bottom;
  const corner = radius * remaining + endRadius * p;
  mask.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${corner}px)`;
  const scale = initialScale * remaining + p;
  const dx = left + (width - end.width * scale) / 2;
  incoming.style.transform = `translate(${dx}px, ${top}px) scale(${scale})`;
  const zoom = Math.max(width / start.width, height / start.height) * (1 + .16 * p);
  cover.style.transform = `translate(${left + width / 2}px, ${top + height / 2}px) scale(${zoom}) translate(-50%, -50%)`;
  cover.style.opacity = String(Math.max(0, 1 - p * 1.28));
}
