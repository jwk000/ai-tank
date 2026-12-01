// Exercise the real input handlers and simulation loop with a minimal DOM surface.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const loadTs = require('./helpers/load-ts.cjs');
const config = require('../src/config.ts').default;
const engine = require('../src/engine.ts');
const elements = new Map(), listeners = {};
let downloadedSource='',downloadedName='';
let game, frame, clock = 0;const paintedText=[];
const context = new Proxy({fillText(text){paintedText.push({text,color:this.fillStyle});},measureText:text=>({width:text.length*11})}, { get: (obj, key) => obj[key] ?? (() => {}), set: (obj,key,value) => {obj[key]=value;return true;} });
function element() {
  const classes=new Set(),attributes={};
  return {style:{setProperty(){}},attributes,clientWidth:1280,clientHeight:720,
    classList:{toggle(name,force){if(force)classes.add(name);else classes.delete(name);},add(name){classes.add(name);},remove(name){classes.delete(name);},contains(name){return classes.has(name);}},
    setAttribute(key,value){attributes[key]=value;},_text:'',get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x.textContent).join('');},set textContent(value){this._text=String(value);this.children=[];},children:[],append(...items){this.children.push(...items);},click(){downloadedName=this.download;},replaceChildren(...items){this._text='';this.children=items;},focus(){},addEventListener(){},getContext(){return context;},querySelectorAll(){return [];}};
}
const get = id => {if(!elements.has(id))elements.set(id,element());return elements.get(id);};
const audioCalls=[];
class FakeAudio{constructor(){this.active=false;}setActive(value){this.active=value;audioCalls.push(value);}unlock(){}reset(){}play(){}update(game,active){this.setActive(active);}}
const window={TANK_CONFIG:config,TankAudio:FakeAudio,TankEffects:require('../src/effects.ts').default,TankExpressions:require('../src/expressions.ts'),devicePixelRatio:1,addEventListener(type,fn){listeners[type]=fn;}};
const sandbox={window,Blob:class{constructor(parts){this.parts=parts;}},URL:{createObjectURL(blob){downloadedSource=blob.parts.join('');return 'blob:test';},revokeObjectURL(){}},setTimeout(fn){fn();},document:{getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:element,createTextNode:String,documentElement:element(),addEventListener(){}},
  TankEngine:{...engine,Game:class extends engine.Game{constructor(c){super(c,42);game=this;}}},
  HTMLInputElement:class {},ResizeObserver:class{observe(){}},structuredClone,console,
  performance:{now:()=>clock},requestAnimationFrame(fn){frame=fn;}};
const expressions={__esModule:true,...window.TankExpressions};
loadTs(require.resolve('../src/game.ts'),sandbox,{
  './config':{default:config}, './engine':sandbox.TankEngine, './audio':{default:FakeAudio},
  './effects':{default:window.TankEffects}, './expressions':expressions
});
const press=(code,repeat=false)=>listeners.keydown({code,repeat,target:{},preventDefault(){}});
const tick=ms=>{clock+=ms;frame(clock);};
get('start').onclick();tick(100);assert.equal(audioCalls.at(-1),true,'starting unlocks audio');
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
get('start').onclick();tick(100);assert.equal(get('combat-log').children.length,0,'new match clears combat messages');
console.log('PASS hit / kill / rampage announcements, frozen text, audio pause and mute, restart cleanup');
game.emit('hit',{id:1,target:0,lethal:false});tick(100);assert.ok(get('damage-flash').style.opacity>0,'player hit triggers red screen edges');
tick(500);assert.equal(Number(get('damage-flash').style.opacity),0,'red flash fades out');
game.emit('hit',{id:0,target:1,lethal:false});tick(100);assert.equal(Number(get('damage-flash').style.opacity),0,'AI damage does not flash the player screen');
game.emit('shield',{id:0});tick(100);assert.equal(Number(get('damage-flash').style.opacity),0,'shield block is not player damage');
console.log('PASS player-only damage flash, fadeout and shield suppression');

get('start').onclick();tick(100);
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
const faces=[];expressions.draw=(ctx,mood,c,x,y)=>{faces.push({mood,size:c.sizePixels,x,y});};
get('start').onclick();tick(100);assert.equal(faces.length,0,'开局不显示表情');
press('KeyQ');game.time=5.25;tick(100);assert.equal(faces.length,game.alive().length);
assert.equal(faces[0].size,14);assert.equal(faces[0].x,game.tanks[0].x*1280/config.world.size,'表情水平居中于坦克');
const firstFace={...faces[0]};faces.length=0;tick(10000);
assert.equal(game.time,5.25);assert.deepEqual(faces[0],firstFace,'暂停时保持表情与位置');
faces.length=0;game.time=6;tick(100);assert.equal(faces.length,0,'1秒后隐藏');
game.time=10;tick(100);assert.equal(faces.length,game.alive().length,'下个5秒周期重新显示');
faces.length=0;get('start').onclick();tick(100);assert.equal(faces.length,0,'重开重新等待5秒');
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
