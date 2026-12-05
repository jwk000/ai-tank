// Exercise the real input handlers and simulation loop with a minimal DOM surface.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const loadTs = require('./helpers/load-ts.cjs');
const config = require('../src/config.ts').default;
const engine = require('../src/engine.ts');
const elements = new Map(), listeners = {};
let downloadedSource='',downloadedName='';
let multiplayerHooks, multiplayerInstance;
let game, frame, clock = 0;const paintedText=[], curves=[], translations=[], bursts=[], playedSounds=[];
const canvasStack=[], paintedShapes=[], transforms=[], arcs=[];
let audioListener;
const context = new Proxy({globalAlpha:1,tx:0,ty:0,
  save(){canvasStack.push({globalAlpha:this.globalAlpha,tx:this.tx,ty:this.ty,fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,font:this.font});},
  restore(){Object.assign(this,canvasStack.pop());},
  setTransform(...args){transforms.push(args);this.tx=this.ty=0;},
  arc(...args){arcs.push({args,alpha:this.globalAlpha,color:this.strokeStyle});},
  fill(){paintedShapes.push({x:this.tx,y:this.ty,alpha:this.globalAlpha,color:this.fillStyle});},
  stroke(){paintedShapes.push({x:this.tx,y:this.ty,alpha:this.globalAlpha,color:this.strokeStyle});},
  fillText(text,x,y){paintedText.push({text,x,y,color:this.fillStyle,alpha:this.globalAlpha});},
  bezierCurveTo(...args){curves.push(args);},
  translate(...args){translations.push(args);this.tx+=args[0];this.ty+=args[1];},
  measureText:text=>({width:text.length*11})},
  {get:(obj,key)=>obj[key]??(()=>{}),set:(obj,key,value)=>{obj[key]=value;return true;}});
function element() {
  const classes=new Set(),attributes={};
  return {style:{setProperty(k,v){this[k]=v;}},attributes,clientWidth:1280,clientHeight:720,
    listeners:{},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};},
    classList:{toggle(name,force){if(force)classes.add(name);else classes.delete(name);},add(name){classes.add(name);},remove(name){classes.delete(name);},contains(name){return classes.has(name);}},
    setAttribute(key,value){attributes[key]=value;},_text:'',get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x.textContent).join('');},set textContent(value){this._text=String(value);this.children=[];},children:[],append(...items){this.children.push(...items);},click(){downloadedName=this.download;},replaceChildren(...items){this._text='';this.children=items;},focus(){},addEventListener(type,fn){this.listeners[type]=fn;},getContext(){return context;},querySelectorAll(){return [];}};
}
const get = id => {if(!elements.has(id))elements.set(id,element());return elements.get(id);};
const audioCalls=[];
class FakeAudio{constructor(){this.active=false;}setActive(value){this.active=value;audioCalls.push(value);}unlock(){}reset(){}play(type){playedSounds.push(type);}update(game,active,listener){audioListener=listener;this.setActive(active);}}
const window={TANK_CONFIG:config,TankAudio:FakeAudio,TankEffects:require('../src/effects.ts').default,TankExpressions:require('../src/expressions.ts'),devicePixelRatio:1,addEventListener(type,fn){listeners[type]=fn;}};
const sandbox={window,Blob:class{constructor(parts){this.parts=parts;}},URL:{createObjectURL(blob){downloadedSource=blob.parts.join('');return 'blob:test';},revokeObjectURL(){}},setTimeout(fn){fn();},document:{getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:element,createTextNode:String,documentElement:element(),addEventListener(){}},
  TankEngine:{...engine,Game:class extends engine.Game{constructor(c){super(c,42);game=this;}}},
  HTMLInputElement:class {},ResizeObserver:class{observe(){}},structuredClone,console,
  performance:{now:()=>clock},requestAnimationFrame(fn){frame=fn;}};
const originalBurst=window.TankEffects.prototype.burst;
window.TankEffects.prototype.burst=function(...args){bursts.push(args);return originalBurst.apply(this,args);};
const expressions={__esModule:true,...window.TankExpressions};
const chatterModule=require('../src/chatter.ts');
let chatterInstance, chatterRects=[];
const chatterImports={...chatterModule,default:class extends chatterModule.default {
  constructor(c){super(c,()=>0);chatterInstance=this;}
},drawBubbles(...args){chatterRects=chatterModule.drawBubbles(...args);return chatterRects;}};
loadTs(require.resolve('../src/game.ts'),sandbox,{
  './config':{default:config}, './engine':sandbox.TankEngine, './audio':{default:FakeAudio},
  './effects':{default:window.TankEffects}, './expressions':expressions, './chatter':chatterImports,
  './multiplayer': { Multiplayer: class extends require('../src/multiplayer.ts').Multiplayer {
    constructor(doc,hooks){super(doc,hooks);multiplayerHooks=hooks;multiplayerInstance=this;}
  } }
});
const press=(code,repeat=false)=>listeners.keydown({code,repeat,target:{},preventDefault(){}});
const tick=ms=>{clock+=ms;frame(clock);};
// 既有战斗专项从正式战斗阶段开始；准备期单独完整验收。
function startBattle(){get('start').onclick();game.preparationRemaining=0;}
const {cameraView}=require('../src/camera.ts');
const currentCamera=()=>cameraView(config,1280,720,game.tanks[0],game.preparationRemaining);
const visibleTanks=()=>{const c=currentCamera();return game.alive().filter(t=>game.tankOpacity(t)>0&&(t.x-c.x)*c.scale>=0&&(t.x-c.x)*c.scale<=1280&&(t.y-c.y)*c.scale>=0&&(t.y-c.y)*c.scale<=720);};
startBattle();tick(100);assert.equal(audioCalls.at(-1),true,'starting unlocks audio');
assert.ok(game.time>0);
press('KeyQ');const pausedTime=game.time;
assert.equal(get('intel-panel').classList.contains('hidden'),false);
assert.equal(audioCalls.at(-1),false,'Q must immediately pause all audio');
tick(1000);assert.equal(game.time,pausedTime,'Q panel must pause the simulation');
press('KeyQ',true);assert.equal(get('intel-panel').classList.contains('hidden'),false,'held Q must not toggle repeatedly');
press('KeyQ');tick(100);assert.ok(game.time>pausedTime,'closing Q resumes the simulation');
press('Escape');const manuallyPaused=game.time;
press('KeyQ');press('KeyQ');tick(1000);
assert.equal(game.time,manuallyPaused);
assert.equal(get('pause-panel').classList.contains('hidden'),false,'closing Q preserves prior manual pause');
press('Escape');press('KeyQ');get('settings').onclick();get('close-settings').onclick();
assert.equal(get('intel-panel').classList.contains('hidden'),false,'settings returns to paused data panel');
const settingsTime=game.time;tick(1000);assert.equal(game.time,settingsTime);
press('Escape');tick(100);assert.ok(game.time>settingsTime);
assert.equal(get('arena').width,1280);assert.equal(get('arena').height,720);
console.log('PASS Q pause/resume, held-key protection, prior pause, nested settings, Escape, and viewport canvas sizing');

