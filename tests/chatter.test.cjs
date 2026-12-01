const { test } = require('node:test');
const assert = require('node:assert/strict');
const { default: Chatter, CHATTER, drawBubbles, drawSticker } = require('../src/chatter.ts');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
function setup(random = () => 0) {
  const game = new Game(structuredClone(config), 42);
  game.preparationRemaining = 0;
  game.events = []; game.obstacles = []; game.pickups = []; game.bullets = [];
  game.tanks.forEach(t => { t.nextThink = Infinity; t.nextPath = Infinity; t.moveX = t.moveY = 0; });
  const chat = new Chatter(config.presentation.chatter, random); chat.update(game);
  return { game, chat, t: game.tanks[0], ai: game.tanks[1] };
}
const consume = (game, chat) => chat.update(game, game.events.splice(0));
const pickup = (game, tank, type) => game.pickups.push({id:999, x:tank.x,y:tank.y,type,active:true,spawnedAt:0,landAt:0,expiresAt:100});

test('真实拾取事件只生成一个气泡，香蕉恢复仅触发一次，普通停车不触发', () => {
  const { game, chat, t } = setup();
  pickup(game,t,'banana'); game.step(.02,{}); consume(game,chat);
  assert.equal(chat.bubbles.size,1); assert.equal(chat.bubbles.get(0).kind,'banana');
  game.time=t.stunUntil; consume(game,chat);
  assert.equal(chat.bubbles.get(0).kind,'recovered');
  const time=chat.bubbles.get(0).time; game.time+=.1;consume(game,chat);assert.equal(chat.bubbles.get(0).time,time);
  game.time+=10;consume(game,chat);assert.equal(chat.bubbles.size,0);
});

test('真实糖果、强化、炸弹、护盾和受伤事件匹配实际结果', () => {
  for(const kind of ['candy','boost','rapid','shield','bomb']) {
    const {game,chat,t}=setup(); t.hp=4;chat.update(game);
    pickup(game,t,kind);game.step(.02,{});consume(game,chat);
    assert.equal(chat.bubbles.get(0).kind,kind);
  }
  const {game,chat,t,ai}=setup();
  t.shieldUntil=100;t.shieldCharges=1;game.hurt(t,1,ai);consume(game,chat);
  assert.equal(chat.bubbles.get(0).kind,'block');
  game.time=5;game.hurt(t,1,ai);consume(game,chat);assert.equal(chat.bubbles.get(0).kind,'hurt');
});

test('残血优先于同帧受伤、炸弹，死亡者没有气泡', () => {
  const {game,chat,t,ai}=setup(); t.hp=2;chat.update(game);
  game.hurt(t,1,ai); consume(game,chat);assert.equal(chat.bubbles.get(0).kind,'low');
  game.hurt(t,1,ai);consume(game,chat);assert.equal(chat.bubbles.has(0),false);
  const bomb=setup();bomb.t.hp=2;bomb.chat.update(bomb.game);pickup(bomb.game,bomb.t,'bomb');bomb.game.step(.02,{});consume(bomb.game,bomb.chat);assert.equal(bomb.chat.bubbles.get(0).kind,'low');
  t.alive=false;game.emit('pickup',{id:0,kind:'bomb',mystery:true});consume(game,chat);assert.equal(chat.bubbles.has(0),false);
});

test('真实击杀和连杀优先，AI 使用同一入口', () => {
  const {game,chat,ai}=setup();
  for(let i=2;i<5;i++) {const target=game.tanks[i];target.hp=1;game.hurt(target,1,ai);}
  consume(game,chat);assert.equal(chat.bubbles.get(ai.id).kind,'rampage');
  const fresh=setup();fresh.t.hp=1;fresh.game.hurt(fresh.t,1,fresh.ai);consume(fresh.game,fresh.chat);
  assert.equal(fresh.chat.bubbles.get(1).kind,'kill');
});

test('入毒区只响应边界变化，重组有数量上限和优先级抢占', () => {
  const {game,chat,t}=setup(); game.gasInset=10;t.x=1;consume(game,chat);
  assert.equal(chat.bubbles.get(0).kind,'gas');
  game.time=5;consume(game,chat);assert.equal(chat.bubbles.has(0),false);
  game.shuffle();consume(game,chat);assert.equal(chat.bubbles.size,4);
  game.emit('rampage',{id:8,streak:3});consume(game,chat);
  assert.equal(chat.bubbles.get(8).kind,'rampage');assert.equal(chat.bubbles.size,4);
});

