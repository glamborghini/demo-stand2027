import { playTapRing } from '../mmb/login.mjs';
import { motion } from '../mmb/rewards-chat.mjs';
import { createExpertDashboard } from './dashboard.mjs';
import { balanceRows, formatBalance } from './accounts.mjs';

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

const bankNames = { alfa: 'Альфа-Банк', vtb: 'ВТБ', sber: 'Сбер' };
const rubleIcon = new URL('../media/dashboard/ruble.svg', import.meta.url).href;

function cardStack(bank) {
  return `<span class="ksb-account-cards" aria-hidden="true">
    <span class="ksb-card-face"><img class="ksb-card-bank" src="${asset('card-' + bank + '.svg')}" alt="">
      <img class="ksb-card-mir" src="${asset('card-mir.svg')}" alt=""></span></span>`;
}

function accountRow({ bank, digits, balance }, hasCard) {
  const row = document.createElement('div');
  row.className = 'accounts-row ksb-connected-account';
  row.dataset.bank = bank;
  const [whole, fraction] = formatBalance(balance).split(',');
  row.innerHTML = `<span class="accounts-currency">
      <img src="${rubleIcon}" alt=""><span class="ksb-bank-badge"><img src="${asset(bank + '-badge.svg')}" alt="${bankNames[bank]}"></span>
    </span><span class="accounts-description">
      <span class="accounts-amount"><strong>${whole}</strong>,${fraction}</span>
      <span class="accounts-text">Рублёвый ··${digits}</span>
    </span>${hasCard ? cardStack(bank) : ''}`;
  return row;
}

function connectAccounts(page) {
  const widget = page.querySelector('[data-ksb-accounts]');
  const credit = widget.querySelector('[data-ksb-credit]');
  // The expanded mobile widget previews five accounts in the same order as the balance table.
  const accounts = balanceRows.slice(0, 5);
  const rows = accounts.map((account, index) => accountRow(account, account.bank !== accounts[index - 1]?.bank));
  widget.replaceChildren(...rows, credit);
  const assistant = page.querySelector('[data-ksb-assistant]');
  assistant.hidden = false;
  page.dataset.banksConnected = '';
  return { rows, assistant };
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
  const widget = page.querySelector('[data-ksb-accounts]');
  const initialHeight = getComputedStyle(widget).height;
  const { rows, assistant } = connectAccounts(page);
  const reveal = [{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }];
  await Promise.all([
    moveOffer(offer, signal, true),
    motion(widget, [{ height: initialHeight }, { height: getComputedStyle(widget).height }], 680, signal),
    ...rows.map((row, i) => motion(row, reveal, 480, signal, 'ease-out', i * 75)),
    motion(nav, [initialNav, navGeometry()], 680, signal),
    motion(page.querySelector('.ksb-status'), fade, 380, signal),
    motion(assistant, fade, 380, signal, 'ease-out', 340),
  ]);
  offer.remove();
}
