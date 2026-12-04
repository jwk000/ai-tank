export function installHudToggle() {
  const panel = document.getElementById('battle-hud')!;
  const button = document.createElement('button');
  button.id = 'hud-toggle';
  button.type = 'button';
  button.className = 'hud-toggle hidden';
  button.setAttribute('aria-controls', panel.id);
  document.body.append(button);
  let expanded = true;
  function update() {
    const hidden = panel.classList.contains('hidden');
    button.classList.toggle('hidden', hidden);
    panel.setAttribute('aria-hidden', String(hidden || !expanded));
  }
  function render() {
    panel.classList.toggle('is-collapsed', !expanded);
    button.classList.toggle('is-collapsed', !expanded);
    button.textContent = expanded ? '隐藏' : '查看';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? '隐藏战场状态面板' : '查看战场状态面板');
    update();
  }
  button.addEventListener('click', () => { expanded = !expanded; render(); });
  button.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'Enter') event.stopPropagation();
  });
  new MutationObserver(update).observe(panel, { attributes: true, attributeFilter: ['class'] });
  render();
}
