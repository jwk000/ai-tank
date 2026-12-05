// 运行：PLAYWRIGHT_MODULE=/绝对路径/playwright node scripts/check-android-ui.cjs [预览地址]
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:4182';
async function checkHud(page) {
  const panel=page.locator('#battle-hud'), button=page.locator('#hud-toggle');
  const openPanel=await panel.boundingBox(), openButton=await button.boundingBox();
  assert.equal(openButton.y,openPanel.y+2);assert.equal(openButton.x+openButton.width,openPanel.x+openPanel.width-2);
  assert.equal(await button.textContent(),'');
  const icon=await button.locator('svg').boundingBox();assert.equal(icon.width,12);assert.equal(icon.height,12);
  const numbers=page.locator('.battle-countdowns strong');
  for(let i=0;i<await numbers.count();i++) {
    const n=await numbers.nth(i).boundingBox();
    assert.ok(n.x+n.width<=openButton.x||n.y>=openButton.y+openButton.height,'三角形不遮倒计时数字');
  }
  assert.equal(await button.locator('svg').evaluate(e=>getComputedStyle(e).transform),'none');
  await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.locator('svg').evaluate(e=>getComputedStyle(e).transform),'matrix(-1, 0, 0, -1, 0, 0)');
  assert.equal(await button.getAttribute('aria-label'),'查看战场状态面板');
  assert.equal(await button.getAttribute('aria-expanded'),'false');
  assert.equal(await panel.getAttribute('aria-hidden'),'true');
  const width=await page.evaluate(()=>innerWidth), collapsed=await panel.boundingBox(), b=await button.boundingBox();
  assert.ok(collapsed.x>=width,'收起后面板移出右边界');
  assert.ok(b.x>=0&&b.x+b.width<=width&&b.width===24&&b.height===24,'查看按钮可点击');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.locator('#intel-toggle').click();
  assert.equal(await button.isVisible(),false);
  await page.keyboard.press('KeyQ');
  assert.equal(await button.getAttribute('aria-label'),'查看战场状态面板');
  await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.getAttribute('aria-label'),'隐藏战场状态面板');
  assert.equal(await panel.getAttribute('aria-hidden'),'false');
  assert.ok((await panel.boundingBox()).x<width);
  await button.click();await button.click();await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.getAttribute('aria-label'),'查看战场状态面板');
  await button.focus();
  await page.evaluate(()=>{window.hudSpaceEvents=0;window.addEventListener('keydown',e=>{if(e.code==='Space')window.hudSpaceEvents++;});});
  await page.keyboard.press('Space');
  await page.waitForTimeout(260);
  assert.equal(await button.getAttribute('aria-label'),'隐藏战场状态面板');
  assert.equal(await page.evaluate(()=>window.hudSpaceEvents),0,'按钮空格激活不透传为开火');
}
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    for (const [width,height] of [[640,360],[844,390],[1280,800]]) {
      await page.setViewportSize({width,height});
      await page.goto(base+'/?android=1');
      await page.locator('#start').tap();
      await page.locator('#touch-dash').waitFor({state:'visible'});
      await page.waitForFunction(() => document.querySelector('#match-time').textContent !== '00:00');
      await page.evaluate(() => {
        window.touchEvents=[];
        for(const type of ['keydown','keyup'])window.addEventListener(type,e=>window.touchEvents.push([type,e.code]));
      });
      assert.equal(await page.locator('#touch-fire,#touch-aim').count(),0,'移除旧开火与瞄准按钮');
      for (const selector of ['#touch-dash','#touch-menu']) {
        const box=await page.locator(selector).boundingBox();
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,selector+' 超出画面');
        assert.ok(box.width>=44&&box.height>=44);
      }
      const hud=await page.locator('#battle-hud').boundingBox();
      const actions=await page.locator('.touch-actions').boundingBox();
      assert.ok(hud.y+hud.height+4<=actions.y,'战场面板与触控区至少间隔 4px');
      const rows=page.locator('#hud-leaderboard .leader-row');
      assert.equal(await rows.count(),6);
      const lastRow=await rows.last().boundingBox();
      assert.ok(lastRow.y+lastRow.height<=hud.y+hud.height,'六名排行榜完整显示');
      const dash=await page.locator('#touch-dash').boundingBox();
      assert.equal(dash.width,56);assert.equal(dash.height,56);
      assert.equal(width-actions.x-actions.width,12);assert.equal(height-actions.y-actions.height,12);
      assert.equal(actions.width,56);assert.equal(actions.height,56);
      const left={id:1,x:width*.25,y:height*.65},right={id:2,x:width*.55,y:height*.75};
      const move={...left,x:left.x+45}, aim={...right,y:right.y-90};
      await touch('touchStart',[left,right]);
      assert.equal(await page.locator('#touch-pad').isVisible(),true);
      assert.equal(await page.locator('#touch-aim-pad').isVisible(),true);
      await touch('touchMove',[move,aim]);
      await page.waitForTimeout(150);
      await touch('touchEnd',[move]);
      assert.equal(await page.locator('#touch-aim-pad').isVisible(),false);
      assert.equal(await page.locator('#touch-pad').isVisible(),true);
      await touch('touchEnd',[]);
      await page.waitForFunction(() => document.querySelector('#reload-label').textContent.startsWith('2 / 3'), null, {timeout:2000});
      // 拖出后回到圆内松手，取消这一发；不把拖出过程当作开火。
      const shotCount=await page.evaluate(()=>window.touchEvents.filter(e=>e[0]==='keydown'&&e[1]==='Space').length);
      await touch('touchStart',[right]);await touch('touchMove',[aim]);
      await touch('touchMove',[right]);await touch('touchEnd',[]);
      assert.equal(await page.evaluate(()=>window.touchEvents.filter(e=>e[0]==='keydown'&&e[1]==='Space').length),shotCount);
      await page.waitForTimeout(450);
      await page.locator('#touch-dash').tap();
      await page.waitForFunction(()=>document.querySelector('#touch-dash-cd').textContent!=='');
      const events=await page.evaluate(()=>window.touchEvents);
      for(const code of ['KeyD','ArrowUp','Space','ShiftLeft']) {
        assert.ok(events.some(e=>e[0]==='keydown'&&e[1]===code), code+' 按下');
        assert.ok(events.some(e=>e[0]==='keyup'&&e[1]===code), code+' 释放');
      }
      await page.locator('#touch-menu').tap();
      await page.locator('#pause-panel').waitFor({state:'visible'});
      assert.equal(await page.locator('#touch-controls').isVisible(),false);
      await page.locator('#resume').tap();
      await page.locator('#touch-dash').waitFor({state:'visible'});
      await page.locator('#intel-toggle').tap();
      await page.locator('#intel-panel').waitFor({state:'visible'});
      assert.equal(await page.locator('#touch-controls').isVisible(),false);
      await page.keyboard.press('KeyQ');
      await checkHud(page);
      // 两侧浮动摇杆及边缘落点均不偏移，内圈不越界。
      for(const origin of [{id:1,x:width*.55,y:height*.75},{id:1,x:3,y:height-3}]) {
        const side=origin.x<width/2?'#touch-pad':'#touch-aim-pad';
        const stick=origin.x<width/2?'#touch-stick':'#touch-aim-stick';
        await touch('touchStart',[origin]);
        const pad=await page.locator(side).boundingBox();
        assert.ok(pad&&Math.abs(pad.x+pad.width/2-origin.x)<1&&Math.abs(pad.y+pad.height/2-origin.y)<1);
        await touch('touchMove',[{...origin,x:origin.x+180,y:origin.y-180}]);
        const outer=await page.locator(side).boundingBox(), inner=await page.locator(stick).boundingBox();
        assert.ok(Math.hypot(inner.x+inner.width/2-origin.x,inner.y+inner.height/2-origin.y)+inner.width/2<=outer.width/2+1);
        await touch('touchCancel',[]);assert.equal(await page.locator(side).isVisible(),false);
      }
      const h=await page.locator('#battle-hud').boundingBox();
      await touch('touchStart',[{id:1,x:h.x+12,y:h.y+12}]);
      assert.equal(await page.locator('#touch-aim-pad').isVisible(),false);await touch('touchEnd',[]);
      await page.screenshot({path:`/tmp/ai-tank-android-${width}x${height}.png`});
      console.log(`横屏 ${width}×${height}：开局、多指、开火、冲刺、暂停恢复、面板、布局通过`);
    }
    await page.goto(base+'/');
    assert.equal(await page.locator('#touch-controls').count(),1,'粗指针普通网址自动启用触控层');
    await page.close();
    const desktop=await browser.newPage({hasTouch:false});
    desktop.on('pageerror',e=>errors.push(e.message));
    await desktop.goto(base+'/');
    assert.equal(await desktop.locator('#touch-controls').count(),0);
    await desktop.locator('#start').click();
    await checkHud(desktop);
    await desktop.emulateMedia({reducedMotion:'reduce'});
    await desktop.locator('#hud-toggle').click();
    assert.equal(await desktop.locator('#battle-hud').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
    assert.deepEqual(errors,[]);
    console.log('普通网页无触控层；页面脚本错误为 0');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
