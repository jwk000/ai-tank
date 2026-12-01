/* 血量表情只参与绘制，不改变战斗状态。 */
(function(root){
  'use strict';
  function visible(time,c){
    return time>=c.intervalSeconds&&time%c.intervalSeconds<c.visibleSeconds;
  }
  function state(t,c){
    if(!t.alive||t.hp<=0)return null;
    if(t.hp<=c.lowMaxHp)return 'low';
    return t.hp>=c.highMinHp?'high':'medium';
  }
  function draw(ctx,mood,c,x,y,color){
    if(!mood)return;
    const r=c.sizePixels/2;ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.lineWidth=c.outlinePixels/r;ctx.lineCap='round';ctx.strokeStyle=c.ink;
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=c.ink;
    for(const side of [-1,1]){ctx.beginPath();ctx.arc(side*.34,-.22,mood==='low'?.13:.09,0,Math.PI*2);ctx.fill();}
    ctx.beginPath();
    if(mood==='high'){
      ctx.moveTo(-.43,.17);ctx.quadraticCurveTo(0,.7,.43,.17);
      ctx.moveTo(-.52,-.5);ctx.lineTo(-.2,-.39);ctx.moveTo(.52,-.5);ctx.lineTo(.2,-.39);
    }else if(mood==='medium'){
      ctx.moveTo(-.33,.32);ctx.lineTo(.33,.32);
      ctx.moveTo(-.5,-.43);ctx.lineTo(-.19,-.43);ctx.moveTo(.19,-.43);ctx.lineTo(.5,-.43);
    }else{
      ctx.ellipse(0,.35,.16,.23,0,0,Math.PI*2);
      ctx.moveTo(-.52,-.45);ctx.lineTo(-.21,-.58);ctx.moveTo(.52,-.45);ctx.lineTo(.21,-.58);
    }
    ctx.stroke();
    if(mood==='low'){
      ctx.fillStyle=c.sweat;ctx.beginPath();ctx.moveTo(.77,-.78);ctx.quadraticCurveTo(1.16,-.2,.8,-.16);ctx.quadraticCurveTo(.5,-.2,.77,-.78);ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  const api={state,visible,draw};if(typeof module!=='undefined')module.exports=api;else root.TankExpressions=api;
})(typeof window!=='undefined'?window:globalThis);
