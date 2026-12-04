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
    const point = async (selector, id, dx=0, dy=0) => {
      const b = await page.locator(selector).boundingBox();
      assert.ok(b, selector);
      return { id, x:b.x+b.width/2+dx, y:b.y+b.height/2+dy };
    };
    for (const [width,height] of [[640,360],[844,390],[1280,800]]) {
      await page.setViewportSize({width,height});
      await page.goto(base+'/?android=1');
      await page.locator('#start').tap();
      await page.locator('#touch-fire').waitFor({state:'visible'});
      await page.waitForFunction(() => document.querySelector('#match-time').textContent !== '00:00');
      await page.evaluate(() => {
        window.touchEvents=[];
        for(const type of ['keydown','keyup'])window.addEventListener(type,e=>window.touchEvents.push([type,e.code]));
      });
      for (const selector of ['#touch-fire','#touch-aim','#touch-dash','#touch-menu']) {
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
      const circles=[];
      for(const selector of ['#touch-dash','#touch-aim','#touch-fire']) {
        const box=await page.locator(selector).boundingBox();
        assert.equal(box.width,56);assert.equal(box.height,56);
        circles.push({x:box.x+28,y:box.y+28});
      }
      assert.equal(circles[1].x,(circles[0].x+circles[2].x)/2,'准星在对称中轴');
      assert.equal(circles[0].y,circles[2].y,'下方两按钮同高');
      assert.equal(circles[0].y-circles[1].y,44);
      for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)assert.ok(Math.hypot(circles[a].x-circles[b].x,circles[a].y-circles[b].y)>=56,'圆形按钮不重叠');
      assert.equal(width-actions.x-actions.width,12);assert.equal(height-actions.y-actions.height,12);
      assert.equal(actions.width,144);assert.equal(actions.height,100);
      const origin={id:1,x:width*0.25,y:height*0.6};
      const move={...origin,x:origin.x+45}, aim=await point('#touch-aim',2), fire=await point('#touch-fire',3);
      assert.equal(await page.locator('#touch-pad').isVisible(),false);
      await touch('touchStart',[origin]);
      assert.equal(await page.locator('#touch-pad').isVisible(),true);
      await touch('touchMove',[move]);await page.waitForTimeout(150);
      await touch('touchStart',[move,aim]);await touch('touchStart',[move,aim,fire]);
      await page.waitForTimeout(150);await touch('touchEnd',[]);
      assert.equal(await page.locator('#touch-pad').isVisible(),false);
      await page.waitForTimeout(100);
      await page.waitForFunction(() => document.querySelector('#reload-label').textContent !== '已就绪', null, { timeout: 2000 });
      await page.locator('#touch-dash').tap();
      const events=await page.evaluate(()=>window.touchEvents);
      for(const code of ['ArrowRight','AltLeft','Space','ShiftLeft']) {
        assert.ok(events.some(e=>e[0]==='keydown'&&e[1]===code), code+' 按下');
        assert.ok(events.some(e=>e[0]==='keyup'&&e[1]===code), code+' 释放');
      }
      await page.locator('#touch-menu').tap();
      await page.locator('#pause-panel').waitFor({state:'visible'});
      assert.equal(await page.locator('#touch-controls').isVisible(),false);
      await page.locator('#resume').tap();
      await page.locator('#touch-fire').waitFor({state:'visible'});
      await page.locator('#intel-toggle').tap();
      await page.locator('#intel-panel').waitFor({state:'visible'});
      assert.equal(await page.locator('#touch-controls').isVisible(),false);
      await page.keyboard.press('KeyQ');
      await checkHud(page);
      // 右半屏空白处和屏幕边缘均可激活摇杆；HUD 属于 UI，不能激活。
      for(const origin of [{id:1,x:width*0.58,y:height*0.5},{id:1,x:3,y:height-3}]) {
        await touch('touchStart',[origin]);
        const pad=await page.locator('#touch-pad').boundingBox();
        assert.ok(pad&&Math.abs(pad.x+pad.width/2-origin.x)<1&&Math.abs(pad.y+pad.height/2-origin.y)<1);
        await touch('touchMove',[{...origin,x:origin.x+180,y:origin.y-180}]);
        const outer=await page.locator('#touch-pad').boundingBox(), inner=await page.locator('#touch-stick').boundingBox();
        assert.ok(Math.hypot(inner.x+inner.width/2-origin.x,inner.y+inner.height/2-origin.y)+inner.width/2<=outer.width/2+1);
        if(origin.x>10)await page.screenshot({path:`/tmp/ai-tank-floating-${width}x${height}.png`});
        await touch('touchEnd',[]);assert.equal(await page.locator('#touch-pad').isVisible(),false);
      }
      const h=await page.locator('#battle-hud').boundingBox();
      await touch('touchStart',[{id:1,x:h.x+12,y:h.y+12}]);
      assert.equal(await page.locator('#touch-pad').isVisible(),false);await touch('touchEnd',[]);
      for(const selector of ['#touch-fire','#touch-aim','#touch-dash']) {
        const button=page.locator(selector),box=await button.boundingBox();
        assert.equal(box.width,box.height);assert.equal(await button.locator('svg').count(),1);
        assert.ok(await button.getAttribute('aria-label'));
      }
      await page.screenshot({path:`/tmp/ai-tank-android-${width}x${height}.png`});
      console.log(`横屏 ${width}×${height}：开局、多指、开火、冲刺、暂停恢复、面板、布局通过`);
    }
    await page.goto(base+'/');
    assert.equal(await page.locator('#touch-controls').count(),0);
    await page.locator('#start').click();
    await checkHud(page);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('#hud-toggle').click();
    assert.equal(await page.locator('#battle-hud').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
    assert.deepEqual(errors,[]);
    console.log('普通网页无触控层；页面脚本错误为 0');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
