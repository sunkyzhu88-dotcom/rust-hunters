"""Upgrade an actual 1.0 fight checkpoint in place. Requires both releases in dist."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from struct import unpack_from
from hashlib import sha256
root=Path(__file__).resolve().parents[1]
scratch=root/'work/upgrade'
def check_cert(version):
    p=root/f'dist/RustHunters-{version}.apk'
    with ZipFile(p) as z:
        z.extract('assets/index.html',scratch)
        z.extract('assets/cover.png',scratch)
    b=p.read_bytes()
    cd=unpack_from('<I',b,len(b)-6)[0]
    off=cd-8-unpack_from('<Q',b,cd-24)[0]
    assert b[cd-16:cd]==b'APK Sig Block 42'
    def read(pos):
        i=unpack_from('<I',b,pos)[0]
        return b[pos+4:pos+4+i]
    start=off+20+12
    cert=read(start+4+len(read(start))+4)
    assert cert.startswith(bytes([48,130]))
    return sha256(cert).hexdigest()
with sync_playwright() as pw:
    old=check_cert('1.0')
    browser=pw.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':812,'height':375},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    ev=page.evaluate
    page.set_default_timeout(9600)
    def tap(id):page.locator('[data-act="'+id+'"]').last.tap()
    page.goto((scratch/'assets/index.html').as_uri())
    tap('start');tap('close');tap('track');tap('fight');tap('machine')
    page.wait_for_function('()=>!lock&&S.b.turn===2')
    state=ev('JSON.parse(localStorage.getItem(saveKey))')
    assert 0<state['b']['hp']<state['b']['max']
    assert old==check_cert('1.1')
    page.reload();tap('start')
    assert ev("panel==='pause'&&S.b.rt===1")
    migrated=ev('S')
    assert all(state[k]==migrated[k] for k in state if k!='b')
    old_ratio=state['b']['hp']/state['b']['max']
    new_ratio=migrated['b']['hp']/migrated['b']['max']
    assert abs(old_ratio-new_ratio)<.01
    tap('resume');tap('boost');page.wait_for_function('()=>S.b.p.cd>0')
    tap('pause');tap('title');tap('start')
    assert ev("panel==='pause'&&S.b.rt===1&&S.b.p.cd>0")
    tap('flee')
    assert not errors,errors
    print('1.0 to 1.1 signing certificate identical, all non-combat state identical, enemy HP ratios',old_ratio,new_ratio,'OK')
    browser.close()
