const assert = require('node:assert/strict');
const { test } = require('node:test');
const loadTs = require('./helpers/load-ts.cjs');
const { directionKeys } = require('../src/touch-controls.ts');

test('触控方向区支持八方向与中心死区', () => {
  const expected = [['ArrowRight'], ['ArrowRight','ArrowDown'], ['ArrowDown'], ['ArrowDown','ArrowLeft'], ['ArrowLeft'], ['ArrowLeft','ArrowUp'], ['ArrowUp'], ['ArrowUp','ArrowRight']];
  for (let i = 0; i < 8; i++) assert.deepEqual(directionKeys(Math.cos(i*Math.PI/4)*50, Math.sin(i*Math.PI/4)*50, 60), expected[i]);
  assert.deepEqual(directionKeys(0, 0, 60), []);
  assert.deepEqual(directionKeys(8, 8, 60), []);
});

function fixture(search = '?android=1', coarse = false) {
  function element(code) {
    const classes = new Set(), captures = new Set();
    return { dataset: {code}, handlers:{}, style:{}, clientWidth:120, setAttribute(){},
      classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,on){if(on)classes.add(k);else classes.delete(k);}},
      addEventListener(type,fn){this.handlers[type]=fn;},
      getBoundingClientRect(){return {left:0,top:0,width:120,height:120};},
      setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id),
      emit(type,id,x=110,y=60){this.handlers[type]({button:0,pointerId:id,clientX:x,clientY:y,preventDefault(){}});},
    };
  }
  const root=element(),pad=element(),visual=element(),thumb=element(),hud=element(),overlay=element(), aim=element(),aimThumb=element(),dash=element('ShiftLeft'),menu=element('Escape');
  thumb.clientWidth=aimThumb.clientWidth=36;hud.getBoundingClientRect=()=>({left:500,right:620,top:50,bottom:220});
  root.querySelectorAll=()=>[dash,menu];
  const events=[],winHandlers={},docHandlers={};let observer,appended=false;
  const doc={hidden:false,documentElement:element(),createElement:()=>root,body:{append(){appended=true;}},
    getElementById:id=>({'overlay':overlay,'touch-pad':visual,'touch-stick':thumb,'touch-aim-pad':aim,'touch-aim-stick':aimThumb,'arena':pad,'battle-hud':hud})[id],addEventListener(type,fn){docHandlers[type]=fn;}};
  const module=loadTs(require.resolve('../src/touch-controls.ts'),{
    document:doc,location:{search},URLSearchParams,
    window:{innerWidth:800,matchMedia:()=>({matches:coarse}),dispatchEvent:event=>events.push(event),addEventListener(type,fn){winHandlers[type]=fn;}},
    KeyboardEvent:class{constructor(type,props){Object.assign(this,{type},props);}},
    MutationObserver:class{constructor(fn){observer=fn;}observe(){}},
  });
  module.installTouchControls();
  const show=()=>{overlay.classList.add('hidden');observer();};
  const held=()=>{const s=new Set();for(const e of events)e.type==='keydown'?s.add(e.code):s.delete(e.code);return [...s].sort();};
  return {root,pad,visual,thumb,hud,overlay,aim,aimThumb,dash,menu,events,winHandlers,docHandlers,doc,show,held,get appended(){return appended;},changed:()=>observer()};
}

