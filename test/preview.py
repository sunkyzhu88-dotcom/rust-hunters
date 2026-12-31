"""Render all three real-time battlefields on a phone viewport."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'work';out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto((root/'game/index.html').as_uri())
    def shot(name):
        page.screenshot(path=out/(name+'.png'));assert not errors,errors
    def tap(id):page.locator('[data-act="'+id+'"]').last.tap()
    shot('title11');tap('start');tap('close');tap('track');tap('fight')
    shot('start11')
    page.wait_for_timeout(1200);shot('live11')
    page.keyboard.down(' ');page.wait_for_timeout(630);shot('bullet11');page.keyboard.up(' ')
    tap('pause');shot('pause11')
    for z in range(3):
        page.evaluate("""z=>{S=fresh();S.z=z;setup(true);S.b=enemyStats(boss());battle();S.b.e.skill=.16}""",z)
        page.keyboard.down(' ');page.wait_for_timeout(425);shot('boss11-'+str(z));page.keyboard.up(' ')
    page.set_viewport_size({'width':360,'height':780});page.wait_for_timeout(200);shot('rot11')
    print('OK',page.evaluate('[S.b.t,S.b.hp,S.hp]'),errors)
    browser.close()
