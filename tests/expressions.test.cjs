const assert=require('node:assert/strict');
const config=require('../src/config.ts').default;
const expressions=require('../src/expressions.ts');
const {validateConfig}=require('../src/engine.ts');
const c=config.presentation.expressions,t={alive:true,hp:5};
for(const [hp,expected] of [[1,'low'],[2,'medium'],[3,'medium'],[4,'medium'],[5,'high'],[6,'high']]){
  t.hp=hp;assert.equal(expressions.state(t,c),expected);
}
// 同一个坦克受伤、回血后立即采用最新血量，不缓存旧表情。
for(const [hp,expected] of [[5,'high'],[4,'medium'],[1,'low'],[2,'medium'],[5,'high']]){
  t.hp=hp;assert.equal(expressions.state(t,c),expected);
}
t.hp=0;assert.equal(expressions.state(t,c),null);
t.hp=5;t.alive=false;assert.equal(expressions.state(t,c),null);
let touched=false;expressions.draw(new Proxy({},{get(){touched=true;}}),null,c,0,0,'#fff');assert.equal(touched,false);
assert.equal(expressions.state({alive:true,hp:3},{...c,lowMaxHp:3,highMinHp:8}),'low');
assert.equal(expressions.state({alive:true,hp:5},{...c,lowMaxHp:3,highMinHp:8}),'medium');
const invalid=structuredClone(config);invalid.presentation.expressions.highMinHp=1;assert.throws(()=>validateConfig(invalid),/表情/);
for(const [time,expected] of [[0,false],[4.999,false],[5,true],[5.999,true],[6,false],[9.999,false],[10,true],[11,false]]){
  assert.equal(expressions.visible(time,c),expected,`显示时刻 ${time}`);
}
assert.equal(expressions.visible(3,{...c,intervalSeconds:3,visibleSeconds:.5}),true);
assert.equal(expressions.visible(3.5,{...c,intervalSeconds:3,visibleSeconds:.5}),false);
for(const patch of [{intervalSeconds:0},{visibleSeconds:0},{visibleSeconds:5},{visibleSeconds:6}]){
  const bad=structuredClone(config);Object.assign(bad.presentation.expressions,patch);assert.throws(()=>validateConfig(bad),/表情/);
}
console.log('PASS 全部血量分档、伤害和治疗切换、死亡隐藏、可配置阈值与非法配置');
