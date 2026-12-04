export function directionKeys(x: number, y: number, radius: number): string[] {
  if (Math.hypot(x, y) < radius * 0.22) return [];
  const sector = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  return [
    ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
    ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
  ][sector];
}

export function installTouchControls() {
  if (new URLSearchParams(location.search).get('android') !== '1') return;
  document.documentElement.classList.add('android-game');
  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.className = 'hidden';
  root.setAttribute('aria-label', '横屏触控操作');
  root.innerHTML = `
    <button type="button" id="touch-menu" data-code="Escape">暂停 / 房间</button>
    <div id="touch-pad" aria-label="拖动方向区移动，按住瞄准时转动炮管"><span>↖ ↑ ↗<br>← 移动 →<br>↙ ↓ ↘</span></div>
    <div class="touch-actions">
      <button type="button" id="touch-aim" data-code="AltLeft">按住瞄准</button>
      <button type="button" id="touch-dash" data-code="ShiftLeft">冲刺</button>
      <button type="button" id="touch-fire" data-code="Space">开火</button>
    </div>`;
  document.body.append(root);
  const pad = document.getElementById('touch-pad')!;
  const overlay = document.getElementById('overlay')!;
  const pointers = new Map<number, { element: HTMLElement; codes: string[] }>();
  let pressed = new Set<string>();

  function syncKeys() {
    const next = new Set([...pointers.values()].flatMap(pointer => pointer.codes));
    const previous = pressed;
    pressed = next;
    for (const code of previous) {
      if (!next.has(code)) window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    }
    for (const code of next) {
      if (!previous.has(code)) window.dispatchEvent(new KeyboardEvent('keydown', {
        code, key: code === 'AltLeft' ? 'Alt' : code, bubbles: true,
        altKey: next.has('AltLeft'),
      }));
    }
  }
  function clear() {
    const captured = [...pointers];
    pointers.clear();
    syncKeys();
    for (const [id, pointer] of captured) {
      if (pointer.element.hasPointerCapture(id)) pointer.element.releasePointerCapture(id);
    }
  }
  function padCodes(event: PointerEvent): string[] {
    const rect = pad.getBoundingClientRect();
    return directionKeys(event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2, rect.width / 2);
  }
  for (const element of [pad, ...root.querySelectorAll<HTMLElement>('[data-code]')]) {
    element.addEventListener('pointerdown', event => {
      event.preventDefault();
      if (root.classList.contains('hidden')) return;
      if (element === pad && [...pointers.values()].some(pointer => pointer.element === pad)) return;
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { element, codes: element === pad ? padCodes(event) : [element.dataset.code!] });
      syncKeys();
    });
    element.addEventListener('pointermove', event => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer || pointer.element !== pad) return;
      pointer.codes = padCodes(event);
      syncKeys();
    });
    element.addEventListener('pointerup', event => {
      pointers.delete(event.pointerId);
      syncKeys();
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    });
    element.addEventListener('pointercancel', clear);
    element.addEventListener('lostpointercapture', event => {
      if (pointers.has(event.pointerId)) clear();
    });
    element.addEventListener('contextmenu', event => event.preventDefault());
  }
  function syncPanel() {
    const hidden = !overlay.classList.contains('hidden');
    root.classList.toggle('hidden', hidden);
    // 面板切换与新对局都释放触点，避免按住的手指恢复成旧操作。
    clear();
  }
  new MutationObserver(syncPanel).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  syncPanel();
}
