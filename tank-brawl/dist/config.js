/* 《坦克大乱斗》唯一数值配置。单位：米、秒、角度（deg）、生命点。
 * 修改后刷新网页。战斗、地图、AI、道具、表现参数均在此集中维护。
 * 规则中 0/1、坐标换算及数学常量不是可调平衡参数。
 */
const TANK_CONFIG = {
  world: { size: 300, layoutSeed: 20261128, grid: 10, spawnMargin: 18, spawnSeparation: 35, centerClearSize: 44, placementAttempts: 4000 },
  match: { tanks: 16, teamCount: 4, shuffleSeconds: 60, shuffleWarning: 5, allianceBreakSeconds: 3 },
  tank: { size: 5, hp: 5, speed: 10, barrelTurnDeg: 120, shotStopBefore: 0.2, shotStopAfter: 0.2 },
  weapon: { damage: 1, reload: 5, speed: 50, range: 100, width: 0.6, hitScore: 1, killScore: 5 },
  gas: { interval: 10, step: 5, damageInterval: 1, damage: 1, warning: 3 },
  pickups: { bananaCount: 12, candyCount: 16, radius: 1.5, stunSeconds: 1, spinDeg: 840, heal: 1, separation: 10 },
  obstacles: {
    gap: 8, slowMultiplier: 0.6,
    house: { count: 8, hp: 3, width: 12, height: 12, solid: true, destructible: false },
    wall: { count: 12, hp: 2, width: 16, height: 3, solid: true, destructible: false },
    tree: { count: 20, hp: 1, width: 6, height: 6, solid: true, destructible: false },
    rock: { count: 20, hp: 1, width: 3, height: 2.5, solid: false, destructible: true },
    bin: { count: 20, hp: 1, width: 1.8, height: 1.8, solid: false, destructible: true }
  },
  powerups: {
    initialCount: 9, spawnInterval: 18, spawnBatch: 2, maxActive: 12,
    spawnAttempts: 120, spawnMargin: 6, separation: 9, searchRange: 45,
    boost: { name: '极速燃料', symbol: '»', color: '#8fe7ff', duration: 8, speedMultiplier: 1.5 },
    rapid: { name: '急速装填', symbol: '↻', color: '#ffcb75', duration: 8, reloadRate: 2 },
    shield: { name: '护盾电池', symbol: '◇', color: '#baafff', duration: 12, charges: 1 }
  },
  ai: {
    decisionInterval: 0.2, reactionMin: 0.35, reactionMax: 0.6, aimErrorDeg: 3,
    lowHp: 2, preferredMin: 25, preferredMax: 60, retreatDistance: 18,
    dodgeHorizon: 0.85, dodgeClearance: 2, safeMargin: 14, healSearchRange: 90,
    // 小圈按边长收缩安全余量；到达容差同时用于终点和进圈判定。
    safeMarginRatio: 0.08, arrivalTolerance: 0.35, closeCombatRange: 15,
    // 目标点分散与局部让路，不允许穿透或推动其他坦克。
    separationDistance: 8, separationWeight: 3, avoidanceLookahead: 0.4,
    coverClearance: 4, goalSearchRadius: 12, goalSearchRings: 2, goalSearchDirections: 8,
    repathInterval: 1.2, waypointReach: 3, stuckSeconds: 1, stuckMovement: 0.5,
    wanderSeconds: 8, targetHealthWeight: 8, targetDistanceWeight: 0.45,
    crowdedRadius: 40, crowdedEnemies: 3, orbitSeconds: 3,
    fireAngleToleranceDeg: 4, threatPenalty: 35,
    pathCell: 6, steeringAnglesDeg: [35, -35, 70, -70, 110, -110, 180]
  },
  // 连杀按相邻两次击杀间隔计算；超过窗口或死亡则重新计数。
  combat: { rampageKills: 3, streakWindow: 20 },
  names: {
    pool: ['无敌铁牛','神之一手','漆黑烈焰','终焉魔王','苍穹霸主','不灭战魂','雷霆帝君','红莲暴君',
      '破晓之刃','绝对零度','钢铁修罗','疾风剑豪','混沌骑士','深渊行者','天命之子','虚空之王',
      '星陨战神','暗夜裁决','白银獠牙','赤焰狂龙','永恒梦魇','末日审判','黄金猛虎','冰霜领主',
      '爆裂天使','鬼神无双','天启狂徒','黑羽战皇','烈日孤狼','银河铁拳','风暴之眼','逆天战尊',
      '绝影神枪','闪光骑士','狂暴熊猫','灭世甜心','圣光铁壁','恶龙咆哮','不败咸鱼','轰天大圣',
      '雷火双绝','九天玄雷','破军星君','浴火凤凰','机械邪神','无双战姬','流星追猎','苍蓝魔炮',
      '绯红之王','极夜先锋','霸王铁蹄','重装判官','次元旅者','爆炎少年','至尊钢牙','天罚使者',
      '修罗战车','幻影猎手','龙魂铁卫','狂战之心','地狱火花','孤高王者','超绝炮王','混世铁蛋']
  },
  audio: {
    masterVolume: 0.65, effectsVolume: 0.7, musicVolume: 0.28,
    musicFile: 'assets/battle-drums.mp3', hearingRange: 140, maxVoices: 16,
    fadeSeconds: 0.06, sampleFadeSeconds: 0.18, noiseSeconds: 1, attackSeconds: 0.008, floorGain: 0.0001,
    movementThreshold: 0.1, rotationThreshold: 0.01,
    // 素材音效：引擎轰鸣与导弹喷气随动作淡入淡出。
    engine: { sample: 'engine', playbackRate: 0.9, rateRange: 0.14, volume: 0.38 },
    turret: { frequency: 165, pitchRange: 110, volume: 0.012, wave: 'triangle' },
    flight: { sample: 'flight', playbackRate: 0.95, rateRange: 0.12, volume: 0.24 },
    sounds: {
      shot: { frequency: 155, endFrequency: 38, seconds: 0.32, volume: 0.42, noise: 0.65, filter: 1200, wave: 'triangle' },
      impact: { sample: 'explosion', playbackRate: 1, seconds: 1.6, volume: 0.6 },
      kill: { sample: 'explosion', playbackRate: 0.8, seconds: 2, volume: 0.7 },
      rampage: { frequency: 440, endFrequency: 880, seconds: 0.5, volume: 0.17, noise: 0, filter: 2400, wave: 'triangle' },
      candy: { frequency: 740, endFrequency: 1200, seconds: 0.22, volume: 0.16, noise: 0, filter: 2400, wave: 'sine' },
      ready: { frequency: 520, endFrequency: 780, seconds: 0.12, volume: 0.11, noise: 0, filter: 2400, wave: 'sine' },
      shuffle: { frequency: 370, endFrequency: 740, seconds: 0.35, volume: 0.16, noise: 0, filter: 2400, wave: 'triangle' },
      danger: { frequency: 180, endFrequency: 90, seconds: 0.3, volume: 0.16, noise: 0, filter: 2400, wave: 'triangle' }
    }
  },
  // 特效尺寸与速度使用世界单位（米、米/秒），时长使用秒。
  effects: {
    maxParticles: 600, maxBursts: 64, minSpeedRatio: 0.35, minLifeRatio: 0.55,
    white: '#fff9df', yellow: '#ffd66b', orange: '#ff852f',
    glowAlpha: 0.55, coreRatio: 0.55, startRadiusRatio: 0.2,
    shockwaveWidth: 0.35, sparkTailSeconds: 0.035, hotRatio: 0.35,
    tracks: { maxMarks: 1200, spacing: 1.2, seconds: 12, width: 0.75, length: 1.25, offsetRatio: 0.37, alpha: 0.32, color: '#18261d', maxSegment: 5 },
    damageFlash: { seconds: 0.32, alpha: 0.68, clearCenterPercent: 55, color: '#f12d38' },
    muzzle: { seconds: 0.18, length: 7, width: 2.2, particles: 10, speed: 25, spreadDeg: 45, particleRadius: 0.25 },
    trail: { spacing: 0.45, seconds: 0.12, radius: 0.23, drift: 0.6, growth: 1, alpha: 0.5 },
    impact: { seconds: 0.45, radius: 4.5, particles: 20, speed: 19, spreadDeg: 360, particleRadius: 0.3 },
    explosion: { seconds: 0.75, radius: 9, particles: 34, speed: 28, spreadDeg: 360, particleRadius: 0.4 },
    smoke: { count: 7, seconds: 0.9, radius: 1.2, speed: 4, growth: 2, alpha: 0.3, color: '#565650' }
  },
  simulation: { step: 1 / 60, maxFrame: 0.1, maxSteps: 8 },
  presentation: {
    teams: [
      { name: '薄荷', color: '#60dfbf', symbol: '●' },
      { name: '珊瑚', color: '#ff8d7c', symbol: '▲' },
      { name: '蓝莓', color: '#91baff', symbol: '■' },
      { name: '葡萄', color: '#d5a0f1', symbol: '◆' }
    ],
    background: '#171e1d', ground: '#334038', grid: '#425047', gas: '#bfdf63',
    effectSeconds: 0.55, toastSeconds: 2.4, feedCount: 5, leaderCount: 6,
    hudInterval: 0.12, pixelRatioMax: 2,
    combatLogCount: 4, combatLogSeconds: 4, killFloatSeconds: 2.6,
    rampageSeconds: 3.2, maxKillFloats: 6, floatRisePixels: 65,
    powerupRadius: 2.1, powerupSymbolSize: 2.7, shieldRadius: 3.6, shieldLineWidth: 0.35, buffOrbitRadius: 4.3, buffDotRadius: 0.4,
    wreckBody: '#695c49', wreckTracks: '#292e29', wreckEdges: '#a18d6a', wreckScorch: '#14201990',
    expressions: { lowMaxHp: 1, highMinHp: 5, intervalSeconds: 5, visibleSeconds: 1, sizePixels: 14, topOffsetWorld: 8, gapPixels: 3, outlinePixels: 1.2, ink: '#15221d', sweat: '#b2efff' },
    nameFontPixels: 11, floatFontPixels: 16, labelOffsetPixels: 18,
    labelOutlinePixels: 3, killColor: '#ffe49b', rampageColor: '#ffbc69' 
  }
};
if (typeof module !== 'undefined') module.exports = TANK_CONFIG;
else window.TANK_CONFIG = TANK_CONFIG;