const source=game.tanks[0],target=game.tanks[1];
source.name='无敌铁牛';target.name='神之一手';
game.emit('hit',{id:0,target:1,lethal:false});tick(100);
assert.equal(get('combat-log').children[0].textContent,'无敌铁牛击中了神之一手');
game.emit('hit',{id:0,target:1,lethal:true});game.emit('kill',{id:0,target:1,x:target.x,y:target.y});game.emit('rampage',{id:0,streak:3});tick(100);
assert.equal(get('combat-log').children[0].textContent,'无敌铁牛击杀了神之一手');
assert.equal(get('rampage-name').textContent,'无敌铁牛正在暴走');
assert.equal(get('rampage-count').textContent,'3 连杀');
press('KeyQ');const log=get('combat-log').children.map(x=>x.textContent);tick(10000);
assert.deepEqual(get('combat-log').children.map(x=>x.textContent),log,'pause freezes combat text lifetimes');
get('sound').onclick();press('KeyQ');tick(100);assert.equal(audioCalls.at(-1),false,'mute persists after resuming');
get('sound').onclick();assert.equal(audioCalls.at(-1),true);
startBattle();tick(100);assert.equal(get('combat-log').children.length,0,'new match clears combat messages');
console.log('PASS hit / kill / rampage announcements, frozen text, audio pause and mute, restart cleanup');
game.emit('hit',{id:1,target:0,lethal:false});tick(100);assert.ok(get('damage-flash').style.opacity>0,'player hit triggers red screen edges');
tick(500);assert.equal(Number(get('damage-flash').style.opacity),0,'red flash fades out');
game.emit('hit',{id:0,target:1,lethal:false});tick(100);assert.equal(Number(get('damage-flash').style.opacity),0,'AI damage does not flash the player screen');
game.emit('shield',{id:0});tick(100);assert.equal(Number(get('damage-flash').style.opacity),0,'shield block is not player damage');
console.log('PASS player-only damage flash, fadeout and shield suppression');

startBattle();tick(100);
game.tanks[0].team=0;game.tanks[1].team=1;
game.emit('kill',{id:0,target:1,x:150,y:150});game.emit('rampage',{id:0,streak:3});tick(100);
assert.equal(get('combat-log').children[0].children[0].style.color,config.presentation.teams[0].color);
assert.equal(get('combat-log').children[0].children[2].style.color,config.presentation.teams[1].color);
assert.equal(get('rampage-name').children[0].style.color,config.presentation.teams[0].color);
game.tanks[0].team=2;game.tanks[1].team=3;paintedText.length=0;tick(100);
assert.equal(get('combat-log').children[0].children[0].style.color,config.presentation.teams[2].color,'existing hit / kill log follows current team');
assert.equal(get('combat-log').children[0].children[2].style.color,config.presentation.teams[3].color);
assert.equal(get('rampage-name').children[0].style.color,config.presentation.teams[2].color);
const killVerb=paintedText.findIndex(p=>p.text==='击杀了');assert.ok(killVerb>0);
assert.equal(paintedText[killVerb-1].color,config.presentation.teams[2].color);
assert.equal(paintedText[killVerb+1].color,config.presentation.teams[3].color);
console.log('PASS attacker / target name colors follow current teams in combat log, floating kill text and rampage');

// 使用真实渲染循环验证间歇表情及暂停、重开，不使用墙上时间计时。
const faces=[];expressions.draw=(ctx,mood,c,x,y)=>{faces.push({mood,size:c.sizePixels,x,y,alpha:ctx.globalAlpha});};
startBattle();tick(100);assert.equal(faces.length,0,'开局不显示表情');
press('KeyQ');game.time=5.25;tick(100);assert.equal(faces.length,visibleTanks().length);
assert.equal(faces[0].size,14);assert.equal(faces[0].x,(game.tanks[0].x-currentCamera().x)*currentCamera().scale,'表情水平居中于坦克');
const firstFace={...faces[0]};faces.length=0;tick(10000);
assert.equal(game.time,5.25);assert.deepEqual(faces[0],firstFace,'暂停时保持表情与位置');
faces.length=0;game.time=6;tick(100);assert.equal(faces.length,0,'1秒后隐藏');
game.time=10;tick(100);assert.equal(faces.length,visibleTanks().length,'下个5秒周期重新显示');
faces.length=0;startBattle();tick(100);assert.equal(faces.length,0,'重开重新等待5秒');
console.log('PASS 表情按游戏时间间歇显示、暂停冻结、重开隐藏与14像素顶部居中');

