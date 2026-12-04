const assert = require('node:assert/strict');
const test = require('node:test');
const config = require('../src/config.ts').default;
const { Game, validateConfig } = require('../src/engine.ts');
const { cameraView } = require('../src/camera.ts');
function arena() {
  const c = structuredClone(config);
  c.match.tanks = 2;
  c.gas.interval = 1000;
  for (const d of Object.values(c.obstacles)) if (typeof d === 'object') d.count = 0;
  const g = new Game(c, 42);
  g.tanks.forEach((t, i) => Object.assign(t, { x: 100 + i * 80, y: 150, team: i, nextThink: Infinity, checkAt: Infinity }));
  return g;
}
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
test('准备期冻结战斗、拾取与全部坦克，固定步长恰好五秒结束', () => {
  const g = arena(), before = JSON.stringify(g.tanks), items = JSON.stringify(g.pickups);
  assert.equal(g.events.length, 0);
  for (let i=0; i<300; i++) {
    assert.equal(g.requestShot(g.tanks[0]), false);
    g.fire(g.tanks[1]);
    g.step(1/60, { right:true, aim:true, down:true, fire:true });
    assert.equal(JSON.stringify(g.tanks), before);
    assert.equal(JSON.stringify(g.pickups), items);
    assert.equal(g.time, 0);
    assert.equal(g.bullets.length, 0);
  }
  assert.equal(g.preparationRemaining, 0);
  assert.equal(g.tanks[0].shotAt, null);
  g.step(.1, { right:true });
  close(g.tanks[0].x,101);
  assert.equal(g.tanks[0].shotAt,null,'准备期输入不积存');
  assert.equal(g.requestShot(g.tanks[0]),true);
  g.step(.21);
  assert.equal(g.tanks[0].shots,1);
});
test('跨准备边界只推进剩余时间，丢弃该步准备期开火', () => {
  const g=arena();
  g.step(4.9);
  g.step(.2,{right:true,fire:true});
  close(g.time,.1); close(g.tanks[0].x,101);
  assert.equal(g.tanks[0].shotAt,null);
  assert.equal(g.preparationRemaining,0);
});
test('初始道具准备期不消耗寿命，战斗60秒才首次空投', () => {
  const g=arena();
  assert.ok(g.pickups.length);
  assert.ok(g.pickups.every(p=>p.spawnedAt===0&&p.landAt===0&&p.expiresAt>=10&&p.expiresAt<=50));
  g.step(5);
  assert.equal(g.time,0); assert.equal(g.events.length,0);
  g.time=49.99;g.step(.01);
  assert.ok(g.pickups.every(p=>!p.active));
  g.time=59.99;g.events=[];g.step(.01);
  assert.equal(g.events.filter(e=>e.type==='supply').length,1);
  assert.ok(g.pickups.every(p=>p.landAt===62.5&&p.expiresAt>=72.5&&p.expiresAt<=112.5));
});
test('镜头平滑滑入、双轴居中、四边四角钳制及横竖屏适配', () => {
  for (const [width,height] of [[1440,960],[900,700],[390,844]]) {
    const size=config.world.size, vw=size*config.presentation.viewWidthRatio, vh=height/(width/vw);
    for (const focus of [{x:150,y:150},{x:0,y:0},{x:300,y:0},{x:0,y:300},{x:300,y:300},
      {x:0,y:150},{x:300,y:150},{x:150,y:0},{x:150,y:300}]) {
      const a=cameraView(config,width,height,focus,5), b=cameraView(config,width,height,focus,3.5), end=cameraView(config,width,height,focus,0);
      close(a.x,(size-vw)/2);close(a.y,(size-vh)/2);
      close(b.x,(a.x+end.x)/2);close(b.y,(a.y+end.y)/2);
      close(end.x,Math.max(0,Math.min(size-vw,focus.x-vw/2)));
      close(end.y,vh>=size?(size-vh)/2:Math.max(0,Math.min(size-vh,focus.y-vh/2)));
      const near=cameraView(config,width,height,focus,2.00001);
      close(near.x,end.x);close(near.y,end.y);
      for (const remaining of [2, 1, 0]) {
        assert.deepEqual(cameraView(config,width,height,focus,remaining),end,
          '第 3 秒到位后保持至第 5 秒');
      }
      assert.ok(Object.values(end).every(Number.isFinite));
    }
    const center=cameraView(config,width,height,{x:150,y:150},0);
    close((150-center.x)*center.scale,width/2);close((150-center.y)*center.scale,height/2);
  }
  const moved=cameraView(config,1440,960,{x:155,y:160},0);
  close((155-moved.x)*moved.scale,720);close((160-moved.y)*moved.scale,480);
});

test('视野比例两端有效、拒绝越界和非有限值，缩放及边界随比例变化', () => {
  for (const ratio of [.1,.5,1]) {
    const c=structuredClone(config); c.presentation.viewWidthRatio=ratio;
    assert.equal(validateConfig(c),true);
    const center=cameraView(c,1200,800,{x:150,y:150},0);
    close(center.scale,1200/(300*ratio));
    close((150-center.x)*center.scale,600);
    close((150-center.y)*center.scale,400);
    const edge=cameraView(c,1200,800,{x:300,y:300},0);
    close(edge.x,300-300*ratio);
    close(edge.y,300-800/edge.scale);
  }
  for (const ratio of [.09,0,1.01,-1,NaN,Infinity]) {
    const c=structuredClone(config);c.presentation.viewWidthRatio=ratio;
    assert.throws(()=>validateConfig(c));
  }
});


test('镜头第三秒到位后仍冻结两秒，短准备期与零准备期正常到位', () => {
  const g=arena(), before=JSON.stringify(g.tanks);
  const view=()=>cameraView(g.c,1440,960,g.tanks[0],g.preparationRemaining);
  const initial=view();
  g.step(3,{right:true,fire:true});
  const arrived=view();
  assert.notDeepEqual(arrived,initial);
  assert.equal(g.preparationRemaining,2);
  assert.equal(g.time,0);
  for (let i=0;i<120;i++) {
    g.step(1/60,{right:true,fire:true});
    assert.deepEqual(view(),arrived);
    assert.equal(JSON.stringify(g.tanks),before);
    assert.equal(g.time,0);
  }
  assert.equal(g.preparationRemaining,0);
  const restarted=arena();
  assert.deepEqual(cameraView(restarted.c,1440,960,restarted.tanks[0],restarted.preparationRemaining),initial);
  for (const duration of [0,1,2]) {
    const c=structuredClone(config);c.match.preparationSeconds=duration;
    assert.deepEqual(cameraView(c,1440,960,g.tanks[0],0),arrived);
  }
});
