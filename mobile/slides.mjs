import { ksbSlides } from './ksb/slides.mjs';

const loginStyle = './mmb/login.css';
const characterStyle = './mmb/character/player.min.css';

const login = {
  styles: [loginStyle],
  status: 'done',
  alt: 'Вход по биометрии',
  create: async () => (await import('./mmb/login.mjs')).createLogin(),
  enter: async (page, signal) => (await import('./mmb/login.mjs')).enterLogin(page, signal),
  onNext: async (page, signal) => (await import('./mmb/login.mjs')).playLogin(page, signal),
};
const firstLogin = {
  firstLogin: true,
  styles: [loginStyle, characterStyle, './mmb/intro.css'],
  status: 'done',
  alt: 'Первый вход и выбор вида главной',
  create: async () => (await import('./mmb/intro.mjs')).createIntro(),
  autoAdvance: true,
  enter: async (page, signal) => (await import('./mmb/intro.mjs')).playIntro(page, signal),
};
const accountant = {
  styles: [characterStyle, loginStyle, './dashboard.css', './mmb/accountant.css', './mmb/dashboard-tour.css', './mmb/role-transition.css'],
  status: 'done',
  alt: 'Дашборд бухгалтера',
  create: async () => (await import('./mmb/dashboard-tour.mjs')).createAccountant(),
  enter: async (page, signal) => (await import('./mmb/accountant.mjs')).enterAccountantBalance(page, signal),
  onNext: async (page, signal) => (await import('./mmb/dashboard-tour.mjs')).playDashboardTour(page, signal),
};
const roleChoice = {
  continues: accountant,
  create: accountant.create,
  styles: accountant.styles,
  status: 'done',
  alt: 'Выбор роли на дашборде бухгалтера',
  onNext: async (page, signal) => (await import('./mmb/role-transition.mjs')).playRoleTransition(page, signal),
};
const entrepreneur = {
  styles: [characterStyle, loginStyle, './mmb/accountant.css', './mmb/dashboard.css', './mmb/dashboard-tour.css',
    './mmb/rewards-chat.css', './mmb/rewards-exchange.css', './mmb/voc.css',
    './mmb/operations.css', './mmb/operations-feed.css', './mmb/lapas-card.css'],
  status: 'done',
  alt: 'Дашборд предпринимателя',
  create: async () => (await import('./mmb/dashboard.mjs')).createDashboard(),
  enter: async (page, signal) => (await import('./mmb/dashboard.mjs')).enterDashboard(page, signal),
  onNext: accountant.onNext,
};
const entrepreneurAfterTour = {
  continues: entrepreneur,
  create: entrepreneur.create,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Дашборд предпринимателя после прокрутки',
  warm: async page => (await import('./mmb/rewards-chat.mjs')).warmRewardsChat(page),
  onNext: async (page, signal) => (await import('./mmb/rewards-chat.mjs')).openCompactChat(page, signal),
};
const compactChat = {
  continues: entrepreneurAfterTour,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Компактный чат с Альфа-Интеллектом',
  create: async () => {
    const page = await entrepreneur.create();
    (await import('./mmb/rewards-chat.mjs')).setCompactChat(page);
    return page;
  },
  onNext: async (page, signal) => (await import('./mmb/rewards-chat.mjs')).expandChatAndReply(page, signal),
};
const answeredChat = {
  continues: compactChat,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Ответ помощника об обмене баллов на рубли',
  warm: page => Promise.all([
    import('./mmb/rewards-exchange.mjs').then(scene => scene.warmExchange(page)),
    import('./mmb/lapas-card.mjs').then(scene => scene.warmLapasVideo()),
  ]),
  create: async () => {
    const page = await entrepreneur.create();
    (await import('./mmb/rewards-chat.mjs')).setAnsweredChat(page);
    return page;
  },
  onNext: async (page, signal) => (await import('./mmb/rewards-exchange.mjs')).playExchange(page, signal),
};
const assistantStyles = [...entrepreneur.styles, './ksb/chat.css', './mmb/reminder-chat.css',
  './mmb/payroll-plan.css', './mmb/payroll-transfer.css'];