// 导出的 TypeScript 配置必须能直接替换源码配置，并保留全部数值。
get('export-config').onclick();
assert.equal(downloadedName,'config.ts');
const ts=require('typescript'),vm=require('node:vm');
const compiled=ts.transpileModule(downloadedSource,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const exported={};vm.runInNewContext(compiled,{exports:exported});
assert.deepEqual(JSON.parse(JSON.stringify(exported.default)),config);
assert.ok(downloadedSource.includes('export type GameConfig'));
console.log('PASS 配置下载为可编译的 TypeScript 模块，全部数值保持一致');

// 通过页面键盘监听器验证手动瞄准、暂停冻结与空格开火。
startBattle();
game.obstacles=[];game.pickups=[];game.bullets=[];
game.tanks.forEach((t,i)=>Object.assign(t,{x:i?280:100,y:i?280:100,team:i%3,
  angle:0,body:Math.PI,aim:0,nextThink:Infinity,checkAt:Infinity,lockedUntil:i?Infinity:0}));
const aimPlayer=game.tanks[0],aimEnemy=game.tanks[1];
const aimAngle=5*Math.PI/180;
aimEnemy.x=100+Math.cos(aimAngle)*15;aimEnemy.y=100+Math.sin(aimAngle)*15;
press('ArrowDown');tick(20);
assert.ok(aimPlayer.angle>0 && aimPlayer.angle<aimAngle,'方向键手动旋转，不吸附近旁敌人');
assert.equal(aimPlayer.x,100);assert.equal(aimPlayer.y,100);
const aimTime=game.time,pausedAngle=aimPlayer.angle;
press('KeyQ');tick(5000);
assert.equal(game.time,aimTime);assert.equal(aimPlayer.angle,pausedAngle);
press('KeyQ');press('ArrowDown');tick(20);
assert.ok(aimPlayer.angle>pausedAngle,'恢复后继续手动旋转');
press('Escape');const escapeTime=game.time,escapeAngle=aimPlayer.angle;tick(5000);
assert.equal(game.time,escapeTime);assert.equal(aimPlayer.angle,escapeAngle);
press('Escape');
press('AltRight');press('ArrowRight');tick(100);
listeners.keyup({code:'AltRight'});listeners.keyup({code:'ArrowRight'});
assert.ok(Math.abs(aimPlayer.angle)<1e-8);
aimEnemy.y=aimPlayer.y;press('Space');
for(let i=0;i<9;i++)tick(50);
assert.equal(aimPlayer.shots,1,'手动对准后空格仍可开火');
assert.equal(aimEnemy.hp,4,'手动方向的炮弹实际命中敌人');
listeners.keyup({code:'Space'});tick(20);
const releasedAngle=aimPlayer.angle;tick(20);assert.equal(aimPlayer.angle,releasedAngle);
press('AltLeft');press('ArrowUp');tick(20);
listeners.blur();const blurTime=game.time,blurAngle=aimPlayer.angle;tick(1000);assert.equal(game.time,blurTime);
press('Escape');tick(20);assert.equal(aimPlayer.angle,blurAngle,'失焦清键后不继续旋转');
startBattle();const restartedAngle=game.tanks[0].angle;tick(20);assert.equal(game.tanks[0].angle,restartedAngle);
console.log('PASS 手动瞄准键盘接线、Q/Esc暂停、空格命中、松键、失焦与重开');

// 通过实际 Canvas 与事件循环验证空投、闪烁、统一拾取表现和暂停。
startBattle();
game.tanks.forEach(t=>Object.assign(t,{nextThink:Infinity,lockedUntil:Infinity,checkAt:Infinity}));
game.obstacles=[];game.time=60;game.nextShuffle=120;game.spawnSupplies();
paintedText.length=0;curves.length=0;translations.length=0;tick(20);
const supplyText='一大批补给到达战场，请尽快抢占';
assert.ok(paintedText.some(p=>p.text===supplyText));
assert.ok(curves.some(c=>c[0]===-5&&c[1]===-15),'空中显示完整伞面');
assert.ok(translations.some(([x,y])=>y< -20),'从落点上方下降');
press('KeyQ');
const drop=game.pickups.find(p=>p.spawnedAt===60);
drop.type='shield';
game.pickups=[drop];game.time=drop.landAt+.1;curves.length=0;tick(20);
assert.ok(curves.some(c=>c[0]===-5),'落地短暂收伞');
game.time=drop.landAt+1;curves.length=0;tick(20);assert.equal(curves.length,0,'落地完成后移除伞面');
for (const [elapsed, alpha] of [[0,1],[.0625,.625+.375*Math.SQRT1_2],[.125,.625],[.25,.25],[.375,.625],[.5,1]]) {
 game.time=drop.expiresAt-10+elapsed;paintedText.length=0;paintedShapes.length=0;tick(20);
 const label=paintedText.find(p=>p.text===config.powerups.shield.name);
 assert.ok(label && Math.abs(label.alpha-alpha)<1e-9,'强化名字平滑改变透明度');
 const shapes=paintedShapes.filter(p=>p.x===drop.x&&p.y===drop.y);
 assert.ok(shapes.length && shapes.every(p=>Math.abs(p.alpha-alpha)<1e-9),'图标和名字透明度同步');
}
game.time=drop.expiresAt-9.75;paintedText.length=0;tick(20);
const freezeTime=game.time;paintedText.length=0;tick(10000);assert.equal(game.time,freezeTime);
assert.equal(paintedText.find(p=>p.text===config.powerups.shield.name).alpha,.25,'暂停冻结暗相位');
startBattle();game.obstacles=[];game.pickups=[];
game.tanks.forEach(t=>Object.assign(t,{nextThink:Infinity,lockedUntil:Infinity,checkAt:Infinity}));
const kinds=['banana','candy','boost','rapid','shield','bomb'];
for(const kind of kinds){
 game.emit('pickup',{id:0,kind,mystery:kind==='shield'});curves.length=0;tick(20);
 const name=kind==='banana'?'香蕉皮':kind==='candy'?'糖果':kind==='bomb'?'炸弹':config.powerups[kind].name;
 const text=game.tanks[0].name+'获得了'+name+(kind==='shield'?'（盲盒）':'');
 assert.equal(get('combat-log').children[0].textContent,text);
 assert.ok(get('feed').children[0].textContent.endsWith(text));
 assert.ok(curves.some(c=>Math.abs(c[0]-c[2]+2.6)<1e-8),'所有实际结果有上升气流');
}
game.tanks[0].team=2;tick(20);
assert.equal(get('combat-log').children[0].children[0].style.color,config.presentation.teams[2].color);
assert.equal(get('feed').children[0].children[1].style.color,config.presentation.teams[2].color);
press('KeyQ');curves.length=0;tick(20);const frozenCurves=JSON.stringify(curves);
curves.length=0;tick(5000);assert.equal(JSON.stringify(curves),frozenCurves,'暂停冻结气流');
press('KeyQ');game.emit('bomb',{id:0,x:game.tanks[0].x,y:game.tanks[0].y});tick(20);
assert.ok(bursts.some(b=>b[0]==='explosion'));assert.ok(playedSounds.includes('impact'));
assert.ok(get('damage-flash').style.opacity>0,'炸弹伤害触发红闪');
press('KeyQ');game.time+=1;curves.length=0;tick(20);assert.equal(curves.length,0,'气流到期清理');
startBattle();game.pickups=[];game.events=[];curves.length=0;paintedText.length=0;tick(20);
assert.equal(curves.length,0);assert.equal(get('combat-log').children.length,0);
assert.ok(!paintedText.some(p=>p.text===supplyText),'重开清除上局补给提示');
console.log('PASS 空投下降收伞、图标名字闪烁、准确补给飘字、全道具气流与战报、炸弹音画、暂停和重开');

startBattle();tick(100);
const {aiLabel}=require('../src/ai.ts');
const aiTank=game.tanks[1],identity=aiLabel(aiTank);
aiTank.x=game.tanks[0].x;aiTank.y=game.tanks[0].y;tick(20);
assert.ok(paintedText.some(p=>p.text===identity+' '+aiTank.name),'策略图标在战场姓名前');
assert.ok(!paintedText.some(p=>/^(进攻|自保|物资|跟随|狙击|游击) · (新手|标准|精英)$/.test(p.text)),'不绘制旧文字标签');
for(const row of get('leaderboard').children){
 const name=row.children[2].textContent;
 assert.ok(name.includes('（你）')||Object.values(require('../src/ai.ts').AI_PROFILES).some(icon=>name.startsWith(icon+' ')),'排行榜图标在姓名前');
 assert.ok(!/(新手|标准|精英|★)/.test(name),'能力档位不显示');
}
assert.ok(get('leaderboard').children.some(row=>row.textContent.includes('（你）')),'玩家保留你标识');
assert.equal(aiLabel(game.tanks[0]),'');
press('KeyQ');const aiPause=game.time;tick(1000);assert.equal(game.time,aiPause);
press('KeyQ');
for(const t of game.tanks.slice(1)){t.alive=false;t.hp=0;t.deathTime=game.time;}
tick(100);
assert.ok(get('result-ranks').children.some(row=>row.children[2].textContent.startsWith(identity+' '+aiTank.name)),'结算保留已淘汰 AI 的策略图标前缀');
startBattle();tick(100);
assert.equal(new Set(game.tanks.slice(1,7).map(t=>t.aiProfile)).size,6,'重开重新完整分配策略');
console.log('PASS 战场、排行榜、结算策略图标前缀，隐藏能力档位，玩家标识、暂停与重开');

// 使用页面真实事件消费与渲染入口验收聊天，而非只调用绘制函数。
startBattle();tick(100);
game.emit('pickup',{id:0,kind:'banana',mystery:false});
game.emit('kill',{id:1,target:2,x:100,y:100});tick(100);
assert.equal(chatterInstance.bubbles.get(0).kind,'banana');
assert.equal(chatterInstance.bubbles.get(1).kind,'kill');
assert.ok(chatterRects.length>0,'玩家或 AI 气泡进入实际绘制');
press('KeyQ');const frozenBubble=JSON.stringify([...chatterInstance.bubbles]);
tick(10000);assert.equal(JSON.stringify([...chatterInstance.bubbles]),frozenBubble);
faces.length=0;game.time=5.25;tick(100);
assert.equal(faces.length,visibleTanks().filter(t=>!chatterInstance.bubbles.has(t.id)).length,'有聊天气泡的坦克不画周期血量表情');
startBattle();tick(100);assert.equal(chatterInstance.bubbles.size,0,'页面重开清空聊天');
console.log('PASS 玩家与 AI 气泡事件接入、实际绘制、暂停冻结、血量表情互斥和重开清理');

// 使用真实页面循环验收准备期、提示、暂停与重开。
get('start').onclick();
const openingTanks=JSON.stringify(game.tanks), openingItems=JSON.stringify(game.pickups);
paintedText.length=0;curves.length=0;tick(20);
assert.ok(paintedText.some(p=>p.text==='5'));
assert.equal(curves.length,0,'开局地面道具没有伞面或气流');
assert.ok(!paintedText.some(p=>p.text===supplyText),'开局没有补给到达提示');
press('ArrowRight');press('AltLeft');press('Space');
for(const number of [5,4,3,2,1]){
 while(game.preparationRemaining>number-.1)tick(20);
 paintedText.length=0;tick(20);
 assert.ok(paintedText.some(p=>p.text===String(number)),'倒计时逐秒显示');
 assert.equal(JSON.stringify(game.tanks),openingTanks);
 assert.equal(JSON.stringify(game.pickups),openingItems);
 assert.equal(game.time,0);
 if(number===3){
  const remaining=game.preparationRemaining, camera=currentCamera();
  press('KeyQ');tick(10000);assert.equal(game.preparationRemaining,remaining);assert.deepEqual(currentCamera(),camera);
  press('KeyQ');press('Escape');tick(10000);assert.equal(game.preparationRemaining,remaining);press('Escape');
  get('settings').onclick();tick(10000);assert.equal(game.preparationRemaining,remaining);get('close-settings').onclick();
  listeners.blur();tick(10000);assert.equal(game.preparationRemaining,remaining);press('Escape');
 }
}
listeners.keyup({code:'ArrowRight'});listeners.keyup({code:'AltLeft'});listeners.keyup({code:'Space'});
while(game.preparationRemaining>0)tick(20);
paintedText.length=0;tick(20);
assert.ok(paintedText.some(p=>p.text==='开始战斗'));
assert.equal(game.tanks[0].shots,0,'准备期的空格不会在结束后发射');
while(game.time<2.1)tick(20);
paintedText.length=0;tick(20);assert.ok(!paintedText.some(p=>p.text==='开始战斗'));
get('start').onclick();assert.equal(game.preparationRemaining,5);assert.equal(game.time,0);
console.log('PASS 五秒倒计时、初始无伞无通知、冻结全部坦克、Q/Esc/失焦冻结、开始提示两秒及重开');

// 草丛可见性通过真实页面绘制入口核对，包含独立绘制的附件。
startBattle();press('KeyQ');
game.time=5.25;game.pickups=[];game.events=[];game.bullets=[];
game.tanks.forEach((t,i)=>Object.assign(t,{alive:i<3,hp:3,x:i<3?150+(i===1?30:i===2?-30:0):260,y:i<3?150:260,
  team:i===1?1:0,nextThink:Infinity,lockedUntil:Infinity,checkAt:Infinity,shieldUntil:20,shieldCharges:1}));
game.obstacles=[120,150,180].map((x,i)=>({id:900+i,type:'grass',x,y:150,w:18,h:30,hp:1,maxHp:1,solid:false,destructible:false}));
const hiddenEnemy=game.tanks[1],grassAlly=game.tanks[2],alpha=config.presentation.grassAllyAlpha;
function grassFrame(){paintedShapes.length=paintedText.length=faces.length=curves.length=0;tick(20);}
grassFrame();
for(const t of [game.tanks[0],grassAlly]){
 const shapes=paintedShapes.filter(p=>p.x===t.x&&p.y===t.y);
 assert.ok(shapes.length>0);assert.ok(shapes.every(p=>p.alpha===alpha),'车体、血条、护盾和标记半透明');
 assert.ok(paintedText.some(p=>p.text.includes(t.name)&&p.alpha===alpha),'姓名半透明');
}
assert.ok(!paintedShapes.some(p=>p.x===hiddenEnemy.x&&p.y===hiddenEnemy.y),'敌方车体及护盾不绘制');
assert.ok(!paintedText.some(p=>p.text.includes(hiddenEnemy.name)),'敌方姓名不绘制');
assert.equal(faces.length,2);assert.ok(faces.every(p=>p.alpha===alpha),'己方血量表情半透明、敌方隐藏');
for(const t of game.tanks.slice(0,3))chatterInstance.bubbles.set(t.id,{id:t.id,kind:'banana',time:game.time,text:'草丛气泡'+t.id});
grassFrame();assert.equal(chatterRects.length,2);
assert.ok(!paintedText.some(p=>p.text==='草丛气泡1'));
assert.ok(paintedText.some(p=>p.text==='草丛气泡2'&&p.alpha===alpha));
assert.equal(faces.length,0);
// 共同进入一片草丛后，敌人的车体及附属表现也以同样透明度显示。
game.obstacles.push({id:903,type:'grass',x:150,y:150,w:100,h:30,hp:1,maxHp:1,solid:false,destructible:false});
grassFrame();assert.equal(chatterRects.length,3);
assert.ok(paintedText.some(p=>p.text==='草丛气泡1'&&p.alpha===alpha));
assert.ok(paintedText.some(p=>p.text.includes(hiddenEnemy.name)&&p.alpha===alpha));
const sharedEnemyShapes=paintedShapes.filter(p=>p.x===hiddenEnemy.x&&p.y===hiddenEnemy.y);
assert.ok(sharedEnemyShapes.length>0&&sharedEnemyShapes.every(p=>p.alpha===alpha));
chatterInstance.bubbles.clear();grassFrame();assert.equal(faces.length,3);
assert.ok(faces.every(p=>p.alpha===alpha));
game.obstacles.pop();grassFrame();assert.equal(faces.length,2);
assert.ok(!paintedText.some(p=>p.text.includes(hiddenEnemy.name)),'离开共同草丛后恢复隐藏');
// 拾取气流随当前坦克可见性更新，暂停也能正确渲染。
game.emit('pickup',{id:1,kind:'shield',mystery:false});press('KeyQ');tick(20);press('KeyQ');grassFrame();
assert.ok(!paintedShapes.some(p=>p.x===hiddenEnemy.x&&p.y===hiddenEnemy.y));
hiddenEnemy.team=0;grassFrame();
assert.ok(paintedShapes.some(p=>p.x===hiddenEnemy.x&&p.y===hiddenEnemy.y&&p.color==='#baffdf'&&p.alpha>0&&p.alpha<=alpha));
assert.ok(paintedText.some(p=>p.text.includes(hiddenEnemy.name)&&p.alpha===alpha));
hiddenEnemy.team=1;hiddenEnemy.x=210;grassFrame();
assert.ok(paintedText.some(p=>p.text.includes(hiddenEnemy.name)&&p.alpha===1),'离开草丛恢复显示');
const pausedGrassTime=game.time;tick(1000);assert.equal(game.time,pausedGrassTime);
startBattle();assert.equal(game.time,0);assert.equal(chatterInstance.bubbles.size,0);
console.log('PASS 草丛车体、血条、护盾、标记、姓名、表情、聊天和气流可见性，换阵营、离开、暂停及重开');

// 新武器通过真实 HUD、Canvas 和暂停输入入口验收。
startBattle();
game.obstacles=[];game.pickups=[];game.bullets=[];
game.tanks.forEach((t,i)=>Object.assign(t,{x:150+i*25,y:150,team:i?1:0,nextThink:Infinity,checkAt:Infinity,lockedUntil:Infinity}));
for(const kind of ['flame','freeze','explosive','electric']) {
 const player=game.tanks[0];game.collectPowerup(player,{type:kind,active:true});game.fire(player);
 paintedShapes.length=0;tick(160);
 assert.ok(get('player-buffs').textContent.includes(config.powerups[kind].name));
 assert.ok(paintedShapes.some(p=>p.color===config.powerups[kind].color),'绘制当前武器的范围和攻击效果');
 if(kind==='flame'||kind==='freeze') {
  assert.ok(player.spray);const until=player.spray.until, time=game.time;
  press('Escape');tick(1000);assert.equal(game.time,time);assert.equal(player.spray.until,until);press('Escape');
 }
}
const icedPlayer=game.tanks[0];icedPlayer.frozenUntil=game.time+3;icedPlayer.spray=null;
paintedShapes.length=0;tick(160);
assert.equal(get('player-state').textContent,'冰冻中');
assert.ok(paintedShapes.some(p=>p.color==='#a5edff66'),'冻结冰圈');
press('Escape');const iceTime=game.time, iceUntil=icedPlayer.frozenUntil;tick(1000);
assert.equal(game.time,iceTime);assert.equal(icedPlayer.frozenUntil,iceUntil);
startBattle();assert.ok(game.tanks.every(t=>t.weaponKind===null&&t.weaponUntil===0&&t.spray===null&&t.frozenUntil===0));
assert.equal(get('player-buffs').textContent,'');
console.log('PASS 四种子弹道具 HUD、范围与攻击特效、冰冻状态、暂停和重开清理');


// 观战使用真实输入监听器及渲染循环，核对最终世界变换而非内部选择变量。
startBattle();
game.obstacles=[];game.pickups=[];game.bullets=[];game.step=()=>{};
game.tanks.forEach((t,i)=>Object.assign(t,{alive:i<4,x:100+i*30,y:150,team:0}));
const arena=get('arena'), player=game.tanks[0], first=game.tanks[1], second=game.tanks[2], third=game.tanks[3];
arena.width=2560;arena.height=1440;
arena.getBoundingClientRect=()=>({left:73,top:91,width:960,height:540});
function spectatorFrame(expected){
 transforms.length=0;arcs.length=0;tick(160);
 const c=cameraView(config,arena.width,arena.height,expected,0);
 assert.deepEqual(transforms[1],[c.scale,0,0,c.scale,-c.x*c.scale,-c.y*c.scale]);
 assert.equal(audioListener,expected,'持续音效监听位置与镜头一致');
}
function clickWorld(target,focus,button=0){
 const c=cameraView(config,arena.width,arena.height,focus,0), r=arena.getBoundingClientRect();
 arena.listeners.pointerdown({button,clientX:r.left+(target.x-c.x)*c.scale*r.width/arena.width,clientY:r.top+(target.y-c.y)*c.scale*r.height/arena.height});
}
clickWorld(second,player);spectatorFrame(player);
player.alive=false;
game.emit('death',{id:0,killer:1});tick(20);
clickWorld(second,first);spectatorFrame(first);
get('spectate').onclick();
clickWorld(second,first);spectatorFrame(second);
assert.ok(get('map-hint').textContent.includes(second.name));
assert.ok(arcs.some(a=>a.args[0]===second.x&&a.args[1]===second.y&&a.color==='#ffffff'));
second.x=180;second.y=190;spectatorFrame(second);
second.x=298;second.y=298;spectatorFrame(second);
second.x=160;second.y=150;
clickWorld({x:150,y:70},second);spectatorFrame(second);
clickWorld(first,second,2);spectatorFrame(second);
const wreck=game.tanks[4];wreck.x=140;wreck.y=150;
clickWorld(wreck,second);spectatorFrame(second);
game.obstacles=[{type:'grass',x:third.x,y:third.y,w:12,h:12,hp:1}];third.team=1;
clickWorld(third,second);spectatorFrame(second);
game.obstacles=[];
press('Escape');clickWorld(first,second);spectatorFrame(second);press('Escape');
press('KeyQ');clickWorld(first,second);spectatorFrame(second);press('KeyQ');
get('settings').onclick();clickWorld(first,second);spectatorFrame(second);get('close-settings').onclick();
spectatorFrame(second);
// 重叠目标：最近优先，同距按后绘制者优先。
third.x=second.x+2;third.y=second.y;
clickWorld({x:second.x+0.5,y:second.y},second);spectatorFrame(second);
third.x=second.x;clickWorld(second,second);spectatorFrame(third);
game.obstacles=[{type:'grass',x:third.x,y:third.y,w:12,h:12,hp:1}];
spectatorFrame(third);
assert.ok(!arcs.some(a=>a.args[0]===third.x&&a.args[1]===third.y&&a.color==='#ffffff'));
third.team=0;spectatorFrame(third);
assert.ok(arcs.some(a=>a.args[0]===third.x&&a.args[1]===third.y&&a.color==='#ffffff'&&a.alpha===config.presentation.grassAllyAlpha));
third.alive=false;spectatorFrame(first);
game.tanks.forEach(t=>t.alive=false);spectatorFrame(player);
assert.equal(get('map-hint').textContent,'观战：等待结算');
// 结算面板不接受点击，重开后不继承旧目标。
first.alive=true;second.alive=true;
game.emit('over');tick(20);clickWorld(second,first);spectatorFrame(first);
startBattle();game.step=()=>{};game.obstacles=[];
spectatorFrame(game.tanks[0]);
game.tanks[0].alive=false;get('spectate').onclick();spectatorFrame(game.tanks[1]);
arena.width=1280;arena.height=720;
console.log('PASS 观战点击切换、持续跟随、缩放坐标、状态边界、隐身标记、阵亡回退和重开清理');


// 通过真实渲染入口验证装填圆环，联机用非零本地玩家 ID 防止泄露他人状态。
startBattle();game.obstacles=[];game.pickups=[];game.step=()=>{};
const reloadRings=()=>arcs.filter(a=>a.args[2]===3.7 && ['#ffd166','#a4f4b8'].includes(a.color));
const paintReload=()=>{arcs.length=0;tick(20);return reloadRings();};
for(const [reload,portion,color] of [[3,0,'#ffd166'],[1.5,.5,'#ffd166'],[0,1,'#a4f4b8']]) {
  game.tanks[0].reloads=[reload,reload,reload];
  const rings=paintReload();assert.equal(rings.length,3);
  assert.ok(Math.abs(rings[0].args[4]-rings[0].args[3]-(Math.PI*2/3-.12)*portion)<1e-8);
  assert.equal(rings[0].color,color);
}
startBattle();game.obstacles=[];game.pickups=[];
game.tanks.forEach((t,i)=>Object.assign(t,{x:80+i*8,y:100,team:i%3,nextThink:Infinity,checkAt:Infinity,lockedUntil:i?Infinity:0}));
const reloader=game.tanks[0];
assert.equal(paintReload()[0].color,'#a4f4b8');
game.fire(reloader);assert.equal(reloader.reloads[0],3);
paintReload();const initialReload=reloader.reloads[0];
for(let i=0;i<10;i++)tick(50);assert.ok(reloader.reloads[0]<initialReload);
reloader.rapidUntil=game.time+1;const rapidBefore=reloader.reloads[0],rapidAt=game.time;
for(let i=0;i<4;i++)tick(50);
assert.ok(Math.abs(rapidBefore-reloader.reloads[0]-2*(game.time-rapidAt))<1e-8);
press('Escape');const pausedReload=reloader.reloads[0];tick(1000);assert.equal(reloader.reloads[0],pausedReload);
press('Escape');startBattle();assert.equal(paintReload()[0].color,'#a4f4b8');
const {battleSnapshot}=require('../src/multiplayer-protocol.ts');
const authority=new engine.Game(config,42);authority.preparationRemaining=0;authority.obstacles=[];
authority.tanks.forEach((t,i)=>Object.assign(t,{x:140+i*3,y:150,aiProfile:null,reloads:i===1?[1.5,1.5,1.5]:[0,0,0]}));
multiplayerInstance.battle=true;
multiplayerHooks.start(structuredClone(config),1,battleSnapshot(authority));
let rings=paintReload();assert.equal(rings.length,3);assert.equal(rings[0].color,'#ffd166');
assert.ok(Math.abs(rings[0].args[4]-rings[0].args[3]-(Math.PI*2/3-.12)/2)<1e-8,'只显示 ID 1 本人的半满状态');
authority.tanks[1].alive=false;authority.tanks[1].hp=0;
multiplayerHooks.snapshot(battleSnapshot(authority));get('spectate').onclick();
assert.equal(paintReload().length,0,'死亡观战不显示其他坦克装填进度');
multiplayerInstance.battle=false;multiplayerHooks.reset();
console.log('PASS 本人装填圆环进度、开火重置、急速装填、暂停重开和联机身份隔离');


// 冲刺键只产生一次请求，动画与音效接真实事件入口。
startBattle();game.obstacles=[];game.pickups=[];game.c.gas.interval=1000;
game.tanks.forEach((t,i)=>Object.assign(t,{x:i?250:100,y:i?250:100,body:0,nextThink:Infinity,checkAt:Infinity,lockedUntil:i?Infinity:0}));
const dasher=game.tanks[0];playedSounds.length=0;bursts.length=0;
press('ShiftLeft');tick(20);
assert.ok(dasher.dashCooldown>9 && dasher.x>100);
assert.ok(playedSounds.includes('dash'));assert.ok(bursts.some(b=>b[0]==='dash'));
for(let i=0;i<12;i++)tick(50);
assert.ok(Math.abs(dasher.x-120)<1e-8);
const cooldownBefore=dasher.dashCooldown;press('ShiftLeft',true);tick(20);
assert.ok(dasher.dashCooldown<cooldownBefore,'按住键不会重置冷却');
dasher.dashCooldown=0;press('ShiftLeft',true);tick(20);assert.equal(dasher.dashCooldown,0);
listeners.keyup({code:'ShiftLeft'});press('ShiftRight');tick(20);assert.ok(dasher.dashCooldown>9);
listeners.keyup({code:'ShiftRight'});
press('Escape');const frozenDash=dasher.dashCooldown;tick(1000);assert.equal(dasher.dashCooldown,frozenDash);
press('Escape');
startBattle();const freshDash=game.tanks[0];press('ShiftLeft');listeners.blur();
press('Escape');tick(20);assert.equal(freshDash.dashCooldown,0,'失焦清除未消费冲刺');
press('ShiftLeft',true);tick(20);assert.equal(freshDash.dashCooldown,0,'恢复暂停的按住键不触发');
listeners.keyup({code:'ShiftLeft'});
const dashRings=()=>arcs.filter(a=>a.args[2]===4.4 && a.color==='#65dcff');
const paintDash=()=>{arcs.length=0;tick(250);return dashRings();};
game.step=()=>{};game.obstacles=[];
for(const remaining of [10,5,0]) {
  freshDash.dashCooldown=remaining;
  assert.equal(paintDash().length,0,'坦克不显示冲刺圈');
  assert.equal(get('touch-dash-cd').textContent,remaining ? String(remaining) : '');
  assert.equal(get('touch-dash').style['--cooldown'],remaining*10+'%');
}
const dashAuthority=new engine.Game(config,42);dashAuthority.preparationRemaining=0;dashAuthority.obstacles=[];
dashAuthority.tanks.forEach((t,i)=>Object.assign(t,{x:140+i*3,y:150,aiProfile:null,dashCooldown:i===1?5:0}));
multiplayerInstance.battle=true;multiplayerHooks.start(structuredClone(config),1,battleSnapshot(dashAuthority));
assert.equal(paintDash().length,0);
assert.equal(get('touch-dash-cd').textContent,'5');
dashAuthority.tanks[1].alive=false;dashAuthority.tanks[1].hp=0;
multiplayerHooks.snapshot(battleSnapshot(dashAuthority));get('spectate').onclick();assert.equal(paintDash().length,0);
multiplayerInstance.battle=false;multiplayerHooks.reset();
console.log('PASS Shift 冲刺输入、一次性消费、破空音画、本人CD、暂停失焦与联机身份隔离');

// 实时摘要复用对局时钟，提前解散不提前显示补给。
get('start').onclick();tick(250);
assert.equal(get('battle-hud').classList.contains('hidden'),false);
assert.equal(game.time,0);
assert.equal(get('hud-supply-timer').textContent,'60s');
assert.equal(get('hud-gas-timer').textContent,get('gas-timer').textContent);
press('KeyQ');tick(250);
assert.equal(get('battle-hud').classList.contains('hidden'),true);
assert.equal(game.time,0);
press('KeyQ');assert.equal(get('battle-hud').classList.contains('hidden'),false);
game.preparationRemaining=0;game.step=()=>{};
game.time=12.2;game.nextShuffle=60;game.allianceAt=15;
game.tanks[2].score=20;tick(250);
assert.equal(get('hud-shuffle-timer').textContent,'3s · 联盟解散');
assert.equal(get('hud-supply-timer').textContent,'48s');
assert.deepEqual(get('hud-leaderboard').children.map(r=>r.textContent),get('leaderboard').children.map(r=>r.textContent));
assert.equal(get('hud-leaderboard').children.length,config.presentation.leaderCount);
press('Escape');const hudPause=game.time;tick(250);
assert.equal(get('battle-hud').classList.contains('hidden'),true);assert.equal(game.time,hudPause);
press('Escape');assert.equal(get('battle-hud').classList.contains('hidden'),false);
game.time=60;game.nextShuffle=120;game.allianceAt=null;tick(250);
assert.equal(get('hud-supply-timer').textContent,'60s');
game.gasInset=config.world.size/2;tick(250);assert.equal(get('hud-gas-timer').textContent,'0s');
get('start').onclick();tick(250);assert.equal(get('hud-supply-timer').textContent,'60s');
const hudAuthority=new engine.Game(config,42);hudAuthority.preparationRemaining=0;
hudAuthority.time=21.2;hudAuthority.nextShuffle=60;hudAuthority.allianceAt=25;
hudAuthority.tanks[1].score=99;
multiplayerInstance.battle=true;multiplayerHooks.start(structuredClone(config),1,battleSnapshot(hudAuthority));tick(250);
assert.equal(get('hud-supply-timer').textContent,'39s');
assert.equal(get('hud-shuffle-timer').textContent,'4s · 联盟解散');
assert.ok(get('hud-leaderboard').children[0].textContent.includes('（你）'));
press('KeyQ');assert.equal(get('battle-hud').classList.contains('hidden'),true);
hudAuthority.time=24.2;multiplayerHooks.snapshot(battleSnapshot(hudAuthority));tick(250);
assert.equal(get('hud-supply-timer').textContent,'36s');
press('KeyQ');assert.equal(get('battle-hud').classList.contains('hidden'),false);
multiplayerInstance.battle=false;multiplayerHooks.reset();
assert.equal(get('battle-hud').classList.contains('hidden'),true);
console.log('PASS 实时 HUD 的准备、暂停恢复、重开、排行一致性、提前解散与补给分离、毒区边界及联机快照');

// 真实页面键盘入口同时移动和瞄准，松键、Alt 与失焦不会切回旧操作模式。
startBattle();game.obstacles=[];game.pickups=[];
game.tanks.forEach((t,i)=>Object.assign(t,{x:i?280:100,y:i?280:100,angle:0,team:i%3,nextThink:Infinity,checkAt:Infinity,lockedUntil:i?Infinity:0}));
const independent=game.tanks[0];
press('KeyD');press('ArrowDown');tick(100);
assert.ok(independent.x>100);assert.equal(independent.y,100);assert.ok(independent.angle>0);
listeners.keyup({code:'KeyD'});listeners.keyup({code:'ArrowDown'});
const stoppedX=independent.x,stoppedAngle=independent.angle;
press('ArrowLeft');tick(100);assert.equal(independent.x,stoppedX);assert.ok(independent.angle>stoppedAngle);
listeners.keyup({code:'ArrowLeft'});press('AltLeft');press('KeyW');tick(100);assert.ok(independent.y<100);
listeners.blur();press('Escape');const afterBlur=[independent.x,independent.y,independent.angle];tick(100);
assert.deepEqual([independent.x,independent.y,independent.angle],afterBlur);
// 三段具有不同进度：就绪一发、半满一发、刚消耗一发。
game.step=()=>{};independent.reloads=[0,1.5,3];arcs.length=0;tick(250);
const segments=reloadRings();assert.equal(segments.length,3);
assert.deepEqual(segments.map(s=>s.color),['#a4f4b8','#ffd166','#ffd166']);
assert.equal(get('reload-label').textContent,'1 / 3 · 1.5s');
assert.deepEqual([0,1,2].map(i=>get(`reload-bar-${i}`).style.width),['100%','50%','0%']);
independent.reloads=[0,0,0];tick(250);assert.equal(get('reload-label').textContent,'3 / 3 · 已就绪');
console.log('PASS WASD与方向键同时输入、Alt不影响移动、失焦清理及三弹位面板数字');
