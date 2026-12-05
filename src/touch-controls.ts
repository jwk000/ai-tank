export function directionKeys(x: number, y: number, radius: number): string[] {
  if (Math.hypot(x, y) < radius * 0.22) return [];
  const sector = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  return [
    ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
    ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
  ][sector];
}

export function installTouchControls() {
  if (new URLSearchParams(location.search).get('android') !== '1' && !window.matchMedia('(pointer: coarse)').matches) return;
  document.documentElement.classList.add('android-game');
  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.className = 'hidden';
  root.setAttribute('aria-label', '横屏触控操作');
  root.innerHTML = `
    <button type="button" id="touch-menu" data-code="Escape">暂停 / 房间</button>
    <div id="touch-pad" class="touch-pad hidden" aria-hidden="true"><div id="touch-stick" class="touch-stick"></div></div>
    <div id="touch-aim-pad" class="touch-pad hidden" aria-hidden="true"><div id="touch-aim-stick" class="touch-stick"></div></div>
    <div class="touch-actions">
      <button type="button" id="touch-dash" data-code="ShiftLeft" aria-label="冲刺" title="冲刺">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19 2L6 18h9l-2 12 13-18h-9z"/></svg>
        <span id="touch-dash-cd" aria-hidden="true"></span>
      </button>
    </div>`;
  document.body.append(root);
  const pads = [document.getElementById('touch-pad')!, document.getElementById('touch-aim-pad')!];
  const thumbs = [document.getElementById('touch-stick')!, document.getElementById('touch-aim-stick')!];
  const canvas = document.getElementById('arena')!;
  const hud = document.getElementById('battle-hud')!;
  const overlay = document.getElementById('overlay')!;
  const pointers = new Map<number, { element: HTMLElement; codes: string[] }>();
  let pressed = new Set<string>();
  const sticks: ({ id: number; x: number; y: number } | null)[] = [null, null];
  const movementKeys: Record<string, string> = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' };

  function syncKeys() {
    const next = new Set([...pointers.values()].flatMap(pointer => pointer.codes));
    const previous = pressed;
    pressed = next;
    for (const code of previous) {
      if (!next.has(code)) window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    }
    for (const code of next) {
      if (!previous.has(code)) window.dispatchEvent(new KeyboardEvent('keydown', {
        code, key: code, bubbles: true,
      }));
    }
  }
  function clear() {
    const captured = [...pointers];
    pointers.clear();
    hideStick(0);
    hideStick(1);
    syncKeys();
    for (const [id, pointer] of captured) {
      if (pointer.element.hasPointerCapture(id)) pointer.element.releasePointerCapture(id);
    }
  }
  function hideStick(side: number) {
    sticks[side] = null;
    pads[side].classList.add('hidden');
    pads[side].classList.remove('fire-ready');
  }
  function padCodes(event: PointerEvent, side: number): string[] {
    const stick = sticks[side]!;
    const pad = pads[side], thumb = thumbs[side];
    const x = event.clientX - stick.x, y = event.clientY - stick.y;
    const limit = (pad.clientWidth - thumb.clientWidth) / 2;
    const distance = Math.hypot(x, y);
    const scale = distance > limit ? limit / distance : 1;
    thumb.style.transform = `translate(${x * scale}px, ${y * scale}px)`;
    pad.classList.toggle('fire-ready', side === 1 && distance > pad.clientWidth / 2);
    const codes = directionKeys(x, y, limit);
    return side === 0 ? codes.map(code => movementKeys[code]) : codes;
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
      const side = event.clientX < window.innerWidth / 2 ? 0 : 1;
      if (element === canvas && (sticks[side] || overHud(event))) return;
      event.preventDefault();
      if (element === canvas) {
        sticks[side] = { id: event.pointerId, x: event.clientX, y: event.clientY };
        pads[side].style.left = `${event.clientX}px`;
        pads[side].style.top = `${event.clientY}px`;
        thumbs[side].style.transform = 'translate(0px, 0px)';
        pads[side].classList.remove('hidden');
      }
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { element, codes: element === canvas ? [] : [element.dataset.code!] });
      syncKeys();
    });
    element.addEventListener('pointermove', event => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer || pointer.element !== canvas) return;
      const side = sticks.findIndex(stick => stick?.id === event.pointerId);
      if (side < 0) return;
      pointer.codes = padCodes(event, side);
      syncKeys();
    });
    element.addEventListener('pointerup', event => {
      if (!pointers.has(event.pointerId)) return;
      const side = sticks.findIndex(stick => stick?.id === event.pointerId);
      const stick = sticks[side];
      const shoot = side === 1 && stick && !root.classList.contains('hidden')
        && Math.hypot(event.clientX - stick.x, event.clientY - stick.y) > pads[side].clientWidth / 2;
      pointers.delete(event.pointerId);
      if (side >= 0) hideStick(side);
      syncKeys();
      if (shoot) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }));
      }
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