const surveyQuestion = {
  continues: answeredChat,
  styles: assistantStyles,
  status: 'done',
  alt: 'Опрос об обмене баллов на рубли',
  create: async () => {
    const { afterExchange } = await import('./mmb/account-balance.mjs');
    return (await import('./mmb/dashboard.mjs')).createDashboard(afterExchange);
  },
  arrive: async (page, signal) => (await import('./mmb/voc.mjs')).openSurvey(page, signal),
  onNext: async (page, signal) => (await import('./mmb/voc.mjs')).rateSurvey(page, signal),
  lockPlayback: true,
};
const reminderOffer = {
  continues: surveyQuestion,
  styles: assistantStyles,
  status: 'done',
  alt: 'Предложение настроить напоминание о баллах',
  create: async () => {
    const page = await surveyQuestion.create();
    (await import('./mmb/voc.mjs')).mountReminderOffer(page);
    return page;
  },
  onNext: async (page, signal) => (await import('./mmb/reminder-chat.mjs')).playReminder(page, signal),
  lockPlayback: true,
};
const reminderReady = {
  continues: reminderOffer,
  styles: assistantStyles,
  status: 'done',
  alt: 'Напоминание о 3 000 баллах настроено',
  create: async () => (await import('./mmb/reminder-chat.mjs')).createReminderPage(),
  arrive: async page => (await import('./mmb/reminder-chat.mjs')).alignReminder(page),
  warm: async page => (await import('./mmb/operations.mjs')).warmOperations(page),
  onNext: async (page, signal) => (await import('./mmb/reminder-chat.mjs')).playPayroll(page, signal),
  lockPlayback: true,
};
const operationsDashboard = {
  continues: reminderReady,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Дашборд предпринимателя с таббаром',
  create: async () => (await import('./mmb/operations.mjs')).createOperationsDashboard(),
  prepareNext: async (page, signal) => (await import('./mmb/operations.mjs')).prepareOperations(page, signal),
  onNext: async (page, signal) => (await import('./mmb/operations.mjs')).playOperations(page, signal),
};
const companyCard = {
  continues: operationsDashboard,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Карточка LAPA’S с видео',
  create: async () => (await import('./mmb/lapas-card.mjs')).createCardPage(false),
  onNext: async (page, signal) => (await import('./mmb/lapas-card.mjs')).showRanking(page, signal),
  lockPlayback: true,
};
const companyRanking = {
  continues: companyCard,
  styles: entrepreneur.styles,
  status: 'done',
  alt: 'Рейтинг магазинов товаров для животных',
  create: async () => (await import('./mmb/lapas-card.mjs')).createCardPage(true),
};
export const slides = {
  mmb: [login, firstLogin, accountant, roleChoice, entrepreneur, entrepreneurAfterTour, compactChat, answeredChat,
    surveyQuestion, reminderOffer, reminderReady, operationsDashboard, companyCard, companyRanking],
  ksb: ksbSlides(login),
};

// Read just the RIFF header and the first WebP chunk header. Later frames can
// be checked before going offline without expanding their pixels into memory.
async function validateWebP(blob) {
  const header = await blob.slice(0, 20).arrayBuffer();
  if (header.byteLength < 20) throw new Error('Incomplete WebP header');

  const text = String.fromCharCode(...new Uint8Array(header));
  const fields = new DataView(header);
  const declaredSize = 8 + fields.getUint32(4, true);
  const firstChunkSize = fields.getUint32(16, true);
  const firstChunkEnd = 20 + firstChunkSize + firstChunkSize % 2;
  const isWebP = text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP'
    && ['VP8 ', 'VP8L', 'VP8X'].includes(text.slice(12, 16));
  if (!isWebP || !firstChunkSize || firstChunkEnd > declaredSize || declaredSize > blob.size) {
    throw new Error('Invalid WebP file');
  }
}

