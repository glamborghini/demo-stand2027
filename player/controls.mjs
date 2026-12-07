// Ported from the previous stand's PickerCard and MultipleControls.
export function createPlaybackButton(direction) {
  const isBack = direction === 'back';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `nav-button nav-${direction}`;
  if (isBack) button.classList.add('glass-surface');
  button.setAttribute('aria-label', isBack ? 'Назад' : 'Далее');
  button.innerHTML = `<img src="./media/arrow-${direction}.svg" alt="" width="32" height="32">`;
  if (!isBack) {
    const finish = document.createElement('span');
    finish.textContent = 'Завершить';
    button.append(finish);
  }
  return button;
}

export function createRoleCard(role) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'role-card';
  button.dataset.role = role.id;
  button.style.setProperty('--role-color', role.color);

  const portrait = new Image(744, 1062);
  portrait.src = role.portrait;
  portrait.alt = '';
  portrait.decoding = 'async';
  const label = document.createElement('span');
  label.textContent = role.title;
  button.append(portrait, label);
  return button;
}
