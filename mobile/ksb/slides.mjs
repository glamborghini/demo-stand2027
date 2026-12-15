import { openingSlides } from './onboarding-slides.mjs';
import { chatSlides } from './chat-slides.mjs';
import { forecastSlides } from './forecast-slides.mjs';

const banks = () => import('./multibank.mjs');
const connectedDashboard = async () => (await banks()).createConnectedDashboard();

export function ksbSlides(login) {
  const opening = openingSlides(login);
  const expert = opening.at(-1);
  const afterTour = {
    continues: expert, create: expert.create,
    styles: [...expert.styles, './ksb/multibank.css'],
    status: 'done',
    alt: 'Главная финансового эксперта после прокрутки',
    warm: banks,
    onNext: async (page, signal) => (await banks()).showOffer(page, signal),
  };
  const offer = {
    continues: afterTour,
    styles: afterTour.styles,
    status: 'done',
    alt: 'Предложение подключить мультибанк',
    create: async () => (await banks()).createOfferDashboard(),
    onNext: async (page, signal) => (await banks()).playConnection(page, signal),
  };
  const chat = chatSlides(offer, connectedDashboard);
  return [...opening, afterTour, offer, ...chat, ...forecastSlides(chat.at(-1), connectedDashboard)];
}
