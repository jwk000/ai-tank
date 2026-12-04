const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const loadTs=require('./helpers/load-ts.cjs');
const config=require('../src/config.ts').default;let media;
class Param{constructor(){this.value=0;}setValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}cancelScheduledValues(){}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.playbackRate=new Param();this.pan=new Param();this.stops=0;}connect(){}disconnect(){this.disconnected=true;}start(){}stop(){this.stops++;}}
class Context{
 constructor(){this.currentTime=0;this.sampleRate=100;this.state='suspended';this.destination={};this.oscillators=[];this.buffers=[];}
 createGain(){return new Node();}createDynamicsCompressor(){return new Node();}createStereoPanner(){return new Node();}createBiquadFilter(){return new Node();}createBufferSource(){const n=new Node();this.buffers.push(n);return n;}decodeAudioData(data){assert.ok(data.byteLength>0);return Promise.resolve({decoded:true});}
 createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)};}
 createOscillator(){const node=new Node();this.oscillators.push(node);return node;}
 resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}
}
class Music{constructor(src){this.src=src;this.paused=true;this.currentTime=0;media=this;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}addEventListener(){}}
const window={AudioContext:Context,Audio:Music,TANK_SOUNDS:require('../src/sound-assets.ts').default,atob:s=>Buffer.from(s,'base64').toString('binary')};const soundModule={default:window.TANK_SOUNDS};window.TankAudio=loadTs(require.resolve('../src/audio.ts'),{window,console,Math,Set,Map},{'./sound-assets':soundModule}).default;
(async()=>{
const audio=new window.TankAudio(config.audio);audio.setActive(true);audio.unlock();await audio.loading;
assert.equal(audio.sampleErrors.length,0);assert.equal(audio.loops.engine.source.buffer.decoded,true);assert.equal(audio.loops.flight.source.buffer.decoded,true);assert.equal(audio.ctx.oscillators.length,1,'only turret still uses an oscillator');
assert.equal(media.paused,false);assert.equal(media.loop,true);
const tank={id:0,alive:true,x:150,y:150,vx:10,vy:0,angle:0};
const game={time:0,c:config,tanks:[tank],alive:()=>[tank],bullets:[]};
audio.update(game,true);assert.ok(audio.loops.engine.gain.gain.value>0);
game.time+=1/60;tank.vx=0;tank.angle+=.03;game.bullets=[{x:150,y:150,travel:10}];audio.update(game,true);
assert.equal(audio.loops.engine.gain.gain.value,0);assert.ok(audio.loops.turret.gain.gain.value>0);assert.ok(audio.loops.flight.gain.gain.value>0);
game.time+=1/60;game.bullets=[];audio.update(game,true);
assert.equal(audio.loops.turret.gain.gain.value,0);assert.equal(audio.loops.flight.gain.gain.value,0);
// 显式观战目标改变持续音效空间监听位置。
tank.vx=10;audio.update(game,true,{x:10000,y:10000});
assert.equal(audio.loops.engine.gain.gain.value,0);
audio.update(game,true,tank);assert.ok(audio.loops.engine.gain.gain.value>0);tank.vx=0;
for(let i=0;i<100;i++)audio.play('shot',tank,tank);
assert.equal(audio.voices.size,config.audio.maxVoices,'shot resources stay bounded');
audio.play('impact',{x:10000,y:10000},tank);assert.equal(audio.voices.size,config.audio.maxVoices);
audio.setActive(false);assert.equal(media.paused,true);assert.equal(audio.ctx.state,'suspended');assert.equal(audio.voices.size,0);
for(const loop of Object.values(audio.loops))assert.equal(loop.gain.gain.value,0);
audio.play('shot',tank,tank);assert.equal(audio.voices.size,0,'muted events cannot queue');
media.currentTime=12;audio.setActive(true);assert.equal(media.currentTime,12,'resume continues music position');
const oscillatorCount=audio.ctx.oscillators.length;for(let i=0;i<300;i++)audio.update(game,true);
assert.equal(audio.ctx.oscillators.length,oscillatorCount,'frames do not leak loop voices');
audio.reset();assert.equal(media.currentTime,0);assert.equal(audio.angles.size,0);
const before=audio.ctx.buffers.length;audio.play('impact',tank,tank);assert.equal(audio.ctx.buffers.length,before+1,'impact plays decoded explosion sample');assert.equal(audio.ctx.buffers.at(-1).buffer,audio.buffers.explosion);
audio.reset();assert.equal(audio.voices.size,0);
const dashOscillators=audio.ctx.oscillators.length,dashBuffers=audio.ctx.buffers.length;
audio.play('dash',tank,tank);
assert.equal(audio.ctx.buffers.length,dashBuffers+1,'冲刺使用 AI 生成的采样');
assert.equal(audio.ctx.buffers.at(-1).buffer,audio.buffers.dashWush);
assert.equal(audio.ctx.oscillators.length,dashOscillators,'冲刺不得合成振荡器声音');
audio.reset();
const failed=new window.TankAudio(config.audio);const saved=window.TANK_SOUNDS;soundModule.default={};failed.setActive(true);failed.unlock();await failed.loading;assert.equal(failed.sampleErrors.length,4);failed.setActive(false);soundModule.default=saved;
console.log('PASS embedded sample decoding, sample impact, missing asset handling, moving / turning / flying loop lifecycles, bounded shot voices, distance, pause / resume, mute and restart');

})().catch(error=>{console.error(error);process.exitCode=1;});
