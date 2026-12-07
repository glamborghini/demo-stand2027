import { createRoleCard } from './controls.mjs';

export function createRoleBackdrop(role) {
  const backdrop = document.createElement('div');
  backdrop.className = 'role-backdrop';
  backdrop.dataset.role = role.id;
  backdrop.style.setProperty('--role-color', role.color);
  return backdrop;
}

export function createRolePicker(view, roles, onConfirm) {
  const grid = view.querySelector('.role-grid');
  const backdrops = view.querySelector('.role-backdrops');
  const preview = view.querySelector('.role-preview');
  const status = view.querySelector('.role-preview-status');
  const confirm = view.querySelector('.role-confirm');
  const entries = new Map();
  let selected;
  let presented;

  function reveal(entry) {
    if (presented === entry) return;
    if (presented) {
      presented.backdrop.classList.remove('is-current');
      presented.panel.classList.remove('is-current');
    }
    presented = entry;
    entry.backdrop.classList.add('is-current');
    entry.panel.classList.add('is-current');
    status.textContent = entry.role.description;
  }

  function loadPhoto(entry) {
    if (entry.ready) return entry.ready;
    entry.photo.src = entry.role.hero;
    entry.ready = entry.photo.decode().catch(() => {
      entry.photo.classList.add('role-photo-fallback');
      entry.photo.src = entry.role.portrait;
      return entry.photo.decode().catch(() => {});
    });
    return entry.ready;
  }

  function select(role) {
    const entry = entries.get(role.id);
    if (selected === entry) return;
    selected?.card.setAttribute('aria-pressed', 'false');
    selected = entry;
    entry.card.setAttribute('aria-pressed', 'true');

    // Keep the outgoing preview in place while the incoming portrait decodes.
    confirm.disabled = true;
    const ready = loadPhoto(entry);
    if (view.hidden || !presented) reveal(entry);
    void ready.then(() => {
      if (selected !== entry) return;
      reveal(entry);
      confirm.disabled = false;
    });
  }

  function bringCardIntoView() {
    const { card } = selected;
    if (grid.scrollWidth > grid.clientWidth) {
      grid.scrollLeft = card.offsetLeft - entries.values().next().value.card.offsetLeft;
    }
  }

  for (const role of roles) {
    const card = createRoleCard(role);
    card.setAttribute('aria-pressed', 'false');
    card.addEventListener('click', () => select(role));
    grid.append(card);

    const backdrop = createRoleBackdrop(role);
    backdrops.append(backdrop);

    const panel = document.createElement('div');
    panel.className = 'role-preview-panel';
    panel.dataset.role = role.id;
    const slot = document.createElement('div');
    slot.className = 'role-photo-slot';
    const crop = document.createElement('div');
    crop.className = 'role-photo-crop';
    const photo = new Image();
    photo.alt = '';
    photo.decoding = 'async';
    const description = document.createElement('p');
    description.className = 'role-description';
    description.textContent = role.description;
    crop.append(photo);
    slot.append(crop);
    panel.append(slot, description);
    preview.append(panel);
    entries.set(role.id, { role, card, backdrop, panel, photo });
  }

  confirm.addEventListener('click', () => onConfirm(selected.role));

  return {
    select,
    afterOpening() {
      bringCardIntoView();
      for (const entry of entries.values()) loadPhoto(entry);
    },
    cardFor(role) {
      return entries.get(role.id).card;
    },
    markViewed(role) {
      const { card } = entries.get(role.id);
      if (card.querySelector('.role-card-watched')) return;
      const badge = document.createElement('span');
      badge.className = 'role-card-watched glass-surface';
      badge.textContent = 'Просмотрено';
      card.append(badge);
    },
  };
}
