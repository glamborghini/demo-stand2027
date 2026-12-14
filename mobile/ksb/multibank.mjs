import { playTapRing } from '../mmb/login.mjs';
import { motion } from '../mmb/rewards-chat.mjs';
import { createExpertDashboard } from './dashboard.mjs';

const media = new URL('../media/ksb/multibank/', import.meta.url);
const asset = file => new URL(file, media).href;
const travel = [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }];
const fade = [{ opacity: 0 }, { opacity: 1 }];

function mountOffer(page) {
  const overlay = document.createElement('section');
  overlay.className = 'ksb-bank-overlay';
  overlay.setAttribute('aria-label', 'Предложение подключить мультибанк');
  overlay.innerHTML = `<div class="ksb-bank-scrim"></div>
    <div class="ksb-bank-sheet">
      <span class="ksb-bank-close"><img src="${asset('close.svg')}" alt="Закрыть"></span>
      <div class="ksb-bank-copy">
        <div class="ksb-bank-logos" aria-hidden="true">
          <img class="ksb-alfa-logo" src="${asset('alfa-tile.png')}" alt="">
          <span class="ksb-sber-logo"><img src="${asset('sber-sign.svg')}" alt=""></span>
          <img class="ksb-vtb-logo" src="${asset('vtb-tile.svg')}" alt="">
        </div>
        <h2>Все счета в одном банке</h2>
        <p>Покажем остатки, обороты<br>и историю платежей</p>
      </div>
      <div class="ksb-bank-connect"><span>Подключить</span></div>
    </div>`;
  page.append(overlay);
  return overlay;
}

async function moveOffer(overlay, signal, closing) {
  overlay.toggleAttribute('data-closing', closing);
  const sequence = frames => closing ? frames.slice().reverse() : frames;
  await Promise.all([
    motion(overlay.querySelector('.ksb-bank-sheet'), sequence(travel), 540, signal),
    motion(overlay.querySelector('.ksb-bank-scrim'), sequence(fade), 540, signal),
  ]);
}

export async function showOffer(page, signal) {
  signal.throwIfAborted();
  await moveOffer(mountOffer(page), signal, false);
}

export function createOfferDashboard() {
  const page = createExpertDashboard();
  mountOffer(page);
  return page;
}

function bankBadge(bank) {
  const badge = document.createElement('span');
  badge.className = 'ksb-bank-badge ksb-badge-' + bank;
  const logo = document.createElement('img');
  logo.src = asset(bank + '-badge.svg');
  logo.alt = { alfa: 'Альфа-Банк', sber: 'Сбер', vtb: 'ВТБ' }[bank];
  badge.append(logo);
  return badge;
}

function bankRow(bank, amount, account) {
  const shell = document.createElement('div');
  shell.className = 'ksb-bank-row-reveal';
  shell.innerHTML = `<div class="accounts-row">
    <div class="accounts-currency"><img src="${new URL('../media/dashboard/ruble.svg', import.meta.url)}" alt=""></div>
    <div class="accounts-description">
      <span class="accounts-amount"><strong>${amount[0]}</strong>${amount[1]} ₽</span>
      <span class="accounts-text">Расчётный ··${account}</span>
    </div></div>`;
  shell.querySelector('.accounts-currency').append(bankBadge(bank));
  return shell;
}

function connectAccounts(page) {
  const widget = page.querySelector('[data-ksb-accounts]');
  const [existing, credit] = widget.querySelectorAll('.accounts-row');
  const badge = bankBadge('alfa');
  existing.querySelector('.accounts-currency').append(badge);
  const added = [
    bankRow('sber', ['3 800 000', ',00'], '6322'),
    bankRow('vtb', ['1 299 922', ',00'], '4884'),
  ];
  credit.before(...added);
  const summary = document.createElement('span');
  summary.className = 'ksb-bank-summary';
  for (const bank of ['alfa', 'sber', 'vtb']) summary.append(bankBadge(bank));
  const balance = page.querySelector('.accounts-balance');
  balance.firstElementChild.textContent = 'Рубли в 3 банках';
  balance.querySelector('.accounts-total').textContent = '76 950 710,30 ₽';
  balance.querySelector('.accounts-muted').textContent = 'на 20 счетах в 3 компаниях';
  balance.append(summary);
  const assistant = page.querySelector('[data-ksb-assistant]');
  assistant.hidden = false;
  page.dataset.banksConnected = '';
  return { added, assistant, summary, badge };
}

export function createConnectedDashboard() {
  const page = createExpertDashboard();
  connectAccounts(page);
  return page;
}

export async function playConnection(page, signal) {
  const offer = page.querySelector('.ksb-bank-overlay');
  await playTapRing(offer.querySelector('.ksb-bank-connect'), signal, { stationaryRelease: true });
  const nav = page.querySelector('.company-nav');
  const navGeometry = () => {
    const { height, paddingTop } = getComputedStyle(nav);
    return { height, paddingTop };
  };
  const initialNav = navGeometry();
  const { added, assistant, summary, badge } = connectAccounts(page);
  const reveal = [{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }];
  const tracks = added.flatMap((shell, index) => {
    const row = shell.firstElementChild;
    const delay = index * 160;
    return [
      motion(shell, [{ height: '0px' }, { height: getComputedStyle(row).height }], 680, signal, 'cubic-bezier(.33,0,.2,1)', delay),
      motion(row, reveal, 480, signal, 'ease-out', delay + 170),
    ];
  });
  await Promise.all([
    moveOffer(offer, signal, true),
    ...tracks,
    motion(nav, [initialNav, navGeometry()], 680, signal),
    motion(page.querySelector('.ksb-status'), fade, 380, signal),
    motion(assistant, fade, 380, signal, 'ease-out', 340),
    motion(summary, fade, 320, signal),
    motion(badge, fade, 320, signal),
  ]);
  offer.remove();
}
