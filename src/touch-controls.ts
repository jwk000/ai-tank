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
    <div id="touch-pad" class="hidden" aria-hidden="true"><div id="touch-stick"></div></div>
    <div class="touch-actions">
      <button type="button" id="touch-aim" data-code="AltLeft" aria-label="按住瞄准" title="按住瞄准">
        <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="9"/><path d="M16 2v9m0 10v9M2 16h9m10 0h9"/></svg>
      </button>
      <button type="button" id="touch-dash" data-code="ShiftLeft" aria-label="冲刺" title="冲刺">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19 2L6 18h9l-2 12 13-18h-9z"/></svg>
      </button>
      <button type="button" id="touch-fire" data-code="Space" aria-label="开火" title="开火">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 24V12c0-5 5-10 5-10s5 5 5 10v12zM10 28h12M11 20h10"/></svg>
      </button>
    </div>`;
  document.body.append(root);
  const pad = document.getElementById('touch-pad')!;
  const thumb = document.getElementById('touch-stick')!;
  const canvas = document.getElementById('arena')!;
  const hud = document.getElementById('battle-hud')!;
  const overlay = document.getElementById('overlay')!;
  const pointers = new Map<number, { element: HTMLElement; codes: string[] }>();
  let pressed = new Set<string>();
  let stick: { id: number; x: number; y: number } | null = null;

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
    hideStick();
    syncKeys();
    for (const [id, pointer] of captured) {
      if (pointer.element.hasPointerCapture(id)) pointer.element.releasePointerCapture(id);
    }
  }
  function hideStick() {
    stick = null;
    pad.classList.add('hidden');
  }
  function padCodes(event: PointerEvent): string[] {
    if (!stick) return [];
    const x = event.clientX - stick.x, y = event.clientY - stick.y;
    const limit = (pad.clientWidth - thumb.clientWidth) / 2;
    const distance = Math.hypot(x, y);
    const scale = distance > limit ? limit / distance : 1;
    thumb.style.transform = `translate(${x * scale}px, ${y * scale}px)`;
    return directionKeys(x, y, limit);
  }
  function overHud(event: PointerEvent) {
    if (hud.classList.contains('hidden')) return false;
    const rect = hud.getBoundingClientRect();
    return event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }
  for (const element of [canvas, ...root.querySelectorAll<HTMLElement>('[data-code]')]) {
    element.addEventListener('pointerdown', event => {
      if (event.button !== 0 || root.classList.contains('hidden')) return;
      if (element === canvas && (stick || overHud(event))) return;
      event.preventDefault();
      if (element === canvas) {
        stick = { id: event.pointerId, x: event.clientX, y: event.clientY };
        pad.style.left = `${stick.x}px`;
        pad.style.top = `${stick.y}px`;
        thumb.style.transform = 'translate(0px, 0px)';
        pad.classList.remove('hidden');
      }
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { element, codes: element === canvas ? [] : [element.dataset.code!] });
      syncKeys();
    });
    element.addEventListener('pointermove', event => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer || pointer.element !== canvas) return;
      pointer.codes = padCodes(event);
      syncKeys();
    });
    element.addEventListener('pointerup', event => {
      pointers.delete(event.pointerId);
      if (stick?.id === event.pointerId) hideStick();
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
