"""Touch-driven walkthrough in Chromium. Uses the HTML and artwork from the APK."""
from pathlib import Path
import math,time
import zipfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'work'
unpack=out/'extracted'
apk=root/'dist/RustHunters-1.1.apk'
with zipfile.ZipFile(apk) as z:
    for f in ['assets/index.html','assets/cover.png']:z.extract(f,unpack)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':800,'height':360},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    ev=page.evaluate
    def shot(name):
        page.wait_for_timeout(160);page.screenshot(path=out/(name+'.png'))
    def tap(id):
        page.locator('[data-act="'+id+'"]').last.tap(timeout=11000)
    def wait(c):page.wait_for_function('()=>'+c,timeout=12500)
    touch=page.context.new_cdp_session(page)
    def pt(selector,dx=0,dy=0,i=0):
        r=page.locator(selector).bounding_box()
        return dict(x=r['x']+r['width']*(dx+.5),y=r['y']+r['height']*(dy+.5),id=i)
    def fingers(kind,*points):
        touch.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
    def win():
        tap('fight')
        assert ev("mode==='battle'&&!panel")
        started=time.monotonic()
        fire=pt('#trigger',i=1)
        fingers('Start',fire)
        fingers('Start',fire,pt('#joy',.1,.32,i=2))
        wait("drive.finger!==null&&drive.trigger!==null&&S.b.t>.2")
        shot('play11-'+str(ev('S.z'))+ev('enemyQ().t'))
        count=0
        while ev('!!S.b&&!lock'):
            elapsed=time.monotonic()-started
            assert elapsed<65
            x=.34*math.sin(2.35*elapsed);y=.34*math.cos(2.35*elapsed)
            joy=pt('#joy',x,y,i=2)
            fingers('Move',fire,joy)
            if ev("S.b&&!lock&&S.hp<maxHp()*.50&&S.kits>0&&S.b.p.fix<=0"):
                fingers('Start',fire,joy,pt('#fix',i=3))
                fingers('End')
                if ev('!S.b||lock'):break
                fingers('Start',fire);fingers('Start',fire,joy)
            count+=1
            page.wait_for_timeout(95)
        fingers('End')
        wait("panel==='won'||panel==='lost'")
        print('combat',ev('[panel,S.z,S.kills,S.cash,S.hp,S.ammo,S.kits]'),'duration',round(time.monotonic()-started,1),flush=True)
        assert ev("panel==='won'")
    try:
        page.goto((unpack/'assets/index.html').as_uri())
        tap('start');tap('close')
        shot('play')
        tap('map');tap('nav-box');wait("S.used.some(s=>s.startsWith('box'))")
        tap('map');tap('nav-vault');tap('enter');tap('mount')
        wait('S.ride&&S.cores===1')
        tap('menu');tap('rescue');tap('buy-gun');tap('close')
        tap('track');tap('fight')
        wait("S.b.t>.8&&S.b.e.x<330&&S.b.shots.length>0")
        tap('pause');snapshot=ev('JSON.stringify(S)')
        page.wait_for_timeout(430)
        assert ev('JSON.stringify(S)')==snapshot
        page.reload();tap('start')
        assert ev('JSON.stringify(S)')==snapshot and ev("panel==='pause'")
        print('loot, bunker, garage, autonomous enemies, pause, save and resume OK',flush=True)
        tap('resume');wait('S.b.t>1.1');tap('pause');tap('flee')
        for z,n in enumerate([1,2,2]):
            if z:tap('close')
            assert ev('S.z')==z
            assert ev('things.every(q=>path(q)!==null)')
            shot('world'+str(z))
            for i in range(n):
                tap('track');win();tap('close')
            tap('menu');tap('rescue')
            for k in ['gun','armor','gun','armor']:
                if page.locator('[data-act="buy-'+k+'"]').is_enabled():tap('buy-'+k)
            tap('track');win()
            tap('rescue');shot('return'+str(z))
            tap('ending' if z==2 else 'next')
        assert ev('S.finished&&S.kills===8')
        shot('ending')
        tap('close');tap('menu');tap('rescue');tap('travel');tap('jump-0')
        assert ev("S.z===0&&S.clear&&S.used.includes('vault9')")
        tap('travel');tap('jump-1');tap('close');tap('map');tap('nav-vault');tap('enter');tap('mount')
        wait('S.cores===2&&S.ride')
        print('ending, fast travel, persistent loot OK',flush=True)
        assert not errors,errors
    except Exception:
        print('error',errors,ev('[mode,panel,S,hero,autoGoal,route.length,lock]'),flush=True);shot('error');raise
    finally:browser.close()
