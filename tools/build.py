"""Offline assembler for the one-activity, local-only Android edition. Python 3.10+."""
import io, struct, zipfile, hashlib, zlib, datetime, os, base64, re
from pathlib import Path
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import padding, rsa
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist'
OUT.mkdir(exist_ok=True)
PKG='com.xingqian.rusthunters'
TITLE='锈原猎手'
NAME='RustHunters-1.1'
def I(*n):return struct.pack('<'+'I'*len(n), *n)
def H(*n):return struct.pack('<'+'H'*len(n), *n)
def Q(n):return struct.pack('<Q',n)
def pad(b):return b+b'\0'*(-len(b)%4)
def seq(b):return I(len(b))+b
def ul(n):return bytes([n]) if n<128 else bytes([128|(n&127)])+ul(n>>7)
def join(xs):return b''.join(xs)
def chunk(t,h,b):return H(t,8+len(h))+I(8+len(h)+len(b))+h+b
def pool(strings):
    data=bytearray(); off=[]
    for s in strings:
        off.append(len(data)); b=s.encode('utf-16le')
        data.extend(H(len(b)//2)+b+H(0))
    n=len(strings)
    return chunk(1,I(n,0,0,28+n*4,0),I(*off)+pad(bytes(data)))
def resources():
    g=pool(['res/drawable/tank.png']); t=pool(['drawable']); k=pool(['tank'])
    ts=chunk(0x202,I(1,1),I(0x40000000))
    config=I(64)+bytes(60)
    ty=chunk(0x201,I(1,1,20+len(config)+4)+config,I(0)+H(8,0)+I(0)+H(8,0x300)+I(0))
    ph=I(127)+PKG.encode('utf-16le').ljust(256,b'\0')+I(288,1,288+len(t),1,0)
    return chunk(2,I(1),g+chunk(0x200,ph,t+k+ts+ty))
def manifest():
    ids={'theme':0x01010000,'label':0x01010001,'icon':0x01010002,'name':0x01010003,
        'exported':0x01010010,'screenOrientation':0x0101001e,'configChanges':0x0101001f,
        'minSdkVersion':0x0101020c,'versionCode':0x0101021b,'versionName':0x0101021c,
        'targetSdkVersion':0x01010270,'allowBackup':0x01010280,'hardwareAccelerated':0x010102d3}
    keys=list(ids); end=0xffffffff; nodes=[]
    def idx(s):
        if s not in keys: keys.append(s)
        return keys.index(s)
    ns=idx('http://schemas.android.com/apk/res/android'); prefix=idx('android')
    def node(t,data):nodes.append(chunk(t,I(1,end),data))
    def tag(n,**attrs):
        a=[]
        for key in sorted(attrs,key=lambda k:ids.get(k,0x7fffffff)):
            v=attrs[key]; r=end
            if isinstance(v,str): typ=3; r=v=idx(v)
            elif isinstance(v,bool):typ=18;v=end if v else 0
            elif key in ('icon','theme'):typ=1
            else: typ=16
            a.append(I(ns if key in ids else end,idx(key),r)+H(8,typ<<8)+I(v))
        node(0x102,I(end,idx(n))+H(20,20,len(a),0,0,0)+join(a))
    def close(n):node(0x103,I(end,idx(n)))
    node(0x100,I(prefix,ns))
    tag('manifest',package=PKG,versionCode=2,versionName='1.1')
    tag('uses-sdk',minSdkVersion=26,targetSdkVersion=35);close('uses-sdk')
    tag('application',label=TITLE,theme=0x01030007,icon=0x7f010000,allowBackup=False,hardwareAccelerated=True)
    tag('activity',name=PKG+'.MainActivity',screenOrientation=6,exported=True,configChanges=0x4a0)
    tag('intent-filter')
    tag('action',name='android.intent.action.MAIN');close('action')
    tag('category',name='android.intent.category.LAUNCHER'); close('category')
    for a in ['intent-filter','activity','application','manifest']:close(a)
    node(0x101,I(prefix,ns))
    return chunk(3,b'',pool(keys)+chunk(0x180,b'',I(*ids.values()))+join(nodes))

def dex():
    # The class here mirrors android/java/com/xingqian/rusthunters/MainActivity.java.
    ACT='Landroid/app/Activity;'; ME='L'+PKG.replace('.','/')+'/MainActivity;'
    WEB='Landroid/webkit/WebView;'; SET='Landroid/webkit/WebSettings;'; VIEW='Landroid/view/View;'
    STR='Ljava/lang/String;'; BUN='Landroid/os/Bundle;'; CTX='Landroid/content/Context;'
    URL='file:///android_asset/index.html'
    methods=[(ACT,'<init>','V'),(ACT,'onCreate','V',BUN),(ACT,'setContentView','V',VIEW),
             (ME,'<init>','V'),(ME,'onCreate','V',BUN),(WEB,'<init>','V',CTX),
             (WEB,'getSettings',SET),(SET,'setJavaScriptEnabled','V','Z'),
             (SET,'setDomStorageEnabled','V','Z'),(SET,'setAllowFileAccess','V','Z'),
             (SET,'setAllowContentAccess','V','Z'),(SET,'setBlockNetworkLoads','V','Z'),
             (VIEW,'setSystemUiVisibility','V','I'),(WEB,'loadUrl','V',STR)]
    types=sorted({s for a,b,*p in methods for s in [a]+p})
    T=types.index
    protos=sorted({m[2:] for m in methods},key=lambda p:list(map(T,p))); P=protos.index
    methods.sort(key=lambda m:(T(m[0]),m[1],P(m[2:])))
    def short(p):return ''.join(k[0] for k in p)
    strings=sorted(set(types+[m[1] for m in methods]+[URL]+list(map(short,protos))))
    S=strings.index
    def M(c,n):return next(i for i,m in enumerate(methods) if m[:2]==(c,n))
    a=112;b=a+4*len(strings);c=b+4*len(types);d=c+12*len(protos);e=d+8*len(methods);f=e+32
    buf=bytearray(f); maps=[(0,1,0),(1,len(strings),a),(2,len(types),b),(3,len(protos),c),(5,len(methods),d),(6,1,e)]
    def mark(t,n=1): maps.append((t,n,len(buf)))
    def push(b):o=len(buf);buf.extend(b);return o
    mark(0x2002,len(strings))
    stringid=join(I(push(ul(len(s))+s.encode()+b'\0')) for s in strings)
    buf.extend(bytes(-len(buf)%4))
    params=sorted(set(p[1:] for p in protos if len(p)>1))
    mark(0x1001,len(params))
    lists={p:push(pad(I(len(p))+H(*map(T,p)))) for p in params}
    protoid=join(I(S(short(p)),T(p[0]),lists.get(p[1:],0)) for p in protos)
    methodid=join(H(T(m[0]),P(m[2:]))+I(S(m[1])) for m in methods)
    def invoke(code,c,n,*regs):
        return [code+len(regs)*4096,M(c,n),sum(r<<(4*i) for i,r in enumerate(regs))]
    def call(c,n,*regs):return invoke(0x6e,c,n,*regs)
    def code(r,ins,outs,ops):return push(pad(H(r,ins,outs,0)+I(0,len(ops))+H(*ops)))
    mark(0x2001,2)
    ctor=code(1,1,1,invoke(0x70,ACT,'<init>',0)+[0x000e])
    ops=invoke(0x6f,ACT,'onCreate',3,4)+[0x0022,T(WEB)]+invoke(0x70,WEB,'<init>',0,3)
    ops+=call(WEB,'getSettings',0)+[0x010c,0x1212]
    for fn in ['setJavaScriptEnabled','setDomStorageEnabled','setBlockNetworkLoads']:ops+=call(SET,fn,1,2)
    ops+=[0x0212]
    for fn in ['setAllowFileAccess','setAllowContentAccess']:ops+=call(SET,fn,1,2)
    ops+=call(ACT,'setContentView',3,0)+[0x0213,5894]+call(VIEW,'setSystemUiVisibility',0,2)
    ops+=[0x021a,S(URL)]+call(WEB,'loadUrl',0,2)+[0x000e]
    create=code(5,2,2,ops)
    mark(0x2000)
    cls=push(bytes([0,0,1,1])+ul(M(ME,'<init>'))+ul(0x10001)+ul(ctor)+ul(M(ME,'onCreate'))+ul(4)+ul(create))
    buf.extend(bytes(-len(buf)%4))
    mark(0x1000)
    mapoff=push(I(len(maps))+join(H(t,0)+I(n,o) for t,n,o in maps))
    buf[32:a]=I(len(buf),112,0x12345678,0,0,mapoff,len(strings),a,len(types),b,len(protos),c,0,0,len(methods),d,1,e,len(buf)-f,f)
    buf[a:f]=stringid+I(*map(S,types))+protoid+methodid+I(T(ME),1,T(ACT),0,0xffffffff,0,cls,0)
    buf[:8]=b'dex\n035\0'
    buf[12:32]=hashlib.sha1(buf[32:]).digest();buf[8:12]=I(zlib.adler32(buf[12:]))
    return bytes(buf)

def keypair():
    # Local test builds only. The signing directory is never included in the source export.
    path=ROOT/'.signing'
    path.mkdir(exist_ok=True)
    certfile=path/'cert.der'
    if os.name=='nt' and os.getenv('RH_USER_DPAPI')=='1':
        import ctypes as ct
        class Blob(ct.Structure):
            _fields_=[('cb',ct.c_ulong),('data',ct.c_void_p)]
        def protect(data,enc):
            tmp=ct.create_string_buffer(data);orig=Blob(len(data),ct.addressof(tmp));out=Blob()
            fn=ct.windll.crypt32.CryptProtectData if enc else ct.windll.crypt32.CryptUnprotectData
            if not fn(ct.byref(orig),None,None,None,None,1,ct.byref(out)): raise ct.WinError()
            try:return ct.string_at(out.data,out.cb)
            finally:ct.windll.kernel32.LocalFree(ct.c_void_p(out.data))
        keyfile=path/'local.dpapi'
    else:
        def protect(data,enc):return data
        keyfile=path/'test.pk8'
    if keyfile.exists():
        return ser.load_der_private_key(protect(keyfile.read_bytes(),False),None),certfile.read_bytes()
    if certfile.exists(): raise RuntimeError('Signing key missing. Keep the original identity for upgrades.')
    key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
    name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'Rust Hunters Local Build')])
    cert=(x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
        .serial_number(x509.random_serial_number()).not_valid_before(datetime.datetime(2024,1,1))
        .not_valid_after(datetime.datetime(2054,1,1)).sign(key,hashes.SHA256()).public_bytes(ser.Encoding.DER))
    stored=protect(key.private_bytes(ser.Encoding.DER,ser.PrivateFormat.PKCS8,ser.NoEncryption()),True)
    with os.fdopen(os.open(keyfile,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as fp:
        fp.write(stored)
    certfile.write_bytes(cert)
    return key,cert

def sign(unsigned):
    key,cert=keypair()
    sigid=I(0x103)
    start=struct.unpack_from('<I',unsigned,len(unsigned)-6)[0]
    pieces=[]
    for block in (unsigned[:start],unsigned[start:-22],unsigned[-22:]):
        for off in range(0,len(block),1<<20):
            pieces.append(hashlib.sha256(b'\xa5'+seq(block[off:off+(1<<20)])).digest())
    digest=hashlib.sha256(b'\x5a'+I(len(pieces))+join(pieces)).digest()
    sd=seq(seq(sigid+seq(digest)))+seq(seq(cert))+seq(b'')
    sig=key.sign(sd,padding.PKCS1v15(),hashes.SHA256())
    pub=key.public_key().public_bytes(ser.Encoding.DER,ser.PublicFormat.SubjectPublicKeyInfo)
    entry=I(0x7109871a)+seq(seq(seq(sd)+seq(seq(sigid+seq(sig)))+seq(pub)))
    body=Q(len(entry))+entry
    size=Q(len(body)+24)
    block=size+body+size+b'APK Sig Block 42'
    return unsigned[:start]+block+unsigned[start:-6]+I(start+len(block))+unsigned[-2:]

def main():
    game=ROOT/'game'; html=(game/'index.html').read_text('utf-8')
    for js in ('art','combat','game'):
        html=html.replace(f'<script src="{js}.js"></script>','<script>\n'+(game/(js+'.js')).read_text('utf-8')+'\n</script>')
    html=html.replace('<link rel="stylesheet" href="ui.css">','<style>\n'+(game/'ui.css').read_text('utf-8')+'\n</style>')
    img=(game/'cover.png').read_bytes()
    (OUT/(NAME+'.html')).write_text(html.replace('cover.png','data:image/png;base64,'+base64.b64encode(img).decode()),encoding='utf-8')
    data=io.BytesIO()
    with zipfile.ZipFile(data,'w') as z:
        for name,blob in [('AndroidManifest.xml',manifest()),('classes.dex',dex()),('resources.arsc',resources()),
                ('res/drawable/tank.png',(ROOT/'android/res/drawable/tank.png').read_bytes()),('assets/index.html',html.encode()),('assets/cover.png',img)]:
            info=zipfile.ZipInfo(name,(2026,12,31,0,0,0))
            off=(data.tell()+30+len(name))%4
            if off:info.extra=H(0xaaaa,4-off)+bytes(4-off)
            z.writestr(info,blob)
    apk=sign(data.getvalue())
    (OUT/(NAME+'.apk')).write_bytes(apk)
    print(NAME,len(apk),'SHA256',hashlib.sha256(apk).hexdigest())
if __name__=='__main__':main()
