import { Multiplayer } from './multiplayer';
import { applySnapshot, SNAPSHOT_MS, type BattleSnapshot } from './multiplayer-protocol';
import { POWERUP_KINDS, WEAPON_POWERUPS, type WeaponKind } from './types';
import { aiLabel } from './ai';
import { cameraView } from './camera';
import type { Tank, Point, Obstacle, Pickup, PowerupKind } from './types';
import TANK_CONFIG from './config';
import * as TankEngine from './engine';
import TankAudio from './audio';
import TankEffects from './effects';
import * as TankExpressions from './expressions';
import TankChatter, { drawBubbles } from './chatter';
(() => {
  'use strict';
  function $<T extends HTMLElement = HTMLElement>(id: string): T {
    const element = document.getElementById(id);
    if (!element) throw new Error(`缺少界面元素：${id}`);
    return element as T;
  }
  const canvas = $<HTMLCanvasElement>('arena'),
    ctx = canvas.getContext('2d')!;
  if (!ctx) throw new Error('当前浏览器不支持 Canvas 2D');
  type Mode = 'intro' | 'playing' | 'paused' | 'intel' | 'settings' | 'dead' | 'result' | 'network';
  type CombatLog = { text: string; time: number; id: number; target?: number; kill?: boolean; pickup?: string };
  let multiplayer: Multiplayer;
  let localPlayerId = 0;
  let latestSnapshot: BattleSnapshot | null = null;
  let previousPositions: { x: number; y: number; angle: number; body: number }[] = [];
  let snapshotAt = 0, inputAt = 0;
  let config = structuredClone(TANK_CONFIG),
    game: TankEngine.Game;
  let mode: Mode = 'intro',
    returnMode: Mode = 'intro',
    intelReturnMode: Mode = 'playing',
    sound = true;
  const audio = new TankAudio(TANK_CONFIG.audio),
    fx = new TankEffects(TANK_CONFIG.effects);
  let chatter = new TankChatter(config.presentation.chatter);
  let keys: Record<string, boolean> = {},
    firePending = false,
    dashPending = false,
    last = performance.now(),
    accumulator = 0,
    hudAt = 0,
    toastUntil = 0;
  let feed: { time: string; text: string; id?: number; pickup?: string }[] = [],
    combatLog: CombatLog[] = [],
    killFloats: (CombatLog & Point & { target: number })[] = [];
  let pickupFlows: { id: number; time: number }[] = [];
  let rampage: { text: string; time: number; streak: number; id: number } | null = null,
    hurtFlashAt: number | null = null,
    supplyAt: number | null = null;
  const timeText = (t: number) =>
    `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const team = (t: Tank) => config.presentation.teams[t.team];
  const panels = ['intro', 'pause-panel', 'death-panel', 'result', 'settings-panel', 'intel-panel', 'network-panel'];
  function clearInput() {
    keys = {};
    firePending = false;
    dashPending = false;
    multiplayer?.inputState({});
  }
  function showPanel(id: string | null) {
    $('battle-hud').classList.toggle('hidden', !!id);
    $('intel-toggle').setAttribute('aria-expanded', String(id === 'intel-panel'));
    $('overlay').classList.toggle('hidden', !id);
    panels.forEach((p) => $(p).classList.toggle('hidden', p !== id));
    clearInput();
    audio.setActive(mode === 'playing' && sound);
  }
  function toast(text: string) {
    $('toast').textContent = text;
    $('toast').classList.add('show');
    toastUntil = performance.now() + config.presentation.toastSeconds * 1000;
  }
  let spectatedId: number | null = null;
  function listener() {
    const player = game.tanks[localPlayerId];
    if (player.alive) return player;
    const target = game.tanks.find((t) => t.id === spectatedId && t.alive) || game.alive()[0];
    spectatedId = target?.id ?? null;
    return target || player;
  }
  function beep(type: string, point?: Point) {
    audio.play(type, point, listener());
  }
  function initAudio() {
    if (sound) audio.unlock();
  }
  function newGame(start = false) {
    game = new TankEngine.Game(config);
    game.playerId = localPlayerId;
    $('controls-q').textContent = multiplayer.battle ? '数据面板（对局继续）' : '数据面板 / 暂停';
    canvas.setAttribute('aria-label', multiplayer.battle
      ? '联机坦克战场。WASD 移动，方向键独立瞄准，Shift 冲刺，空格射击，Q 查看数据，Esc 房间管理。联机对局无法暂停。'
      : '坦克战场。WASD 移动，方向键独立瞄准，Shift 冲刺，空格射击，Q 打开数据并暂停，Esc 暂停。');
    spectatedId = null;
    audio.reset();
    fx.reset();
    chatter = new TankChatter(config.presentation.chatter);
    chatter.update(game);
    feed = [];
    combatLog = [];
    killFloats = [];
    pickupFlows = [];
    rampage = null;
    hurtFlashAt = null;
    supplyAt = null;
    $('feed').replaceChildren();
    hudAt = 0;
    accumulator = 0;
    keys = {};
    firePending = false;
    dashPending = false;
    $('rampage').style.color = config.presentation.rampageColor;
    const flash = config.effects.damageFlash;
    $('damage-flash').style.background =
      `radial-gradient(ellipse at center, transparent ${flash.clearCenterPercent}%, ${flash.color} 100%)`;
    mode = start ? 'playing' : 'intro';
    showPanel(start ? null : 'intro');
    $('intro-hp').textContent = String(config.tank.hp);
    $('intro-reload').textContent = config.weapon.reload + 's';
    $('intro-range').textContent = config.weapon.range + 'm';
    $('intro-copy').textContent =
      `${config.match.tanks} 辆坦克，${config.match.teamCount} 个临时阵营。毒气正在逼近，每 ${config.match.shuffleSeconds} 秒，敌我关系重新洗牌。`;
    $('map-label').textContent = `${config.world.size} × ${config.world.size} M`;
    $('gas-step').textContent = `每次推进 ${config.gas.step} m`;
    $('team-swatches').replaceChildren(
      ...config.presentation.teams.slice(0, config.match.teamCount).map((t) => {
        const el = document.createElement('i');
        el.style.background = t.color;
        return el;
      }),
    );
    updateHUD();
    if (start) {
      initAudio();
      canvas.focus();
      if (!multiplayer.battle) toast(game.tanks[localPlayerId].name + ' · 已加入' + team(game.tanks[localPlayerId]).name + '阵营');
    }
  }
  function pause() {
    if (multiplayer.battle || mode !== 'playing') return;
    mode = 'paused';
    $('pause-title').textContent = '战场已暂停';
    $('pause-note').textContent = '坦克、毒气和计时都已暂停。';
    showPanel('pause-panel');
    updateHUD();
  }
  function resume() {
    if (mode !== 'paused') return;
    mode = 'playing';
    showPanel(null);
    last = performance.now();
    canvas.focus();
    updateHUD();
  }
  function toggleIntel() {
    $('intel-note').textContent = multiplayer.battle ? '联机对局继续进行 · 按 Q 或 Esc 返回' : '游戏已暂停 · 按 Q 或 Esc 返回';
    if (mode === 'intel') {
      mode = intelReturnMode;
      showPanel(mode === 'paused' ? 'pause-panel' : null);
      last = performance.now();
      if (mode === 'playing') canvas.focus();
    } else if (mode === 'playing' || mode === 'paused') {
      intelReturnMode = mode;
      mode = 'intel';
      showPanel('intel-panel');
      $('close-intel').focus();
    }
    updateHUD();
  }
  $('intel-toggle').onclick = toggleIntel;
  $('close-intel').onclick = toggleIntel;
  function start() {
    if (multiplayer.battle) { multiplayer.show(); return; }
    multiplayer.disconnect();
    localPlayerId = 0;
    latestSnapshot = null;
    newGame(true);
  }
  $('start').onclick = start;
  $('resume').onclick = resume;
  document.querySelectorAll<HTMLElement>('.restart').forEach((b) => (b.onclick = start));
  $('spectate').onclick = () => {
    mode = 'playing';
    showPanel(null);
    canvas.focus();
    updateHUD();
    toast('观战中 · 点击坦克切换跟随');
  };
  $('sound').onclick = () => {
    sound = !sound;
    $('sound').textContent = '声音 ' + (sound ? '开' : '关');
    $('sound').setAttribute('aria-label', sound ? '关闭声音' : '开启声音');
    audio.setActive(mode === 'playing' && sound);
    if (sound) initAudio();
  };
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (_) {
      toast('当前浏览器不支持全屏，请使用窗口最大化');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    resize();
  });
  const fields: [string, string, number, number, number][] = [
    ['match.tanks', '坦克总数', 2, 64, 1],
    ['presentation.viewWidthRatio', '视野比例（1 为全屏）', 0.1, 1, 0.01],
    ['tank.hp', '最大生命', 1, 50, 1],
    ['tank.speed', '移动速度（m/s）', 1, 50, 1],
    ['tank.barrelTurnDeg', '炮管转速（°/s）', 15, 360, 5],
    ['weapon.reload', '装弹时间（s）', 0.2, 30, 0.1],
    ['weapon.speed', '炮弹速度（m/s）', 10, 200, 5],
    ['weapon.range', '炮弹射程（m）', 10, 300, 5],
    ['match.shuffleSeconds', '换色间隔（s）', 5, 180, 5],
    ['gas.interval', '毒气推进间隔（s）', 1, 60, 1],
    ['gas.step', '毒气推进距离（m）', 1, 30, 1],
  ];
  $('settings').onclick = () => {
    if (multiplayer.battle) { toast('联机对局使用服务器参数'); return; }
    if (mode === 'settings') return;
    returnMode = mode;
    mode = 'settings';
    showPanel('settings-panel');
    $('settings-error').textContent = '';
    $('settings-fields').replaceChildren(
      ...fields.map(([path, label, min, max, step]) => {
        const l = document.createElement('label'),
          i = document.createElement('input');
        l.textContent = label;
        i.type = 'number';
        i.name = path;
        i.min = String(min);
        i.max = String(max);
        i.step = String(step);
        i.required = true;
        const [a, b] = path.split('.');
        i.value = String((config[a as 'tank'] as Record<string, number>)[b]);
        l.append(i);
        return l;
      }),
    );
  };
  $('close-settings').onclick = () => {
    mode = returnMode;
    showPanel(
      {
        network: 'network-panel',
        intro: 'intro',
        playing: null,
        settings: null,
        paused: 'pause-panel',
        dead: 'death-panel',
        result: 'result',
        intel: 'intel-panel',
      }[mode] || null,
    );
    if (mode === 'playing') canvas.focus();
  };
  $('settings-form').onsubmit = (e) => {
    e.preventDefault();
    const candidate = structuredClone(config);
    for (const input of $('settings-fields').querySelectorAll('input')) {
      const [a, b] = input.name.split('.');
      (candidate[a as 'tank'] as Record<string, number>)[b] = Number(input.value);
    }
    try {
      TankEngine.validateConfig(candidate);
      const check = new TankEngine.Game(candidate);
      config = candidate;
      game = check;
      newGame(true);
    } catch (error) {
      $('settings-error').textContent = error instanceof Error ? error.message : String(error);
    }
  };
  $('export-config').onclick = () => {
    const blob = new Blob(
      [
        '// 坦克大乱斗配置：替换 src/config.ts 后重新构建。\nconst TANK_CONFIG = ' +
          JSON.stringify(config, null, 2) +
          ';\nexport type GameConfig = typeof TANK_CONFIG;\nexport default TANK_CONFIG;\n',
      ],
      { type: 'text/javascript' },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = 'config.ts';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const gameKeys = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ShiftLeft',
    'ShiftRight',
    'Space',
  ];
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyQ' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (!e.repeat) toggleIntel();
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      if (multiplayer.battle) {
        if (mode === 'intel') toggleIntel();
        else if (mode === 'network') returnFromRoom();
        else if (mode === 'playing') multiplayer.show();
        return;
      }
      if (mode === 'playing') pause();
      else if (mode === 'paused') resume();
      else if (mode === 'settings') $('close-settings').click();
      else if (mode === 'intel') toggleIntel();
      return;
    }
    if (e.code === 'Enter' && mode === 'intro') {
      e.preventDefault();
      start();
      return;
    }
    if (gameKeys.includes(e.code)) e.preventDefault();
    if (mode !== 'playing') return;
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && !keys[e.code]) dashPending = true;
    keys[e.code] = true;
    if (e.code === 'Space' && !e.repeat) firePending = true;
  });
  window.addEventListener('keyup', (e) => {
    delete keys[e.code];
  });
  window.addEventListener('blur', () => {
    clearInput();
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearInput(); pause(); }
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus();
    if (event.button !== 0 || mode !== 'playing' || game.tanks[localPlayerId].alive) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const camera = cameraView(config, canvas.width, canvas.height, listener(), game.preparationRemaining);
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width / camera.scale + camera.x;
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height / camera.scale + camera.y;
    let nearest = config.tank.size * 0.75;
    let selected: Tank | undefined;
    for (const tank of game.tanks) {
      if (!tank.alive || !game.tankOpacity(tank)) continue;
      const distance = Math.hypot(tank.x - x, tank.y - y);
      if (distance <= nearest) {
        nearest = distance;
        selected = tank;
      }
    }
    if (selected) {
      spectatedId = selected.id;
      updateHUD();
    }
  });
  function resize() {
    const fit = document.querySelector<HTMLElement>('.arena-fit')!;
    const width = Math.max(1, fit.clientWidth),
      height = Math.max(1, fit.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, config.presentation.pixelRatioMax);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  new ResizeObserver(resize).observe(document.querySelector<HTMLElement>('.arena-fit')!);
  function coloredName(id: number) {
    const t = game.tanks[id],
      el = document.createElement('span');
    el.textContent = t.name;
    el.style.color = team(t).color;
    return el;
  }
  function leaderRow(t: Tank, rank: number) {
    const el = document.createElement('div');
    el.className = 'leader-row' + (t.id === localPlayerId ? ' you' : '') + (!t.alive ? ' dead' : '');
    const n = document.createElement('span');
    n.className = 'num';
    n.textContent = String(rank).padStart(2, '0');
    const mark = document.createElement('span');
    mark.style.color = team(t).color;
    mark.textContent = team(t).symbol;
    const name = document.createElement('span');
    name.textContent = (t.aiProfile ? aiLabel(t) + ' ' : '') + t.name + (t.id === localPlayerId ? '（你）' : '') + (t.alive ? '' : ' · 淘汰');
    const score = document.createElement('span');
    score.className = 'point';
    score.textContent = String(t.score);
    el.append(n, mark, name, score);
    return el;
  }
  function updateHUD() {
    const p = game.tanks[localPlayerId],
      c = config,
      color = team(p);
    document.documentElement.style.setProperty('--team', color.color);
    $('player-name').textContent = p.name;
    $('sound').title = audio.sampleErrors?.length
      ? '音效素材未能加载，请刷新重试'
      : audio.sampleLoading
        ? '音效加载中'
        : audio.musicBlocked
          ? '音乐暂未播放，关闭再开启声音可重试'
          : '音乐与音效总开关';
    $('match-time').textContent = timeText(game.time);
    $('team-label').textContent = color.symbol + ' ' + color.name;
    $('arena-state').textContent = {
      network: multiplayer.battle ? '联机对局继续进行' : '联机房间',
      intro: '等待部署',
      playing: p.alive ? '战斗进行中' : '观战中',
      paused: multiplayer.battle ? '联机对局继续进行' : '战场已暂停',
      intel: multiplayer.battle ? '数据面板 · 对局继续' : '数据面板 · 已暂停',
      settings: '调整战场',
      dead: '玩家已淘汰',
      result: '对局结束',
    }[mode];
    $('player-state').textContent = !p.alive
      ? '已被摧毁'
      : game.time < p.frozenUntil
        ? '冰冻中'
        : game.time < p.stunUntil
        ? '失控旋转'
        : !game.safe(p)
          ? '正在受到毒伤'
          : p.shotAt !== null
            ? '准备开火'
            : '战斗状态';
    if (mode === 'intro') $('player-state').textContent = '准备就绪';
    $('player-buffs').replaceChildren(
      ...POWERUP_KINDS
        .filter((k) => game.hasPowerup(p, k) && p.alive)
        .map((k) => {
          const el = document.createElement('span'),
            def = config.powerups[k];
          el.style.color = def.color;
          el.textContent =
            def.symbol +
            ' ' +
            def.name +
            ' ' +
            Math.ceil((WEAPON_POWERUPS.includes(k as WeaponKind) ? p.weaponUntil : p[`${k}Until` as 'boostUntil' | 'rapidUntil' | 'shieldUntil']) - game.time) +
            's' +
            (k === 'shield' ? ' · ' + p.shieldCharges + '次' : '');
          return el;
        }),
    );
    $('hp-label').textContent = `${p.hp} / ${c.tank.hp}`;
    $('health').replaceChildren(
      ...Array.from({ length: c.tank.hp }, (_, i) => {
        const el = document.createElement('i');
        if (i >= p.hp) el.className = 'empty';
        return el;
      }),
    );
    const ammo = p.reloads.filter(value => value === 0).length;
    $('reload-label').textContent = `${ammo} / 3 · ${ammo === 3 ? '已就绪' : game.reloadSeconds(p).toFixed(1) + 's'}`;
    p.reloads.forEach((remaining, i) => {
      $(`reload-bar-${i}`).style.width = Math.max(0, 1 - remaining / c.weapon.reload) * 100 + '%';
    });
    const dashButton = document.getElementById('touch-dash');
    if (dashButton) {
      const remaining = p.alive ? p.dashCooldown : 0;
      dashButton.style.setProperty('--cooldown', `${Math.min(1, remaining / c.dash.cooldown) * 100}%`);
      dashButton.classList.toggle('cooling', remaining > 0);
      dashButton.setAttribute('aria-label', remaining > 0 ? `冲刺冷却 ${Math.ceil(remaining)} 秒` : '冲刺');
      $('touch-dash-cd').textContent = remaining > 0 ? String(Math.ceil(remaining)) : '';
    }
    $('score').textContent = String(p.score);
    $('kills').textContent = String(p.kills);
    $('alive').textContent = String(game.alive().length);
    const remaining =
      game.gasInset >= c.world.size / 2 ? 0 : c.gas.interval - (game.time % c.gas.interval);
    $('gas-timer').replaceChildren(
      document.createTextNode(String(Math.ceil(remaining))),
      Object.assign(document.createElement('span'), { textContent: 's' }),
    );
    const size = Math.max(0, c.world.size - game.gasInset * 2);
    $('safe-size').textContent = size ? `安全区 ${size} × ${size} m` : '全图毒气 · 最终时刻';
    const shuffle = Math.max(0, (game.allianceAt ?? game.nextShuffle) - game.time);
    $('shuffle-timer').textContent =
      Math.ceil(shuffle) + 's' + (game.allianceAt !== null ? ' · 联盟解散' : '');
    $('hud-gas-timer').textContent = Math.ceil(remaining) + 's';
    $('hud-shuffle-timer').textContent = $('shuffle-timer').textContent;
    $('hud-supply-timer').textContent = Math.max(0, Math.ceil(game.nextShuffle - game.time)) + 's';
    $('phase').textContent =
      shuffle <= c.match.shuffleWarning
        ? '即将重组 · 留意身旁坦克'
        : remaining <= c.gas.warning
          ? '毒气即将推进'
          : '生存优先 · 伺机出击';
    $('map-hint').textContent = !p.alive
      ? (listener().alive ? `观战：${listener().name} · 点击坦克切换` : '观战：等待结算')
      : game.time < p.frozenUntil
        ? '冰冻中'
        : game.time < p.stunUntil
        ? '香蕉皮！暂时无法操作'
        : !game.safe(p)
          ? '正在中毒，尽快返回安全区'
          : '看清颜色，再开火。';
    const leaders = [...game.tanks]
      .sort((a, b) => b.score - a.score || Number(b.alive) - Number(a.alive) || a.id - b.id)
      .slice(0, c.presentation.leaderCount);
    $('leaderboard').replaceChildren(...leaders.map((t, i) => leaderRow(t, i + 1)));
    $('hud-leaderboard').replaceChildren(...leaders.map((t, i) => leaderRow(t, i + 1)));
  }
  function report() {
    mode = 'result';
    showPanel('result');
    const p = game.tanks[localPlayerId],
      ranks = game.ranking(),
      own = ranks.find((r) => r.tank.id === localPlayerId)!,
      winners = ranks.filter((r) => r.rank === 1),
      top = [...game.tanks].sort((a, b) => b.score - a.score)[0];
    $('result-title').textContent =
      own.rank === 1 ? '你赢得了这场乱斗！' : `生存排名 · 第 ${own.rank} 名`;
    $('result-subtitle').textContent =
      `${winners.map((r) => r.tank.name).join('、')}${winners.length > 1 ? '并列获胜' : '活到最后'}。得分最高：${top.name}（${top.score} 分）。`;
    const stats: [string | number, string][] = [
      [p.score, '个人得分'],
      [p.kills, '击杀'],
      [p.hits, '命中'],
      [p.shots ? Math.round((p.hits / p.shots) * 100) + '%' : '—', '命中率'],
      [timeText(p.deathTime ?? game.time), '存活时间'],
      [p.candies, '拾取糖果'],
    ];
    $('result-stats').replaceChildren(
      ...stats.map(([value, label]) => {
        const d = document.createElement('div'),
          b = document.createElement('strong');
        b.textContent = String(value);
        d.append(b, document.createTextNode(label));
        return d;
      }),
    );
    $('result-ranks').replaceChildren(...ranks.map((r) => leaderRow(r.tank, r.rank)));
    updateHUD();
  }
  function events() {
    const pending = game.events.splice(0);
    chatter.update(game, pending);
    for (const e of pending) {
      let text = '', pickupText: string | undefined;
      if (e.type === 'supply') supplyAt = e.time;
      if (e.type === 'shuffle') {
        toast('阵营重组 · 你现在属于' + team(game.tanks[localPlayerId]).name + '阵营');
        beep('shuffle');
        text = '阵营已重新分配';
      }
      if (e.type === 'gas')
        text =
          game.gasInset >= config.world.size / 2 ? '安全区消失，全图毒气' : '毒气推进，安全区缩小';
      if (e.type === 'shot') {
        beep('shot', game.tanks[e.id]);
        fx.burst('muzzle', e.x, e.y, e.angle, e.time);
      }
      if (e.type === 'dash') {
        beep('dash', e);
        if (game.tankOpacity(game.tanks[e.id])) fx.burst('dash', e.x, e.y, e.angle, e.time);
      }
      if (e.type === 'impact') {
        beep('impact', e);
        fx.burst('impact', e.x, e.y, 0, e.time);
      }
      if (e.type === 'hit' && e.target === localPlayerId) hurtFlashAt = performance.now();
      if (e.type === 'hit' && !e.lethal) {
        text = game.tanks[e.id].name + '击中了' + game.tanks[e.target].name;
        combatLog.unshift({ text, time: e.time, id: e.id, target: e.target });
      }
      if (e.type === 'kill') {
        text = game.tanks[e.id].name + '击杀了' + game.tanks[e.target].name;
        combatLog.unshift({ text, time: e.time, kill: true, id: e.id, target: e.target });
        killFloats.push({ text, x: e.x, y: e.y, time: e.time, id: e.id, target: e.target });
        killFloats = killFloats.slice(
          Math.max(0, killFloats.length - config.presentation.maxKillFloats),
        );
      }
      if (e.type === 'rampage') {
        text = game.tanks[e.id].name + '正在暴走';
        rampage = { text, time: e.time, streak: e.streak, id: e.id };
        beep('rampage');
      }
      if (e.type === 'ready' && (e.id ?? 0) === localPlayerId) beep('ready');
      if (e.type === 'pickup') {
        const name = e.kind === 'candy' ? '糖果' : e.kind === 'banana' ? '香蕉皮'
          : e.kind === 'bomb' ? '炸弹' : config.powerups[e.kind].name;
        pickupText = '获得了' + name + (e.mystery ? '（盲盒）' : '');
        text = game.tanks[e.id].name + pickupText;
        combatLog.unshift({ text, time: e.time, id: e.id, pickup: pickupText });
        pickupFlows = pickupFlows.filter((f) => f.id !== e.id);
        pickupFlows.push({ id: e.id, time: e.time });
      }
      if (e.type === 'bomb') {
        fx.burst('explosion', e.x, e.y, 0, e.time);
        beep('impact', e);
        if (e.id === localPlayerId) hurtFlashAt = performance.now();
      }
      if (e.type === 'powerup') {
        const d = config.powerups[e.kind];
        if (e.id === localPlayerId) {
          beep('candy');
          toast(d.name + ' · ' + d.duration + ' 秒');
        }
      }
      if (e.type === 'shield' && e.id === localPlayerId) toast('护盾抵挡了炮击');
      if (e.type === 'banana' && e.id === localPlayerId) {
        beep('danger');
        toast('踩中香蕉皮 · 失控 ' + config.pickups.stunSeconds + ' 秒');
      }
      if (e.type === 'candy' && e.id === localPlayerId) {
        beep('candy');
        toast('糖果补给 · 生命 +' + config.pickups.heal);
      }
      if (e.type === 'death') {
        const t = game.tanks[e.id];
        fx.burst('explosion', t.x, t.y, 0, e.time);
        beep('kill', t);
        if (game.tanks[e.id].killedBy === undefined)
          text = game.tanks[e.id].name + ' 被' + e.cause + '摧毁';
        if (e.id === localPlayerId && !game.over) {
          mode = 'dead';
          showPanel('death-panel');
          $('death-copy').textContent =
            `你因${e.cause}被淘汰，存活 ${timeText(game.time)}，获得 ${game.tanks[localPlayerId].score} 分。剩余坦克 ${game.alive().length} 辆。`;
        }
      }
      combatLog = combatLog.slice(0, config.presentation.combatLogCount);
      if (text) {
        feed.unshift({ time: timeText(e.time), text, ...(e.type === 'pickup' ? { id: e.id, pickup: pickupText } : {}) });
        feed = feed.slice(0, config.presentation.feedCount);
      }
      if (e.type === 'over') report();
    }
  }
  function rect(x: number, y: number, w: number, h: number, color: string, r = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function circle(x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1: number, y1: number, x2: number, y2: number, color: string, width = 0.3) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function ground() {
    const z = config.world.size;
    rect(0, 0, z, z, config.presentation.ground);
    for (let y = 0; y < z; y += config.world.grid)
      for (let x = 0; x < z; x += config.world.grid) {
        const v = Math.sin(x * 13 + y * 7) * 43758.5453;
        ctx.fillStyle = v - Math.floor(v) > 0.5 ? '#ffffff02' : '#00000003';
        ctx.fillRect(x, y, config.world.grid, config.world.grid);
      }
    ctx.strokeStyle = config.presentation.grid;
    ctx.lineWidth = 0.15;
    ctx.beginPath();
    for (let x = 0; x <= z; x += config.world.grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, z);
      ctx.moveTo(0, x);
      ctx.lineTo(z, x);
    }
    ctx.stroke();
    rect(z / 2 - 6, 0, 12, z, '#b6b89008');
    rect(0, z / 2 - 6, z, 12, '#b6b89008');
    ctx.setLineDash([2, 4]);
    line(z / 2, 0, z / 2, z, '#bdc39020', 0.3);
    line(0, z / 2, z, z / 2, '#bdc39020', 0.3);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#bcc79c24';
    ctx.lineWidth = 0.25;
    ctx.beginPath();
    ctx.arc(z / 2, z / 2, config.world.centerClearSize / 2, 0, Math.PI * 2);
    ctx.stroke();
    line(z / 2 - 3, z / 2, z / 2 + 3, z / 2, '#cad7a05c');
    line(z / 2, z / 2 - 3, z / 2, z / 2 + 3, '#cad7a05c');
    ctx.font = '2.4px ui-monospace,monospace';
    ctx.fillStyle = '#b5c0a070';
    ctx.fillText('N', z / 2 - 1, 5);
    ctx.fillText('S', z / 2 - 1, z - 3);
    for (let i = 1; i < 6; i++) {
      ctx.fillText(String(Math.round((z * i) / 6)), 1.5, (z * i) / 6);
    }
  }
  function drawObstacle(o: Obstacle) {
    if (o.hp <= 0) {
      rect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, '#26322b45', 0.5);
      return;
    }
    const x = o.x - o.w / 2,
      y = o.y - o.h / 2;
    rect(x + 0.6, y + 0.8, o.w, o.h, '#14211c60', 0.5);
    if (o.type === 'grass') {
      rect(x, y, o.w, o.h, '#385a35', 1);
      rect(x + 0.5, y + 0.5, o.w - 1, o.h - 1, '#507746', 0.8);
      for (let gx = x + 1.5; gx < x + o.w - 1; gx += 2.5)
        for (let gy = y + 2; gy < y + o.h - 0.5; gy += 2.5) {
          line(gx - 0.7, gy - 0.9, gx, gy, '#8cac68', 0.25);
          line(gx, gy, gx + 0.6, gy - 1.3, '#aac77c', 0.25);
        }
    } else if (o.type === 'house') {
      rect(x, y, o.w, o.h, '#68736a', 0.6);
      rect(x + 0.7, y + 0.7, o.w - 1.4, o.h - 1.4, '#939789', 0.3);
      rect(x + 1.3, y + 1.3, o.w - 2.6, o.h - 2.6, '#7b8377', 0.3);
      line(x + o.w / 2, y + 1, x + o.w / 2, y + o.h - 1, '#b8bca7', 0.5);
      rect(x + 1.8, y + 2, 2, 2, '#454f48', 0.2);
      rect(x + o.w - 4, y + o.h - 4, 2, 2, '#454f48', 0.2);
    } else if (o.type === 'wall') {
      rect(x, y, o.w, o.h, '#9a9b84', 0.35);
      rect(x + 0.4, y + 0.4, o.w - 0.8, o.h - 0.8, '#737b65', 0.2);
      ctx.strokeStyle = '#4d5949';
      ctx.lineWidth = 0.3;
      for (let s = 3; s < Math.max(o.w, o.h); s += 3) {
        ctx.beginPath();
        if (o.w > o.h) {
          ctx.moveTo(x + s, y);
          ctx.lineTo(x + s, y + o.h);
        } else {
          ctx.moveTo(x, y + s);
          ctx.lineTo(x + o.w, y + s);
        }
        ctx.stroke();
      }
    } else if (o.type === 'tree') {
      circle(o.x, o.y + 1, 3.5, '#16291d55');
      circle(o.x, o.y, 3.1, '#516d43');
      circle(o.x - 0.7, o.y - 0.5, 2.4, '#668454');
      circle(o.x + 0.7, o.y - 0.8, 1.5, '#779460');
      circle(o.x - 0.8, o.y - 1.3, 0.7, '#91a578');
    } else if (o.type === 'rock') {
      ctx.fillStyle = '#87938c';
      ctx.beginPath();
      ctx.moveTo(x, y + o.h * 0.7);
      ctx.lineTo(x + 0.5, y);
      ctx.lineTo(x + o.w - 0.3, y + 0.2);
      ctx.lineTo(x + o.w, y + o.h);
      ctx.closePath();
      ctx.fill();
      line(x + 0.5, y + 0.4, x + o.w - 0.5, y + 0.6, '#bac2ad', 0.3);
    } else {
      rect(x, y, o.w, o.h, '#6f9b93', 0.25);
      line(x - 0.2, y, x + o.w + 0.2, y, '#a2c5b5', 0.5);
    }
    if (o.hp < o.maxHp) {
      line(o.x - 1, o.y - 2, o.x + 1, o.y, '#2a352d', 0.5);
      line(o.x + 1, o.y, o.x - 1, o.y + 2, '#2a352d', 0.5);
    }
  }
  function drawPickup(p: Pickup) {
    const opacity = game.pickupOpacity(p);
    if (!opacity) return;
    const airborne = p.landAt > p.spawnedAt,
      progress = airborne ? Math.max(0, Math.min(1, (game.time - p.spawnedAt) / (p.landAt - p.spawnedAt))) : 1,
      landing = airborne ? Math.max(0, Math.min(1, (game.time - p.landAt) / 0.6)) : 1,
      height = (1 - progress) * 24,
      sway = Math.sin(progress * Math.PI * 4 + p.id) * (1 - progress) * 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (progress < 1) {
      ctx.save();
      ctx.scale(1, 0.35);
      circle(0, 0, 3 - progress, '#15251c44');
      ctx.restore();
    } else if (landing < 1) {
      ctx.globalAlpha = 1 - landing;
      ctx.strokeStyle = '#e7d6a0';
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, 2 + landing * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.translate(sway, -height);
    if (landing < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - landing;
      ctx.translate(0, landing * 6);
      ctx.scale(1 + landing * 0.2, 1 - landing * 0.85);
      // 伞面与吊绳随补给下降，落地后迅速收拢。
      for (const x of [-5, -2, 2, 5]) line(x, -8, x * 0.22, -1.4, '#f4ebd1', 0.18);
      ctx.fillStyle = '#e9d4a4';
      ctx.strokeStyle = '#755e3f';
      ctx.lineWidth = 0.22;
      ctx.beginPath();
      ctx.moveTo(-5, -8);
      ctx.bezierCurveTo(-5, -15, 5, -15, 5, -8);
      ctx.quadraticCurveTo(2.5, -9.2, 0, -8);
      ctx.quadraticCurveTo(-2.5, -9.2, -5, -8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c28052';
      ctx.beginPath();
      ctx.moveTo(-1.5, -8.5);
      ctx.quadraticCurveTo(-2.3, -12, 0, -13.25);
      ctx.quadraticCurveTo(2.3, -12, 1.5, -8.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = opacity;
    circle(0, 0.3, 2.1, p.type === 'candy' ? '#dc92bc15' : '#ead57612');
    if (p.type === 'candy') {
      ctx.fillStyle = '#f7c3d9';
      ctx.beginPath();
      ctx.moveTo(-2, -1.1);
      ctx.lineTo(-0.7, 0);
      ctx.lineTo(-2, 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -1.1);
      ctx.lineTo(0.7, 0);
      ctx.lineTo(2, 1.1);
      ctx.closePath();
      ctx.fill();
      circle(0, 0, 1.1, '#ec9bbb');
      line(-0.3, -0.8, 0.3, 0.8, '#fff4de', 0.5);
    } else if (p.type === 'banana') {
      ctx.strokeStyle = '#edd877';
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-1.5, 1);
      ctx.quadraticCurveTo(0.2, 0.8, 0.3, -1.3);
      ctx.moveTo(0.3, -1.3);
      ctx.quadraticCurveTo(0.6, 0.6, 1.8, 1);
      ctx.moveTo(0.3, -1.3);
      ctx.lineTo(-0.2, 0.8);
      ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (p.type === 'mystery') {
      rect(-2.3, -2.3, 4.6, 4.6, '#69579e', 0.6);
      ctx.strokeStyle = '#e5cdff';
      ctx.lineWidth = 0.3;
      ctx.strokeRect(-2.3, -2.3, 4.6, 4.6);
      ctx.font = 'bold 3.8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff0b8';
      ctx.fillText('?', 0, 0.2);
    } else if (p.type === 'bomb') {
      circle(0, 0.3, 2, '#283333');
      circle(-0.5, -0.2, 0.55, '#788a83');
      line(0.5, -1.5, 1.1, -2.4, '#c6bfa1', 0.5);
      line(1.1, -2.4, 2, -2.8, '#ffd578', 0.3);
      circle(2, -2.8, 0.35, '#ff8e52');
    } else {
      const d = config.powerups[p.type as PowerupKind],
        r = config.presentation.powerupRadius;
      circle(0, 0, r, d.color + '22');
      ctx.strokeStyle = d.color;
      ctx.lineWidth = config.presentation.shieldLineWidth;
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.font = `bold ${config.presentation.powerupSymbolSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = d.color;
      ctx.fillText(d.symbol, 0, 0);
    }
    ctx.restore();
  }
  function drawWeaponArea(t: Tank, kind: 'flame' | 'freeze' | 'electric', preview = false) {
    const opacity = game.tankOpacity(t);
    if (!opacity) return;
    const def = config.powerups[kind];
    const half = kind === 'electric' ? Math.PI : config.powerups[kind].angle * Math.PI / 360;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.angle);
    ctx.globalAlpha = opacity * (preview ? 0.25 : 0.55);
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, def.range, -half, half);
    ctx.closePath();
    if (preview) ctx.stroke();
    else {
      ctx.fill();
      for (let i = 0; i < 18; i++) {
        const progress = (game.time * 2 + i / 18) % 1;
        const a = Math.sin(i * 7) * half;
        circle(Math.cos(a) * def.range * progress, Math.sin(a) * def.range * progress,
          0.3 + progress * 1.1, kind === 'flame' ? '#ffe6a0' : '#f4feff');
      }
    }
    ctx.restore();
  }
  function drawTank(t: Tank) {
    const opacity = game.tankOpacity(t);
    if (!opacity) return;
    const s = config.tank.size,
      k = s / 5;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.globalAlpha = opacity;
    if (!t.alive) {
      const p = config.presentation;
      circle(0, 0, 3.4 * k, p.wreckScorch);
      ctx.save();
      ctx.rotate(t.body);
      rect(-2.6 * k, -2.5 * k, 5.2 * k, 1.25 * k, p.wreckTracks, 0.2 * k);
      rect(-2.6 * k, 1.25 * k, 5.2 * k, 1.25 * k, p.wreckTracks, 0.2 * k);
      for (let i = -2; i <= 2; i++) {
        line(i * k, -2.4 * k, i * k, -1.4 * k, p.wreckEdges, 0.18 * k);
        line(i * k, 1.4 * k, i * k, 2.4 * k, p.wreckEdges, 0.18 * k);
      }
      rect(-2.2 * k, -1.5 * k, 4.4 * k, 3 * k, p.wreckBody, 0.3 * k);
      line(-2 * k, -1 * k, 1.8 * k, 0.8 * k, '#252c25', 0.5 * k);
      ctx.restore();
      ctx.rotate(t.angle);
      rect(0.5 * k, -0.32 * k, 2.8 * k, 0.64 * k, p.wreckEdges, 0.1 * k);
      rect(-1.2 * k, -1.1 * k, 2.4 * k, 2.2 * k, p.wreckBody, 0.4 * k);
      circle(0, 0, 0.8 * k, '#202922');
      line(-0.9 * k, -0.9 * k, 0.9 * k, 0.9 * k, '#a0754e', 0.25 * k);
      ctx.restore();
      return;
    }
    const color = team(t).color,
      pres = config.presentation;
    if (game.time < t.frozenUntil) {
      circle(0, 0, 3.8 * k, '#a5edff66');
      ctx.strokeStyle = config.powerups.freeze.color;
      ctx.lineWidth = 0.45 * k;
      ctx.strokeRect(-3 * k, -3 * k, 6 * k, 6 * k);
    }
    const weapon = game.weaponKind(t);
    if (weapon) {
      ctx.fillStyle = config.powerups[weapon].color;
      ctx.font = 'bold 3px sans-serif';
      ctx.fillText(config.powerups[weapon].symbol, -1.5 * k, -4.5 * k);
    }
    if (game.hasPowerup(t, 'shield')) {
      ctx.strokeStyle = config.powerups.shield.color;
      ctx.lineWidth = pres.shieldLineWidth;
      ctx.beginPath();
      ctx.arc(0, 0, pres.shieldRadius * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const [i, kind] of (['boost', 'rapid'] as const).entries())
      if (game.hasPowerup(t, kind))
        circle(
          (i ? 1 : -1) * pres.buffOrbitRadius * k,
          0,
          pres.buffDotRadius * k,
          config.powerups[kind].color,
        );
    if (t.id === localPlayerId) {
      t.reloads.forEach((remaining, i) => {
        const start = -Math.PI / 2 + i * Math.PI * 2 / 3 + 0.06;
        const length = Math.PI * 2 / 3 - 0.12;
        const loaded = Math.max(0, Math.min(1, 1 - remaining / config.weapon.reload));
        ctx.lineWidth = 0.45 * k;
        ctx.strokeStyle = '#20382e';
        ctx.beginPath();
        ctx.arc(0, 0, 3.7 * k, start, start + length);
        ctx.stroke();
        ctx.strokeStyle = remaining > 0 ? '#ffd166' : '#a4f4b8';
        ctx.beginPath();
        ctx.arc(0, 0, 3.7 * k, start, start + length * loaded);
        ctx.stroke();
      });
      ctx.fillStyle = '#f3f9dd';
      ctx.beginPath();
      ctx.moveTo(0, -6 * k);
      ctx.lineTo(-1.3 * k, -7.5 * k);
      ctx.lineTo(1.3 * k, -7.5 * k);
      ctx.fill();
    }
    ctx.save();
    ctx.rotate(t.body);
    rect(-2.4 * k, -2.4 * k, 5 * k, 5 * k, '#0d191970', 0.6 * k);
    rect(-2.5 * k, -2.5 * k, 5 * k, 1.3 * k, '#14241e', 0.3 * k);
    rect(-2.5 * k, 1.2 * k, 5 * k, 1.3 * k, '#14241e', 0.3 * k);
    for (let i = -2; i <= 2; i++) {
      line(i * k, -2.3 * k, i * k, -1.4 * k, '#7a8b78', 0.22 * k);
      line(i * k, 1.4 * k, i * k, 2.3 * k, '#7a8b78', 0.22 * k);
    }
    rect(-2.2 * k, -1.5 * k, 4.4 * k, 3 * k, color, 0.5 * k);
    rect(-1.7 * k, -1.15 * k, 1.1 * k, 2.3 * k, '#0f2c2c50', 0.15 * k);
    ctx.restore();
    ctx.save();
    ctx.rotate(t.angle);
    rect(-1.2 * k, -1.15 * k, 2.5 * k, 2.3 * k, color, 0.65 * k);
    rect(0.7 * k, -0.35 * k, 2.8 * k, 0.7 * k, '#d5e2cd', 0.1 * k);
    rect(2.9 * k, -0.5 * k, 0.7 * k, k, color, 0.1 * k);
    circle(-0.1 * k, -0.1 * k, 0.55 * k, '#1c403a70');
    ctx.restore();
    if (t.hp < config.tank.hp) {
      rect(-2.7 * k, 3.6 * k, 5.4 * k, 0.55 * k, '#14231c');
      rect(-2.7 * k, 3.6 * k, (5.4 * k * t.hp) / config.tank.hp, 0.55 * k, color);
    }
    if (t.id !== localPlayerId) {
      ctx.font = `${1.8 * k}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(team(t).symbol, 0, -3.8 * k);
      ctx.textAlign = 'left';
    }
    if (game.time < t.stunUntil) {
      ctx.font = `${3 * k}px sans-serif`;
      ctx.fillStyle = '#f3dd79';
      ctx.fillText('✦', 2 * k, -3 * k);
    }
    ctx.restore();
  }
  function drawGas() {
    const z = config.world.size,
      d = game.gasInset;
    ctx.fillStyle = '#b8d74e30';
    ctx.fillRect(0, 0, z, d);
    ctx.fillRect(0, z - d, z, d);
    ctx.fillRect(0, d, d, z - 2 * d);
    ctx.fillRect(z - d, d, d, z - 2 * d);
    if (d > 0 && d < z / 2) {
      ctx.strokeStyle = '#cfed79';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(d, d, z - 2 * d, z - 2 * d);
    }
    const next = Math.min(z / 2, d + config.gas.step);
    if (next < z / 2) {
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = '#d4e7a05b';
      ctx.lineWidth = 0.25;
      ctx.strokeRect(next, next, z - next * 2, z - next * 2);
      ctx.setLineDash([]);
    }
  }
  function render() {
    if (!game) return;
    const focus = listener();
    const { scale, x: cameraX, y: cameraY } = cameraView(
      config, canvas.width, canvas.height, focus, game.preparationRemaining,
    );
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = config.presentation.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, -cameraX * scale, -cameraY * scale);
    ground();
    fx.update(game);
    fx.drawTracks(ctx);
    game.obstacles.forEach(drawObstacle);
    game.pickups.filter((p) => game.time >= p.landAt).forEach(drawPickup);
    game.tanks.filter((t) => !t.alive).forEach(drawTank);
    const p = game.tanks[localPlayerId];
    if (p.alive && game.weaponKind(p) && game.weaponKind(p) !== 'explosive') {
      drawWeaponArea(p, game.weaponKind(p) as 'flame' | 'freeze' | 'electric', true);
    } else if (p.alive) {
      const dx = Math.cos(p.angle) * game.attackRange(p),
        dy = Math.sin(p.angle) * game.attackRange(p),
        h = game.ray(p.x, p.y, dx, dy, p.id, true, 'player');
      const f = h ? h.t : 1;
      ctx.setLineDash([1.5, 1.5]);
      line(
        p.x,
        p.y,
        p.x + dx * f,
        p.y + dy * f,
        h?.kind === 'tank' && h.object.team === p.team ? '#f3c579aa' : '#e5efd760',
        0.25,
      );
      ctx.setLineDash([]);
      circle(p.x + dx * f, p.y + dy * f, 0.7, '#f5f4cc85');
    }
    game.tanks.filter((t) => t.alive && t.id !== localPlayerId).forEach(drawTank);
    if (p.alive) drawTank(p);
    if (!p.alive && focus.alive && game.tankOpacity(focus)) {
      ctx.save();
      ctx.globalAlpha = game.tankOpacity(focus);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.arc(focus.x, focus.y, config.tank.size * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    pickupFlows = pickupFlows.filter((f) => game.time - f.time < config.pickups.collectSeconds);
    for (const f of pickupFlows) {
      const t = game.tanks[f.id], progress = (game.time - f.time) / config.pickups.collectSeconds;
      const opacity = game.tankOpacity(t);
      if (!opacity) continue;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.strokeStyle = '#baffdf';
      ctx.lineWidth = 0.3;
      ctx.globalAlpha = opacity * Math.sin(Math.PI * Math.min(1, progress + 0.12));
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 1.1, rise = (progress + i * 0.13) % 1;
        const y = 2 - rise * 9;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - 1.3, y - 1, x + 1.3, y - 2.2, x, y - 3.2);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const t of game.tanks)
      if (t.alive && t.spray) drawWeaponArea(t, t.spray.kind);
    for (const effect of game.effects) {
      if (effect.type !== 'blast' && effect.type !== 'electric') continue;
      const color = effect.type === 'blast' ? config.powerups.explosive.color : config.powerups.electric.color;
      ctx.save();
      ctx.globalAlpha = effect.life / config.presentation.effectSeconds;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius!, 0, Math.PI * 2);
      ctx.stroke();
      if (effect.type === 'electric') {
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6 + game.time;
          const r = effect.radius!;
          ctx.beginPath();
          ctx.moveTo(effect.x, effect.y);
          ctx.lineTo(effect.x + Math.cos(a + 0.15) * r * 0.45, effect.y + Math.sin(a + 0.15) * r * 0.45);
          ctx.lineTo(effect.x + Math.cos(a - 0.12) * r * 0.7, effect.y + Math.sin(a - 0.12) * r * 0.7);
          ctx.lineTo(effect.x + Math.cos(a) * r, effect.y + Math.sin(a) * r);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    for (const b of game.bullets) {
      if (b.explosive) {
        ctx.strokeStyle = config.powerups.explosive.color;
        ctx.lineWidth = 0.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, config.powerups.explosive.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      line(b.x - Math.cos(b.angle) * 2, b.y - Math.sin(b.angle) * 2, b.x, b.y, '#fce9ad90', 0.45);
      circle(b.x, b.y, Math.max(0.4, config.weapon.width / 2), '#fff2b8');
    }
    fx.draw(ctx);
    game.pickups.filter((p) => game.time < p.landAt).forEach(drawPickup);
    drawGas();
    // 使用屏幕坐标绘制名字，保证窗口尺寸变化后仍然清晰。
    const dpr =
      canvas.width /
      Math.max(
        1,
        canvas.clientWidth || document.querySelector<HTMLElement>('.arena-fit')!.clientWidth,
      );
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = canvas.width / dpr,
      h = canvas.height / dpr,
      worldScale = scale / dpr,
      pres = config.presentation;
    ctx.textAlign = 'center';
    ctx.lineWidth = pres.labelOutlinePixels;
    ctx.strokeStyle = '#17241f';
    ctx.font = `600 ${pres.nameFontPixels}px sans-serif`;
    for (const t of game.tanks.filter((t) => t.alive)) {
      const opacity = game.tankOpacity(t);
      if (!opacity) continue;
      const label = (t.aiProfile ? aiLabel(t) + ' ' : '') + t.name + (t.id === localPlayerId ? ' · 你' : ''),
        face = pres.expressions;
      const tx = (t.x - cameraX) * worldScale, ty = (t.y - cameraY) * worldScale;
      if (tx < 0 || tx > w || ty < 0 || ty > h) continue;
      const x = tx,
        y = (t.y - cameraY) * worldScale + pres.labelOffsetPixels;
      ctx.save();
      ctx.globalAlpha = opacity;
      if (!chatter.bubbles.has(t.id) && TankExpressions.visible(game.time, face)) {
        const faceY =
          (t.y - cameraY - face.topOffsetWorld) * worldScale - face.gapPixels - face.sizePixels / 2;
        TankExpressions.draw(
          ctx,
          TankExpressions.state(t, face),
          face,
          (t.x - cameraX) * worldScale,
          faceY,
          team(t).color,
        );
      }
      ctx.fillStyle = team(t).color;
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
      ctx.restore();
    }
    for (const item of game.pickups.filter(
      (p) => game.pickupReady(p) && config.powerups[p.type as PowerupKind]?.name,
    )) {
      const def = config.powerups[item.type as PowerupKind],
        x = (item.x - cameraX) * worldScale,
        y = (item.y - cameraY) * worldScale + pres.labelOffsetPixels;
      ctx.save();
      ctx.globalAlpha = game.pickupOpacity(item);
      ctx.fillStyle = def.color;
      ctx.strokeText(def.name, x, y);
      ctx.fillText(def.name, x, y);
      ctx.restore();
    }
    drawBubbles(ctx, chatter, game.tanks, game.time, w, h, worldScale, cameraY, cameraX, (t) => game.tankOpacity(t));
    killFloats = killFloats.filter((f) => game.time - f.time < pres.killFloatSeconds);
    ctx.font = `bold ${pres.floatFontPixels}px sans-serif`;
    ctx.fillStyle = pres.killColor;
    for (const f of killFloats) {
      const progress = (game.time - f.time) / pres.killFloatSeconds,
        half = ctx.measureText(f.text).width / 2;
      const x = Math.max(half, Math.min(w - half, (f.x - cameraX) * worldScale)),
        y = Math.max(
          pres.floatFontPixels,
          Math.min(
            h - pres.floatFontPixels,
            (f.y - cameraY) * worldScale - pres.labelOffsetPixels - progress * pres.floatRisePixels,
          ),
        );
      ctx.globalAlpha = 1 - progress;
      ctx.textAlign = 'left';
      let left = x - half;
      for (const [text, color] of [
        [game.tanks[f.id].name, team(game.tanks[f.id]).color],
        ['击杀了', pres.killColor],
        [game.tanks[f.target].name, team(game.tanks[f.target]).color],
      ]) {
        ctx.fillStyle = color;
        ctx.strokeText(text, left, y);
        ctx.fillText(text, left, y);
        left += ctx.measureText(text).width;
      }
    }
    ctx.globalAlpha = 1;
    if (mode !== 'intro' && (game.preparationRemaining > 0 || game.time < 2)) {
      const text = game.preparationRemaining > 0 ? String(Math.ceil(game.preparationRemaining)) : '开始战斗';
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${game.preparationRemaining > 0 ? 52 : 32}px sans-serif`;
      ctx.strokeStyle = '#17241f';
      ctx.fillStyle = '#e7f0d8';
      ctx.lineWidth = 6;
      const y = Math.max(100, Math.min(150, h * 0.2));
      ctx.strokeText(text, w / 2, y, w - 32);
      ctx.fillText(text, w / 2, y, w - 32);
      ctx.restore();
    }
    if (supplyAt !== null && game.time - supplyAt < config.pickups.noticeSeconds) {
      const progress = (game.time - supplyAt) / config.pickups.noticeSeconds;
      const text = '一大批补给到达战场，请尽快抢占';
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.min(24, Math.max(12, (w - 32) / text.length))}px sans-serif`;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 4);
      ctx.strokeStyle = '#17241f';
      ctx.fillStyle = '#ffe3a3';
      ctx.lineWidth = 4;
      const y = Math.min(150, h * 0.25) - progress * 30;
      ctx.strokeText(text, w / 2, y, w - 32);
      ctx.fillText(text, w / 2, y, w - 32);
      ctx.restore();
    }
    ctx.textAlign = 'left';
    combatLog = combatLog.filter((f) => game.time - f.time < pres.combatLogSeconds);
    $('combat-log').replaceChildren(
      ...combatLog.map((f) => {
        const row = document.createElement('div');
        row.className = f.kill ? 'combat-kill' : 'combat-hit';
        if (f.pickup) row.append(coloredName(f.id), document.createTextNode(f.pickup));
        else row.append(
          coloredName(f.id),
          document.createTextNode(f.kill ? '击杀了' : '击中了'),
          coloredName(f.target!),
        );
        return row;
      }),
    );
    $('feed').replaceChildren(
      ...feed.map((f) => {
        const row = document.createElement('div'), time = document.createElement('time');
        time.textContent = f.time;
        row.append(time);
        if (f.id !== undefined && f.pickup) row.append(coloredName(f.id), document.createTextNode(f.pickup));
        else row.append(document.createTextNode(f.text));
        return row;
      }),
    );
    const showRampage = rampage && game.time - rampage.time < pres.rampageSeconds;
    $('rampage').classList.toggle('show', !!showRampage);
    if (showRampage && rampage) {
      $('rampage-name').replaceChildren(
        coloredName(rampage.id),
        document.createTextNode('正在暴走'),
      );
      $('rampage-count').textContent = rampage.streak + ' 连杀';
    }
  }
  function frame(now: number) {
    const delta = Math.min(config.simulation.maxFrame, (now - last) / 1000);
    last = now;
    if (mode === 'playing' && !multiplayer.battle) {
      accumulator += delta;
      let steps = 0;
      while (
        accumulator >= config.simulation.step &&
        steps < config.simulation.maxSteps &&
        mode === 'playing'
      ) {
        game.step(config.simulation.step, {
          up: keys.KeyW, down: keys.KeyS, left: keys.KeyA, right: keys.KeyD,
          aimUp: keys.ArrowUp, aimDown: keys.ArrowDown, aimLeft: keys.ArrowLeft, aimRight: keys.ArrowRight,
          fire: firePending,
          dash: dashPending,
        });
        firePending = false;
        dashPending = false;
        accumulator -= config.simulation.step;
        steps++;
        events();
      }
    } else accumulator = 0;
    if (multiplayer.battle) {
      if (now >= inputAt) {
        multiplayer.inputState(mode === 'playing' ? {
          up: !!keys.KeyW, down: !!keys.KeyS, left: !!keys.KeyA, right: !!keys.KeyD,
          aimUp: !!keys.ArrowUp, aimDown: !!keys.ArrowDown, aimLeft: !!keys.ArrowLeft, aimRight: !!keys.ArrowRight, fire: firePending, dash: dashPending,
        } : {});
        firePending = false;
        dashPending = false;
        inputAt = now + SNAPSHOT_MS;
      }
      if (latestSnapshot) {
        const progress = Math.min(1, Math.max(0, (now - snapshotAt) / SNAPSHOT_MS));
        for (const t of game.tanks) {
          const target = latestSnapshot.tanks[t.id], prev = previousPositions[t.id];
          if (!target || !prev) continue;
          t.x = prev.x + (target.x - prev.x) * progress;
          t.y = prev.y + (target.y - prev.y) * progress;
          t.angle = prev.angle + TankEngine.angleDiff(target.angle, prev.angle) * progress;
          t.body = prev.body + TankEngine.angleDiff(target.body, prev.body) * progress;
        }
      }
    }
    if (now >= hudAt) {
      updateHUD();
      hudAt = now + config.presentation.hudInterval * 1000;
    }
    audio.update(game, mode === 'playing' && sound, listener());
    $('damage-flash').style.opacity = String(
      hurtFlashAt === null
        ? 0
        : config.effects.damageFlash.alpha *
            Math.max(0, 1 - (now - hurtFlashAt) / (config.effects.damageFlash.seconds * 1000)),
    );
    if (now > toastUntil) $('toast').classList.remove('show');
    render();
    requestAnimationFrame(frame);
  }
  function resetNetworkView() {
    latestSnapshot = null;
    localPlayerId = 0;
    config = structuredClone(TANK_CONFIG);
    $('mode-tag').textContent = '单机战场';
    ($('settings') as HTMLButtonElement).disabled = false;
    document.querySelectorAll<HTMLElement>('.restart').forEach(b => b.textContent = '再来一局');
    newGame();
  }
  multiplayer = new Multiplayer(document, {
    panel() { mode = 'network'; showPanel('network-panel'); },
    home(message) { resetNetworkView(); $('multiplayer-status').textContent = message; },
    reset: resetNetworkView,
    start(nextConfig, playerId, snapshot) {
      config = nextConfig;
      localPlayerId = playerId;
      newGame(true);
      game.setHumanPlayers(snapshot.tanks.filter(t => !t.aiProfile).map(t => t.id));
      applySnapshot(game, snapshot);
      toast(game.tanks[localPlayerId].name + ' · 已加入' + team(game.tanks[localPlayerId]).name + '阵营');
      latestSnapshot = snapshot;
      previousPositions = snapshot.tanks.map(t => ({ x: t.x, y: t.y, angle: t.angle, body: t.body }));
      snapshotAt = performance.now();
      $('mode-tag').textContent = '联机战场';
      $('settings').setAttribute('disabled', '');
      document.querySelectorAll<HTMLElement>('.restart').forEach(b => b.textContent = '返回房间');
      events(); updateHUD();
    },
    snapshot(snapshot) {
      previousPositions = game.tanks.map(t => ({ x: t.x, y: t.y, angle: t.angle, body: t.body }));
      latestSnapshot = snapshot;
      snapshotAt = performance.now();
      applySnapshot(game, snapshot);
      events();
    },
  });
  function returnFromRoom() {
    if (!multiplayer.battle) return;
    if (game.over) { report(); return; }
    mode = 'playing'; showPanel(null); canvas.focus();
  }
  $('net-return').onclick = returnFromRoom;
  try {
    newGame();
    resize();
    requestAnimationFrame(frame);
  } catch (error) {
    $('intro-copy').textContent =
      '无法启动：' + (error instanceof Error ? error.message : String(error));
    $<HTMLButtonElement>('start').disabled = true;
    console.error(error);
  }
})();
