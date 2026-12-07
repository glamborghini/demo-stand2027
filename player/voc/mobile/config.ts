import type { Conversation } from '../conversation';

// Coordinates use the 440 × 856 app frame, inside the separate stand controls.
const panelHeights = [0, 231, 421, 421, 570];

export const mobileGeometry = {
  closed: { left: 373, bottom: 22, width: 59, height: 59, radius: 29.5 },
  open(step: number) {
    return { left: 8, bottom: 95, width: 424, height: panelHeights[step], radius: 32 };
  },
};

export const mobileConversation: Conversation = {
  greeting: {
    title: 'Насколько легко вам было сформировать выписку в интернет-банке?',
    text: 'Ваше мнение — это важно',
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
