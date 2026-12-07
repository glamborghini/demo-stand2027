export type Conversation = {
  greeting: { title: string; text?: string };
  finalGreeting?: { title: string; text?: string };
  prompt: { title: string; text?: string };
  comment: string;
  reply: { title: string; text?: string; instructions: readonly string[] };
  suggestions?: readonly string[];
};

export const desktopConversation: Conversation = {
  greeting: {
    title: 'Насколько легко вам было сформировать выписку в интернет-банке?',
    text: 'Ваше мнение — это важно',
  },
  finalGreeting: {
    title: 'Насколько вы довольны интернет-банком для бизнеса?',
    text: 'Ваше мнение — это важно',
  },
  prompt: {
    title: 'Расскажите подробнее, что пошло не так',
    text: 'Поможем в чате Альфа-Интеллекта. Если нужен звонок — менеджер перезвонит',
  },
  comment: 'Не смог найти в выписке операции по депозитному счету',
  reply: {
    title: 'Спасибо, что поделились!',
    text: 'Понимаю, как неприятно, когда нужные операции не попадают в выписку. Скорее всего причина в фильтрах — не выбран депозитный счёт или период не охватывает нужные даты',
    instructions: [
      'Откройте раздел «Выписка» → Исполненные операции',
      'В строке фильтров выберите «Счёт» и укажите ваш депозитный счёт',
      'Установите период, включающий даты интересующих операций',
      'Нажмите «Скачать выписку» и проверьте полученный файл',
    ],
  },
  suggestions: ['Помогло', 'Не помогло'],
};

export type Point = { left: number; top: number };
export type Phase = 'rest' | 'rating' | 'send-rating' | 'wait-rating' | 'typing' | 'send-comment' | 'wait-comment';

export type Pose = {
  step: number;
  phase: Phase;
  animate: boolean;
  draft: string;
  flightOrigin?: Point;
  onFlightComplete?: () => void;
};
