// 运行：PLAYWRIGHT_MODULE=/绝对路径/playwright node scripts/check-android-ui.cjs [预览地址]
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:4182';
async function checkHud(page) {
  const panel=page.locator('#battle-hud'), button=page.locator('#hud-toggle');
  await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.textContent(),'查看');
  assert.equal(await button.getAttribute('aria-expanded'),'false');
  assert.equal(await panel.getAttribute('aria-hidden'),'true');
  const width=await page.evaluate(()=>innerWidth), collapsed=await panel.boundingBox(), b=await button.boundingBox();
  assert.ok(collapsed.x>=width,'收起后面板移出右边界');
  assert.ok(b.x>=0&&b.x+b.width<=width&&b.width>=44&&b.height>=44,'查看按钮可点击');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.locator('#intel-toggle').click();
  assert.equal(await button.isVisible(),false);
  await page.keyboard.press('KeyQ');
  assert.equal(await button.textContent(),'查看');
  await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.textContent(),'隐藏');
  assert.equal(await panel.getAttribute('aria-hidden'),'false');
  assert.ok((await panel.boundingBox()).x<width);
  await button.click();await button.click();await button.click();
  await page.waitForTimeout(260);
  assert.equal(await button.textContent(),'查看');
  await button.focus();
  await page.evaluate(()=>{window.hudSpaceEvents=0;window.addEventListener('keydown',e=>{if(e.code==='Space')window.hudSpaceEvents++;});});
  await page.keyboard.press('Space');
  await page.waitForTimeout(260);
  assert.equal(await button.textContent(),'隐藏');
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
      await page.locator('#touch-pad').waitFor({state:'visible'});
      await page.waitForFunction(() => document.querySelector('#match-time').textContent !== '00:00');
      await page.evaluate(() => {
        window.touchEvents=[];
        for(const type of ['keydown','keyup'])window.addEventListener(type,e=>window.touchEvents.push([type,e.code]));
      });
      for (const selector of ['#touch-pad','#touch-fire','#touch-aim','#touch-dash','#touch-menu']) {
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
      const move=await point('#touch-pad',1,45), aim=await point('#touch-aim',2), fire=await point('#touch-fire',3);
      await touch('touchStart',[move]);await page.waitForTimeout(150);
      await touch('touchStart',[move,aim]);await touch('touchStart',[move,aim,fire]);
      await page.waitForTimeout(150);await touch('touchEnd',[]);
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