export function createSlideLoader() {
  // Object URLs retain compressed files for the lifetime of this open player.
  const files = new Map();
  const decoded = new Map();
  const decoding = new Map();
  const retryFromNetwork = new Set();
  const queue = [];
  let active = 0;
  const pages = new Map();
  const artworkFailures = new Map();
  const stylesheets = new Map();

  function loadStylesheet(path) {
    if (!stylesheets.has(path)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL(path, import.meta.url).href;
      const ready = new Promise((resolve, reject) => {
        const fail = () => reject(new Error('Unable to load scene stylesheet: ' + path));
        const timer = setTimeout(fail, 30_000);
        link.onload = () => { clearTimeout(timer); resolve(); };
        link.onerror = () => { clearTimeout(timer); fail(); };
        document.head.append(link);
      }).catch(error => {
        link.remove();
        stylesheets.delete(path);
        throw error;
      });
      stylesheets.set(path, ready);
    }
    return stylesheets.get(path);
  }

  async function buildPage(frame) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Scene preparation timed out')), 30_000);
    });
    try {
      const page = frame.create ? await Promise.race([frame.create(), timeout]) : document.importNode(
        document.getElementById(frame.template).content.firstElementChild, true,
      );
      const artwork = Array.from(page.querySelectorAll('img:not([data-optional-art])'), async img => {
        const url = img.src;
        const attempts = artworkFailures.get(url) ?? 0;
        if (attempts) {
          const retryUrl = new URL(url);
          retryUrl.searchParams.set('retry', attempts);
          img.src = retryUrl.href;
        }
        try {
          await img.decode();
          artworkFailures.delete(url);
        } catch (error) {
          artworkFailures.set(url, attempts + 1);
          throw error;
        }
      });
      const fonts = [400, 500].map(weight => document.fonts.load(weight + ' 16px "Alfa Interface Sans"'));
      await Promise.race([Promise.all([...artwork, ...fonts]), timeout]);
      return page;
    } finally {
      clearTimeout(timer);
    }
  }

  function prepareStyles(frame) {
    return Promise.all((frame.styles ?? []).map(loadStylesheet));
  }

  function preparePage(frame) {
    if (!pages.has(frame)) {
      const styles = prepareStyles(frame);
      pages.set(frame, Promise.all([buildPage(frame), styles]).then(([page]) => page).catch(error => {
        pages.delete(frame);
        throw error;
      }));
    }
    return pages.get(frame);
  }

  async function download({ src, resolve, reject }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(src, {
        cache: retryFromNetwork.has(src) ? 'reload' : 'default',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Slide request failed (${response.status})`);
      const blob = await response.blob();
      await validateWebP(blob);
      const url = URL.createObjectURL(blob);
      retryFromNetwork.delete(src);
      resolve(url);
    } catch (error) {
      controller.abort();
      files.delete(src);
      retryFromNetwork.add(src);
      reject(error);
    } finally {
      clearTimeout(timeout);
      active--;
      runQueue();
    }
  }

  function runQueue() {
    while (active < 2 && queue.length) {
      active++;
      void download(queue.shift());
    }
  }

  function request(src) {
    if (!files.has(src)) {
      const file = new Promise((resolve, reject) => {
        queue.push({ src, resolve, reject });
      });
      files.set(src, file);
    }
    return files.get(src);
  }

  function prioritize(sources) {
    const order = new Map(sources.map((src, index) => [src, index]));
    const other = sources.length;
    queue.sort((a, b) => (order.get(a.src) ?? other) - (order.get(b.src) ?? other));
    runQueue();
  }

  function decode(src) {
    const cached = decoded.get(src);
    if (cached) {
      decoded.delete(src);
      decoded.set(src, cached);
      return Promise.resolve(cached);
    }
    const pending = decoding.get(src);
    if (pending) return pending;

    const file = request(src);
    const ready = file.then(async url => {
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      try {
        await image.decode();
      } catch (error) {
        if (files.get(src) === file) {
          files.delete(src);
          retryFromNetwork.add(src);
          URL.revokeObjectURL(url);
        }
        throw error;
      }
      decoded.set(src, image);
      if (decoded.size > 2) decoded.delete(decoded.keys().next().value);
      return image;
    }).finally(() => decoding.delete(src));

    decoding.set(src, ready);
    return ready;
  }

  function load(frame) {
    if (frame.template || frame.create) return preparePage(frame);
    const src = typeof frame === 'string' ? frame : frame.src;
    const ready = decode(src);
    prioritize([src]);
    return ready;
  }

  function prepare(frames, index) {
    const upcoming = frames.slice(index);
    const sources = upcoming.filter(frame => frame.src).map(frame => frame.src);
    const ready = upcoming.map((frame, distance) => {
      const resource = frame.template || frame.create ? preparePage(frame)
        : distance < 2 ? decode(frame.src) : request(frame.src);
      // A slow tail must not keep earlier decoded images alive in allSettled.
      return resource.then(() => undefined);
    });
    prioritize(sources);
    return Promise.allSettled(ready);
  }

  // Animated scenes must start with fresh DOM when the presenter returns.
  function consume(frame) {
    pages.delete(frame);
  }

  return { load, prepare, prepareStyles, consume };
}
