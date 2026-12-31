"""Run controlled edge cases on the offline HTML. No connection or device needed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'work'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':640,'height':320},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req: errors.append('external URL') if req.url.startswith('http') else None)
    page.set_default_timeout(8000)
    page.goto((root/'dist/RustHunters-1.1.html').as_uri())
    ev=page.evaluate
    def shot(name):
        page.wait_for_timeout(160);page.screenshot(path=out/(name+'.png'))
    def tap(action):page.locator('[data-act="'+action+'"]').last.tap()
    def check():
        assert ev("""Array.from(document.querySelectorAll('button,.panel')).every(el=>{
        const r=el.getBoundingClientRect();return !r.width||(r.top>=-1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1)
        })""")
    def wait(expr):page.wait_for_function('()=>'+expr)
    assert ev('document.querySelector("#title img").naturalWidth>0')
    shot('small');check();tap('help');check();tap('close');tap('start');check();tap('close')
    joy=page.locator('#joy').bounding_box()
    page.touchscreen.tap(joy['x']+.87*joy['width'],joy['y']+.5*joy['height'])
    wait('S.x===4&&!moving');tap('ride');assert ev('!S.ride');tap('ride');assert ev('S.ride')
    tap('map');check();shot('smallmap');tap('close')
    # Reachability and on-foot return trips from each type of point.
    ev("""()=>{
     const initial=JSON.stringify(S);
     for(let z=0;z<3;z++){S=fresh();S.z=z;setup(true);
       for(let q of things){
        let p=path(q);if(!p)throw Error('no route to '+q.id);
        if(p.length){S.x=p[p.length-1].x;S.y=p[p.length-1].y}
        if(!path(town()))throw Error('no route to town');
       }
     }
     S=JSON.parse(initial);setup();field();
    }""")
    tap('track');tap('fight');check()
    ev('S.ammo=0;S.hp=50;hud()')
    tap('fix');wait('S.kits===1&&S.hp>75')
    tap('boost');wait('S.b.p.cd>2')
    wait('S.ammo===1')
    ev('S.hp=1;S.b.p.inv=0')
    wait("panel==='lost'")
    assert ev('S.hp===maxHp()&&S.ammo===maxAmmo()&&S.cash===55&&!S.b')
    tap('close');tap('menu');tap('title');tap('new');tap('close')
    tap('start');assert ev('S.cash===55')
    page.set_viewport_size({'width':360,'height':780})
    tap('map');check();tap('nav-box');wait("S.used.includes('box6')")
    page.set_viewport_size({'width':1024,'height':768})
    tap('menu');tap('title');shot('tablet');check()
    tap('new');tap('reset');assert ev('S.cash===80&&!S.used.length')
    tap('close');tap('menu');tap('sound');assert ev('muted')
    tap('close');check();assert not errors,errors
    print('HTML offline, joystick, on-foot, routes, ammunition, repair, defeat, restore, reset, audio toggle, layouts OK')
    browser.close()
