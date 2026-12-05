const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game } = require('../src/engine.ts');
const { AI_PROFILES, AI_SKILLS, aiLabel } = require('../src/ai.ts');

function scene(profile = 'assault', n = 3) {
  const c = structuredClone(config);
  c.match.preparationSeconds = 0;
  c.match.tanks = n;
  c.powerups.initialCount = c.powerups.spawnBatch = 0;
  for (const k of ['mysteryCount', 'bombCount']) c.pickups[k] = 0;
  for (const o of Object.values(c.obstacles)) if (typeof o === 'object') o.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t, i) => Object.assign(t, {
    x: 100 + i * 50, y: 150, team: i, angle: 0, body: 0, aim: 0,
    nextThink: Infinity, nextPath: 0, checkAt: Infinity, lockedUntil: Infinity,
    aiProfile: i ? profile : null, aiSkill: i ? 'standard' : null,
  }));
  g.tanks[0].alive = false;
  return g;
}
function pickup(g, type, x, y = 150, extra = {}) {
  const p = { id: 100 + g.pickups.length, type, x, y, active: true, spawnedAt: 0,
    landAt: 0, expiresAt: 30, ...extra };
  g.pickups.push(p); return p;
}
function decide(g) { g.tanks[1].nextPath = 0; g.chooseAI(g.tanks[1]); return g.tanks[1].goal; }

test('分组随机覆盖全部策略和能力，种子可复现且玩家无标签', () => {
  const a = new Game(config, 12), b = new Game(config, 12);
  const identities = g => g.tanks.map(t => [t.aiProfile, t.aiSkill]);
  assert.deepEqual(identities(a), identities(b));
  assert.equal(new Set(a.tanks.slice(1, 7).map(t => t.aiProfile)).size, 6);
  assert.equal(new Set(a.tanks.slice(1, 4).map(t => t.aiSkill)).size, 3);
  assert.equal(aiLabel(a.tanks[0]), '');
  assert.notDeepEqual(identities(a), identities(new Game(config, 13)));
  for (const t of a.tanks.slice(1)) {
    assert.equal(aiLabel(t), AI_PROFILES[t.aiProfile]);
    const icon = aiLabel(t);
    for (const skill of Object.keys(AI_SKILLS)) { t.aiSkill = skill; assert.equal(aiLabel(t), icon); }
  }
});

test('相同场景进攻接近、自保撤离、狙击拉远', () => {
  const assault = scene('assault'), survivor = scene('survivor'), sniper = scene('sniper');
  survivor.tanks[1].hp = 4; survivor.tanks[2].x = 185; sniper.tanks[2].x = 180;
  assert.ok(decide(assault).x > 150);
  assert.ok(decide(survivor).x < 150);
  assert.ok(decide(sniper).x < 150);
});

test('物资型即使近敌也抢补给，进攻型保持战斗', () => {
  for (const profile of ['scavenger', 'assault']) {
    const g = scene(profile); g.tanks[2].x = 162;
    pickup(g, 'shield', 150, 120);
    const goal = decide(g);
    if (profile === 'scavenger') assert.deepEqual(goal, { x: 150, y: 120 });
    else assert.ok(goal.x < 150);
  }
});

test('自保优先安全糖果，物资型受伤也捡糖；满血不主动争抢糖果', () => {
  for (const profile of ['survivor', 'scavenger']) {
    const g = scene(profile); g.tanks[1].hp = 4;
    pickup(g, 'candy', 145, 120);
    assert.deepEqual(decide(g), { x: 145, y: 120 });
    g.tanks[1].hp = g.c.tank.hp;
    assert.notDeepEqual(decide(g), { x: 145, y: 120 });
  }
});

test('全部策略只争抢已落地有效安全补给且不主动吃已知危险物', () => {
  for (const profile of Object.keys(AI_PROFILES)) {
    const g = scene(profile); g.tanks[2].x = 270;
    for (const [type, extra] of [['shield', { landAt: 1 }], ['rapid', { expiresAt: 0 }],
      ['boost', { active: false }], ['banana', {}], ['bomb', {}]]) {
      g.pickups = []; pickup(g, type, 150, 120, extra);
      assert.notDeepEqual(decide(g), { x: 150, y: 120 }, profile + type);
    }
    g.pickups = []; pickup(g, 'mystery', 150, 130);
    assert.deepEqual(decide(g), { x: 150, y: 130 }, profile);
    g.pickups = []; g.gasInset = 100; pickup(g, 'shield', 99, 150);
    assert.notEqual(decide(g).x, 99);
  }
});

test('跟随保持队友后方间距，死亡或敌对后下一决策立即改选', () => {
  const g = scene('follower', 4), t = g.tanks[1], ally = g.tanks[2];
  ally.team = t.team; ally.x = 190; ally.y = 120;
  g.tanks[3].x = 270;
  pickup(g, 'boost', 140);
  assert.deepEqual(decide(g), { x: 176, y: 120 });
  ally.alive = false;
  g.chooseAI(t); assert.notDeepEqual(t.goal, { x: 176, y: 120 });
  ally.alive = true; g.chooseAI(t); assert.deepEqual(t.goal, { x: 176, y: 120 });
  ally.team = 3; g.chooseAI(t); assert.notDeepEqual(t.goal, { x: 176, y: 120 });
  ally.team = t.team; g.tanks[3].x = 160; g.tanks[3].y = 150;
  assert.ok(decide(g).x < t.x, '近身敌人优先撤离');
});