test('鼠标网页不安装触控层，粗指针手机网页自动安装',()=>{
  assert.equal(fixture('').appended,false);assert.equal(fixture('',true).appended,true);
});
test('左右摇杆独立控制，跨中线不换侧，同侧第二触点不抢占，松手互不干扰',()=>{
  const f=fixture();f.show();
  f.pad.emit('pointerdown',1,100,250);f.pad.emit('pointermove',1,150,250);
  f.pad.emit('pointerdown',2,650,250);f.pad.emit('pointermove',2,650,200);
  assert.deepEqual(f.held(),['ArrowUp','KeyD']);
  f.pad.emit('pointerdown',3,50,250);f.pad.emit('pointermove',3,10,250);
  assert.deepEqual(f.held(),['ArrowUp','KeyD']);
  f.pad.emit('pointermove',1,700,250);assert.deepEqual(f.held(),['ArrowUp','KeyD']);
  f.pad.emit('pointerup',1,700,250);assert.deepEqual(f.held(),['ArrowUp']);
  assert.equal(f.events.filter(e=>e.code==='Space').length,0,'左摇杆不发射');
  f.pad.emit('pointerup',2,650,200);assert.deepEqual(f.held(),[]);
  assert.equal(f.events.filter(e=>e.code==='Space').length,0,'右摇杆圆内不发射');
});
test('右摇杆圆外松手恰好一发，圆周与拖回不发，使用最终位移并清除方向',()=>{
  for(const distance of [0,30,60,61,200]) {
    const f=fixture();f.show();f.pad.emit('pointerdown',1,650,250);
    f.pad.emit('pointermove',1,750,250);
    assert.equal(f.events.filter(e=>e.code==='Space').length,0,'拖动时只瞄准');
    f.pad.emit('pointerup',1,650+distance,250);f.pad.emit('pointerup',1,850,250);
    assert.equal(f.events.filter(e=>e.type==='keydown'&&e.code==='Space').length,distance>60?1:0);
    assert.deepEqual(f.held(),[]);
  }
});
test('按钮只保留冲刺，单次按下和多指释放不会重复触发',()=>{
  const f=fixture();f.show();
  assert.ok(!f.root.innerHTML.includes('id="touch-fire"'));assert.ok(!f.root.innerHTML.includes('id="touch-aim"'));
  f.dash.emit('pointerdown',1);f.dash.emit('pointerdown',2);f.dash.emit('pointerup',1);
  assert.deepEqual(f.held(),['ShiftLeft']);
  assert.equal(f.events.filter(e=>e.type==='keydown'&&e.code==='ShiftLeft').length,1);
  f.dash.emit('pointerup',2);assert.deepEqual(f.held(),[]);
});
test('取消、捕获丢失、失焦、隐藏与菜单转换释放全部输入且不误射',()=>{
  for(const reason of ['pointercancel','lostpointercapture','blur','hidden','panel']){
    const f=fixture();f.show();f.pad.emit('pointerdown',1,100,250);f.pad.emit('pointermove',1,160,250);
    f.pad.emit('pointerdown',2,650,250);f.pad.emit('pointermove',2,750,250);
    if(reason==='blur')f.winHandlers.blur();
    else if(reason==='hidden'){f.doc.hidden=true;f.docHandlers.visibilitychange();}
    else if(reason==='panel'){f.overlay.classList.toggle('hidden',false);f.changed();assert.equal(f.root.classList.contains('hidden'),true);}
    else f.pad.emit(reason,2);
    assert.deepEqual(f.held(),[],reason);
    f.show();f.pad.emit('pointerup',2,750,250);f.pad.emit('pointermove',1);
    assert.deepEqual(f.held(),[]);assert.equal(f.events.filter(e=>e.code==='Space').length,0,reason);
    assert.equal(f.visual.classList.contains('hidden'),true);assert.equal(f.aim.classList.contains('hidden'),true);
  }
});
test('浮动落点中立、死区、范围限制、UI过滤及边缘落点不偏移',()=>{
  const f=fixture();f.show();
  f.pad.emit('pointerdown',1,560,100);assert.equal(f.aim.classList.contains('hidden'),true);
  f.pad.emit('pointerdown',1,200,250);assert.equal(f.visual.classList.contains('hidden'),false);
  assert.equal(f.visual.style.left,'200px');assert.equal(f.visual.style.top,'250px');assert.deepEqual(f.held(),[]);
  f.pad.emit('pointermove',1,205,255);assert.deepEqual(f.held(),[]);
  f.pad.emit('pointermove',1,1000,850);
  const offset=f.thumb.style.transform.match(/[-\d.]+/g).map(Number);
  assert.ok(Math.hypot(...offset)<=42.001);assert.ok(f.held().length>0);
  f.pad.emit('pointerup',1);assert.equal(f.visual.classList.contains('hidden'),true);assert.deepEqual(f.held(),[]);
  f.pad.emit('pointerdown',3,1,359);assert.equal(f.visual.style.left,'1px');assert.equal(f.visual.style.top,'359px');assert.deepEqual(f.held(),[]);
  f.winHandlers.blur();assert.equal(f.visual.classList.contains('hidden'),true);
  f.hud.classList.add('is-collapsed');f.pad.emit('pointerdown',4,560,100);assert.equal(f.aim.classList.contains('hidden'),true,'滑动过程中仍过滤可见HUD');
  f.hud.getBoundingClientRect=()=>({left:700,right:820,top:50,bottom:220});f.pad.emit('pointerdown',5,560,100);assert.equal(f.aim.classList.contains('hidden'),false);
});