test('概率分支、文字表情、去重、AI 策略台词与玩家隔离', () => {
  const absent=setup(()=>.99);absent.game.emit('kill',{id:0,target:1,x:0,y:0});consume(absent.game,absent.chat);assert.equal(absent.chat.bubbles.size,0);
  const {game,chat}=setup();game.emit('kill',{id:0,target:1,x:0,y:0});consume(game,chat);
  const first=chat.bubbles.get(0).text;game.time=5;game.emit('kill',{id:0,target:1,x:0,y:0});consume(game,chat);assert.notEqual(chat.bubbles.get(0).text,first);
  // 单个候选依次消耗排序、概率、类型和文本选择随机值。
  for (const id of [0,1]) {
    const sample=setup();sample.ai.aiProfile='sniper';let seq=[0,0,0,.999];
    const c=new Chatter(config.presentation.chatter,()=>seq.shift()??0);
    c.update(sample.game,[{type:'kill',time:0,id,target:2,x:0,y:0}]);
    assert.equal(c.bubbles.get(id).text,id===1?'距离产生美，也产生快递':'炮弹已签收，概不退货');
  }
  let seq=[0,0,.99];const sticker=new Chatter(config.presentation.chatter,()=>seq.shift()??0);
  sticker.update(game,[{type:'kill',time:game.time,id:0,target:1,x:0,y:0}]);assert.equal(sticker.bubbles.get(0).sticker,'aim');
});

test('冷却、高优先级覆盖、暂停冻结、重开清除所有历史', () => {
  const {game,chat}=setup();const event=kind=>({type:'pickup',time:game.time,id:0,kind,mystery:false});
  chat.update(game,[event('candy')]);const bubble=chat.bubbles.get(0);
  chat.update(game,[event('boost')]);assert.equal(chat.bubbles.get(0),bubble);
  chat.update(game);assert.equal(chat.bubbles.get(0),bubble);
  chat.update(game,[{type:'kill',time:game.time,id:0,target:1,x:0,y:0}]);assert.equal(chat.bubbles.get(0).kind,'kill');
  chat.reset();assert.equal(chat.bubbles.size,0);chat.update(game,[event('candy')]);assert.equal(chat.bubbles.get(0).text,bubble.text);
});

test('聊天不改变同种子战斗状态和事件', () => {
  const a=new Game(structuredClone(config),73),b=new Game(structuredClone(config),73);
  const chat=new Chatter(config.presentation.chatter,()=>.2);chat.update(a);
  for(let i=0;i<600;i++) {a.step(1/60,{});b.step(1/60,{});chat.update(a,a.events);a.events=[];b.events=[];}
  assert.deepEqual(a,b);
});

test('绘制换行、固定上方、随动及边缘裁切、全部统一表情和非法配置', () => {
  const {game,chat}=setup();chat.c={...chat.c,maxWidth:140};const texts=[];
  const ctx=new Proxy({measureText:s=>({width:s.length*13}),fillText:(s)=>texts.push(s)}, {get:(o,k)=>o[k]??(()=>{})});
  for(let i=0;i<4;i++) {game.tanks[i].x=i===0?1:240;game.tanks[i].y=i===0?1:240;chat.bubbles.set(i,{id:i,kind:'kill',time:0,text:CHATTER.kill.texts[1]});}
  const boxes=drawBubbles(ctx,chat,game.tanks,0,320,320,1,0);
  assert.equal(boxes.length,4);
  boxes.forEach((b,i)=>{assert.equal(b.x+b.w/2,game.tanks[i].x);assert.equal(b.y+b.h,game.tanks[i].y-28);});
  assert.ok(boxes[0].x<0&&boxes[0].y<0,'边缘保持上方锚点，由画布裁切');
  game.tanks[0].x+=20;game.tanks[0].y+=35;
  const moved=drawBubbles(ctx,chat,game.tanks,0,320,320,1,0);
  assert.equal(moved[0].x-boxes[0].x,20);assert.equal(moved[0].y-boxes[0].y,35);
  const shifted=drawBubbles(ctx,chat,game.tanks,0,320,320,1,10,15);
  assert.equal(shifted[0].x,moved[0].x-15,'聊天气泡应用横向镜头偏移');
  assert.equal(shifted[0].y,moved[0].y-10,'聊天气泡应用纵向镜头偏移');
  assert.ok(texts.length>boxes.length);
  for(const sticker of new Set(Object.values(CHATTER).map(v=>v.sticker)))drawSticker(ctx,sticker,10,10);
  for(const patch of [{maxBubbles:0},{textChance:2},{seconds:0},{fadeSeconds:10},{cooldown:0}]) {const c=structuredClone(config);Object.assign(c.presentation.chatter,patch);assert.throws(()=>validateConfig(c),/聊天/);}
});


test('续接香蕉不提前恢复，失控中死亡不发恢复台词', () => {
  const {game,chat,t}=setup();t.stunUntil=2;chat.update(game);
  game.time=1;t.stunUntil=4;chat.update(game);
  game.time=2;chat.update(game);assert.equal(chat.bubbles.size,0);
  t.alive=false;t.hp=0;game.time=4;chat.update(game);assert.equal(chat.bubbles.size,0);
});