test('狙击在远距离驻留，超射程接近且被永久障碍挡住时绕行', () => {
  const g = scene('sniper'), t = g.tanks[1];
  g.tanks[2].x = 185; assert.deepEqual(decide(g), { x: t.x, y: t.y });
  g.tanks[2].x = 270; assert.ok(decide(g).x > t.x);
  g.tanks[2].x = 185;
  g.obstacles.push({ id: 9, type: 'wall', x: 170, y: 150, w: 4, h: 24, hp: 2,
    maxHp: 2, solid: true, destructible: false });
  g.buildGrid(); assert.ok(Math.abs(decide(g).y - 150) > 12);
});

test('游击装填撤离、就绪接近、适距横移', () => {
  const g = scene('skirmisher'), t = g.tanks[1]; g.tanks[2].x = 220;
  t.reloads = [2, 2, 2]; assert.ok(decide(g).x < 150);
  t.reloads = [0, 0, 0]; assert.ok(decide(g).x > 150);
  g.tanks[2].x = 190; assert.notEqual(decide(g).y, 150);
});

test('所有策略毒区进圈优先于物资或跟随，最终圈仍有有限目标', () => {
  for (const profile of Object.keys(AI_PROFILES)) {
    const g = scene(profile), t = g.tanks[1]; t.x = 15;
    pickup(g, 'shield', 15, 170);
    const goal = decide(g); assert.ok(goal.x > t.x); assert.equal(goal.y, t.y);
    g.gasInset = 150; const final = decide(g);
    assert.ok(Number.isFinite(final.x) && Number.isFinite(final.y));
  }
});

test('阵营重组保留身份并清除旧路线与躲弹，反应时长按能力变化', () => {
  const g = scene(), t = g.tanks[1]; t.aiSkill = 'elite';
  const before = [t.aiProfile, t.aiSkill];
  t.path = [{ x: 5, y: 5 }]; t.goal = t.path[0]; t.target = 2;
  t.dodgeBullet = {}; t.dodgeAt = 9;
  g.shuffle();
  assert.deepEqual([t.aiProfile, t.aiSkill], before);
  assert.deepEqual(t.path, []); assert.equal(t.goal, null); assert.equal(t.target, null);
  assert.equal(t.dodgeAt, undefined); assert.equal(t.dodgeBullet, undefined);
  assert.ok(t.nextThink >= g.c.ai.reactionMin * .6 && t.nextThink <= g.c.ai.reactionMax * .6);
});

test('实际决策频率、躲弹延迟、预判和瞄准误差随能力变化，基础属性不变', () => {
  const intervals = [], reactions = [], leads = [], errors = [];
  for (const skill of Object.keys(AI_SKILLS)) {
    const g = scene(), t = g.tanks[1]; t.aiSkill = skill; t.nextThink = 0;
    g.rand = () => .5;
    g.bullets = [{ x: 130, y: 150, angle: 0, owner: 2, travel: 0 }];
    g.step(.01);
    intervals.push(t.nextThink - g.time); reactions.push(t.dodgeAt - g.time);
    g.tanks[2].vy = 10; g.chooseAI(t); leads.push(t.aim);
    g.tanks[2].vy = 0; g.rand = () => 1; g.chooseAI(t); errors.push(Math.abs(t.aim));
    assert.equal(t.hp, config.tank.hp); assert.equal(g.speed(t), config.tank.speed);
    g.fire(t); assert.equal(g.reloadSeconds(t), config.weapon.reload);
    assert.equal(g.c.weapon.damage, config.weapon.damage);
    assert.equal(g.c.weapon.range, config.weapon.range);
  }
  assert.ok(intervals[0] > intervals[1] && intervals[1] > intervals[2]);
  assert.ok(reactions[0] > reactions[1] && reactions[1] > reactions[2]);
  assert.ok(leads[0] < leads[1] && leads[1] < leads[2]);
  assert.ok(errors[0] > errors[1] && errors[1] > errors[2]);
});


test('低生命上限的满血坦克不会追逐无法消费的糖果', () => {
  for (const hp of [1, 2]) for (const profile of Object.keys(AI_PROFILES)) {
    const g = scene(profile); g.c.tank.hp = hp; g.tanks[1].hp = hp;
    pickup(g, 'candy', 150, 130);
    assert.notDeepEqual(decide(g), { x: 150, y: 130 });
  }
});

test('已有强化不重复争抢，游击装填优先撤离普通强化', () => {
  const g = scene('scavenger'); pickup(g, 'shield', 150, 120);
  g.tanks[1].shieldUntil = 20; g.tanks[1].shieldCharges = 1;
  assert.notDeepEqual(decide(g), { x: 150, y: 120 });
  g.tanks[1].aiProfile = 'skirmisher'; g.tanks[1].reloads = [3, 3, 3];
  pickup(g, 'rapid', 150, 125);
  assert.ok(decide(g).x < 150);
});


test('各策略交战距离位于射程内，狙击保留65%到85%的区间',()=>{
  const {aiSettings}=require('../src/ai.ts');
  for(const range of [30,50,100])for(const profile of Object.keys(AI_PROFILES)){
    const g=scene(profile);g.c.weapon.range=range;const setting=aiSettings(g.c,g.tanks[1]);
    assert.ok(setting.max<=range*.85);assert.ok(setting.min<=setting.max*.8);
    if(profile==='sniper'){assert.equal(setting.min,range*.65);assert.equal(setting.max,range*.85);}
  }
});
