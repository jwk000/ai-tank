const assert = require('node:assert/strict');
const config = require('../src/config.ts').default;
const {Game} = require('../src/engine.ts');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function arena(points,side=70,seed=42) {
  const c=structuredClone(config);c.match.preparationSeconds=0;c.match.tanks=points.length+1;c.powerups.initialCount=c.powerups.spawnBatch=0;
  c.pickups.mysteryCount=c.pickups.bombCount=c.pickups.candyCount=c.pickups.bananaCount=0;
  for(const o of Object.values(c.obstacles))if(typeof o==='object')o.count=0;
  // Hold the selected circle for the observation window, without speeding up weapons.
  c.gas.interval=1000;
  const g=new Game(c,seed);g.gasInset=(c.world.size-side)/2;
  g.time=g.gasInset/c.gas.step*c.gas.interval+1;g.nextShuffle=g.time+c.match.shuffleSeconds;
  Object.assign(g.tanks[0],{alive:false,hp:0,deathTime:0});
  points.forEach(([x,y,team],i)=>Object.assign(g.tanks[i+1],{x:150+x,y:150+y,team,angle:0,aim:0,nextThink:0,nextPath:0,checkAt:g.time+c.ai.stuckSeconds,lastX:150+x,lastY:150+y}));
  return g;
}
function observe(g,seconds) {
  const start=g.time,anchors=new Map(g.alive().map(t=>[t.id,{x:t.x,y:t.y,shots:t.shots,at:g.time}]));
  const travelled=new Map(g.alive().map(t=>[t.id,0]));let maxIdle=0,minGap=Infinity;
  for(let i=0;i<seconds/g.c.simulation.step&&!g.over;i++) {
    const before=g.tanks.map(t=>({x:t.x,y:t.y}));g.step(g.c.simulation.step);
    const alive=g.alive();
    for(const t of alive) {
      travelled.set(t.id,travelled.get(t.id)+distance(t,before[t.id]));
      const a=anchors.get(t.id);
      if(distance(t,a)>=g.c.tank.size/2||t.shots>a.shots)anchors.set(t.id,{x:t.x,y:t.y,shots:t.shots,at:g.time});
      else maxIdle=Math.max(maxIdle,g.time-a.at);
      assert.ok(g.free(t.x,t.y,g.c.tank.size/2),`tank ${t.id} entered a solid obstacle`);
      for(const other of alive)if(other.id>t.id) {
        const gap=distance(t,other);minGap=Math.min(minGap,gap);
        assert.ok(gap>=g.c.tank.size-1e-7,`tanks overlap: ${gap}`);
      }
    }
  }
  return {seconds:+(g.time-start).toFixed(2),shots:g.tanks.reduce((s,t)=>s+t.shots,0),hits:g.tanks.reduce((s,t)=>s+t.hits,0),alive:g.alive().length,maxIdle:+maxIdle.toFixed(2),minGap:+minGap.toFixed(3),moved:[...travelled.values()].filter(d=>d>=g.c.tank.size).length};
}
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS '+name);}
test('original 1.57 metre arrival deadlock keeps fighting',()=>{
  const g=arena([[-20,0,1],[20,0,0]]);const result=observe(g,5);
  assert.ok(result.shots>0,JSON.stringify(result));
  assert.ok(result.hits>0,JSON.stringify(result));
});
test('final waypoint is reached instead of being discarded 1.57 metres early',()=>{
  const g=arena([[0,0,0],[20,0,1]]),t=g.tanks[1];
  g.alive().forEach(q=>{q.nextThink=Infinity;q.checkAt=Infinity;});
  const goal={x:t.x+1.57,y:t.y};t.path=[goal];
  observe(g,1);
  assert.ok(distance(t,goal)<config.ai.arrivalTolerance);
});
test('touching allies separate while reloading without pushing or teleporting',()=>{
  const g=arena([[-20,0,0],[-15,0,0],[20,20,1]]),before=g.tanks.map(t=>({x:t.x,y:t.y}));
  g.alive().forEach(t=>t.reload=100);
  observe(g,5);
  for(const id of [1,2])assert.ok(distance(g.tanks[id],before[id])>config.tank.size);
  assert.ok(distance(g.tanks[1],g.tanks[2])>config.tank.size+config.ai.arrivalTolerance);
});
test('a close enemy can be attacked while urgently escaping poison',()=>{
  const g=arena([[-36,0,0],[-30,0,1]]);g.tanks[2].lockedUntil=Infinity;
  g.chooseAI(g.tanks[1]);assert.equal(g.tanks[1].urgent,true);
  observe(g,0.5);assert.ok(g.tanks[1].shots>0);
});
test('low-health survivors destroy cover blocking their line of fire',()=>{
  const g=arena([[21,-21,0],[-21,21,1]],60);
  g.tanks[1].hp=2;g.tanks[2].hp=1;
  const rock={id:999,type:'rock',x:150,y:150,w:3,h:2.5,hp:1,solid:false};
  g.obstacles.push(rock);const result=observe(g,12);
  assert.equal(rock.hp,0,'AI must clear the blocking rock');
  assert.ok(result.shots>=2,JSON.stringify(result));
});
const layouts=[
  {name:'70m screenshot-style crowd',side:70,points:[[-9,-18,0],[15,-23,0],[16,-18,1],[16,-3,0],[21,-3,2],[-17,21,3],[-22,26,3],[16,20,1]]},
  {name:'30m six-tank endgame',side:30,points:[[-10,-6,0],[0,-6,1],[10,-6,2],[-10,6,3],[0,6,0],[10,6,1]]},
  {name:'10m touching four-tank endgame',side:10,points:[[-2.5,-2.5,0],[2.5,-2.5,1],[-2.5,2.5,2],[2.5,2.5,3]]}
];
for(const layout of layouts)test(layout.name+' stays active without waiting for gas',()=>{
  for(const seed of [11,42,77]) {
    const g=arena(layout.points,layout.side,seed),beforeInset=g.gasInset,result=observe(g,20);
    assert.equal(g.gasInset,beforeInset,'circle must stay fixed for this regression');
    assert.ok(result.shots>0&&result.hits>0,JSON.stringify(result));
    assert.ok(result.maxIdle<config.weapon.reload*2,JSON.stringify(result));
    if(layout.side>=30)assert.ok(result.moved>=layout.points.length/2,JSON.stringify(result));
    console.log(JSON.stringify({scenario:layout.name,seed,...result}));
  }
});
test('twelve complete battles keep acting during real late-game circle transitions',()=>{
  const summaries=[];
  for(let seed=1;seed<=12;seed++) {
    const g=new Game(config,seed),anchors=new Map();let idle=0,maxIdle=0,lateShots=0;
    while(!g.over&&g.time<306) {
      g.step(config.simulation.step);
      if(g.time<180)continue;
      let active=false;
      for(const t of g.alive())if(t.id!==0) {
        const a=anchors.get(t.id);
        if(!a||distance(t,a)>=config.tank.size/2||t.shots>a.shots) {
          if(a)lateShots+=t.shots-a.shots;
          active=true;anchors.set(t.id,{x:t.x,y:t.y,shots:t.shots});
        }
      }
      // 所有敌人藏在草丛中时，等待或寻路不能误判为可见敌人前停止交战。
      const visibleOpponents=g.alive().some(t=>!g.isConcealed(t));
      idle=active||!visibleOpponents?0:idle+config.simulation.step;maxIdle=Math.max(idle,maxIdle);
      const alive=g.alive();for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++)assert.ok(distance(alive[i],alive[j])>=config.tank.size-1e-7);
    }
    assert.equal(g.over,true,`seed ${seed} did not finish`);
    assert.ok(maxIdle<config.weapon.reload+config.tank.shotStopBefore+config.tank.shotStopAfter+config.ai.repathInterval,`seed ${seed}: stalled ${maxIdle}s`);
    if(g.time>190)assert.ok(lateShots>0,`seed ${seed}: no late-game attacks`);
    summaries.push({seed,seconds:Math.round(g.time),lateShots,maxIdle:+maxIdle.toFixed(2)});
  }
  console.log(JSON.stringify({completeBattles:summaries}));
});
console.log(`${passed} endgame regressions passed`);
