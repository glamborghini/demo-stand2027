const characterStyle = './mmb/character/player.min.css';
export const dashboardStyles = [
  './dashboard.css', characterStyle, './mmb/login.css', './mmb/accountant.css',
  './mmb/dashboard-tour.css', './mmb/role-transition.css', './ksb/dashboard.css',
];

const dashboards = () => import('./dashboard.mjs');
const tour = async (page, signal) => (await import('../mmb/dashboard-tour.mjs')).playDashboardTour(page, signal);
const boss = {
  status: 'done', alt: 'Главная — Альфа-Босс', styles: dashboardStyles,
  create: async () => (await dashboards()).createBossDashboard(),
  enter: async (page, signal) => (await dashboards()).enterBoss(page, signal),
  onNext: tour,
};

export function openingSlides(login) {
  return [
    login,
    {
      firstLogin: true,
      status: 'done', alt: 'Первый вход и настройка Альфа-Босса',
      styles: ['./mmb/login.css', characterStyle, './mmb/intro.css', './ksb/onboarding.css'],
      autoAdvance: true,
      create: async () => (await import('./onboarding.mjs')).createOnboarding(),
      enter: async (page, signal) => (await import('./onboarding.mjs')).playOnboarding(page, signal),
    },
    boss,
    {
      status: 'done', alt: 'Выбор финансового эксперта', styles: dashboardStyles,
      continues: boss, create: boss.create,
      onNext: async (page, signal) => (await dashboards()).switchToExpert(page, signal),
    },
    {
      status: 'done', alt: 'Главная — Финансовый эксперт', styles: dashboardStyles,
      create: async () => (await dashboards()).createExpertDashboard(),
      enter: async (page, signal) => (await dashboards()).enterExpert(page, signal),
      onNext: tour,
    },
  ];
}
