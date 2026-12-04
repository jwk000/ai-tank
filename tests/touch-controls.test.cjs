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

function fixture(search = '?android=1') {
  function element(code) {
    const classes = new Set(), captures = new Set();
    return { dataset: {code}, handlers:{}, setAttribute(){},
      classList:{contains:k=>classes.has(k),add:k=>classes.add(k),toggle(k,on){if(on)classes.add(k);else classes.delete(k);}},
      addEventListener(type,fn){this.handlers[type]=fn;},
      getBoundingClientRect(){return {left:0,top:0,width:120,height:120};},
      setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id),
      emit(type,id,x=110,y=60){this.handlers[type]({pointerId:id,clientX:x,clientY:y,preventDefault(){}});},
    };
  }
  const root=element(),pad=element(),overlay=element(), aim=element('AltLeft'), fire=element('Space'),dash=element('ShiftLeft'),menu=element('Escape');
  root.querySelectorAll=()=>[aim,fire,dash,menu];
  const events=[],winHandlers={},docHandlers={};let observer,appended=false;
  const doc={hidden:false,documentElement:element(),createElement:()=>root,body:{append(){appended=true;}},
    getElementById:id=>id==='overlay'?overlay:pad,addEventListener(type,fn){docHandlers[type]=fn;}};
  const module=loadTs(require.resolve('../src/touch-controls.ts'),{
    document:doc,location:{search},URLSearchParams,
    window:{dispatchEvent:event=>events.push(event),addEventListener(type,fn){winHandlers[type]=fn;}},
    KeyboardEvent:class{constructor(type,props){Object.assign(this,{type},props);}},
    MutationObserver:class{constructor(fn){observer=fn;}observe(){}},
  });
  module.installTouchControls();
  const show=()=>{overlay.classList.add('hidden');observer();};
  const held=()=>{const s=new Set();for(const e of events)e.type==='keydown'?s.add(e.code):s.delete(e.code);return [...s].sort();};
  return {root,pad,overlay,aim,fire,dash,menu,events,winHandlers,docHandlers,doc,show,held,get appended(){return appended;},changed:()=>observer()};
}

test('普通网页不安装触控层',()=>assert.equal(fixture('').appended,false));
test('多指方向、瞄准、开火和冲刺复用按键且长按不连发',()=>{
  const f=fixture();f.show();f.pad.emit('pointerdown',1);f.aim.emit('pointerdown',2);f.fire.emit('pointerdown',3);f.dash.emit('pointerdown',4);
  assert.deepEqual(f.held(),['AltLeft','ArrowRight','ShiftLeft','Space']);
  f.fire.emit('pointermove',3);f.dash.emit('pointermove',4);
  assert.equal(f.events.filter(e=>e.type==='keydown'&&e.code==='Space').length,1);
  assert.equal(f.events.filter(e=>e.type==='keydown'&&e.code==='ShiftLeft').length,1);
  f.pad.emit('pointermove',1,60,60);assert.ok(!f.held().includes('ArrowRight'));
  f.fire.emit('pointerup',3);f.fire.emit('pointerdown',5);
  assert.equal(f.events.filter(e=>e.type==='keydown'&&e.code==='Space').length,2);
  f.pad.emit('pointermove',1,10,10);assert.ok(f.held().includes('ArrowUp')&&f.held().includes('ArrowLeft'));
});
test('同一按钮多指按住时不会因一个指头松开而误释放',()=>{
  const f=fixture();f.show();f.fire.emit('pointerdown',1);f.fire.emit('pointerdown',2);f.fire.emit('pointerup',1);
  assert.deepEqual(f.held(),['Space']);f.fire.emit('pointerup',2);assert.deepEqual(f.held(),[]);
});
test('取消、捕获丢失、失焦、隐藏与菜单转换释放全部输入',()=>{
  for(const reason of ['pointercancel','lostpointercapture','blur','hidden','panel']){
    const f=fixture();f.show();f.pad.emit('pointerdown',1);f.aim.emit('pointerdown',2);
    if(reason==='blur')f.winHandlers.blur();
    else if(reason==='hidden'){f.doc.hidden=true;f.docHandlers.visibilitychange();}
    else if(reason==='panel'){f.overlay.classList.toggle('hidden',false);f.changed();assert.equal(f.root.classList.contains('hidden'),true);}
    else f.pad.emit(reason,1);
    assert.deepEqual(f.held(),[],reason);
    f.show();f.pad.emit('pointermove',1);assert.deepEqual(f.held(),[],reason+' 不恢复旧指针');
  }
});
