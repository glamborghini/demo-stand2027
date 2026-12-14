import { motion } from './mmb/scene-time.mjs';

const wordDuration = 550;
const wordInterval = 25;
const prose = 'p, h2, strong';
const grouped = 'figure, table, [data-answer-step="chips"], .mmb-reminder-footer';

// Keep links and hard spaces intact, so the final layout is present from the first frame.
function splitWords(block) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const words = [];
  for (const node of nodes) {
    if (!node.textContent.trim()) continue;
    const tokens = node.textContent.split(/([^\S\u00a0\u202f]+)/u);
    node.replaceWith(...tokens.map(token => {
      if (!token.trim()) return token;
      const word = document.createElement('span');
      word.dataset.chatWord = '';
      word.textContent = token;
      words.push(word);
      return word;
    }));
  }
  return words;
}

// A reply may contain paragraphs nested alongside a table, chips or another action.
// Schedule all of its parts before the first paint, in transcript order.
export async function revealChatReply(parts, signal, groupInterval = 150, startDelay = 0) {
  signal.throwIfAborted();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let delay = startDelay;
  const blocks = [];
  const animations = [];
  function schedule(part) {
    if (part.matches(prose)) {
      const words = splitWords(part);
      blocks.push({ part, words });
      for (const word of words) {
        animations.push(motion(word, [
          { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' },
        ], wordDuration, signal, 'cubic-bezier(.22,1,.36,1)', delay));
        delay += wordInterval;
      }
    } else if (!part.matches(grouped) && part.querySelector(prose)) {
      Array.from(part.children).forEach(schedule);
    } else {
      animations.push(motion(part, [{ opacity: 0 }, { opacity: 1 }], 360, signal, 'ease-out', delay));
      delay += groupInterval;
    }
  }
  try {
    Array.from(parts).forEach(schedule);
    await Promise.all(animations);
  } finally {
    for (const { part, words } of blocks) {
      for (const word of words) word.replaceWith(word.textContent);
      part.normalize();
    }
  }
}
