// Check the self-contained Android artifact independently of the Python writer.
const fs=require('node:fs'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const a=fs.readFileSync(require('node:path').join(__dirname,'..','dist','RustHunters-1.1.apk'));
const sha=(b,hash='sha256')=>crypto.createHash(hash).update(b).digest();
const u=(b,p)=>b.readUInt32LE(p),h=(b,p)=>b.readUInt16LE(p),q=(b,p)=>Number(b.readBigUInt64LE(p));
const le=i=>{let b=Buffer.alloc(4);b.writeUInt32LE(i);return b};
const parts=buf=>{let o=[],i=0;while(i<buf.length){let l=u(buf,i);i+=4;assert(i+l<=buf.length);o.push(buf.subarray(i,i+l));i+=l}return o};
const one=b=>{let p=parts(b);assert.equal(p.length,1);return p[0]};
const eocd=a.length-22,central=u(a,eocd+16),len=q(a,central-24),beg=central-len-8;
assert.equal(u(a,eocd),0x06054b50);assert.equal(a.subarray(central-16,central).toString(),'APK Sig Block 42');
assert.equal(q(a,beg),len);assert.equal(q(a,beg+8),len-32);assert.equal(u(a,beg+16),0x7109871a);
const record=one(one(a.subarray(beg+20,central-24)));
const [data,sigs,key]=parts(record),[digests,certs,attr]=parts(data);
const cert=new crypto.X509Certificate(one(certs));assert(cert.verify(cert.publicKey));assert(cert.publicKey.export({type:'spki',format:'der'}).equals(key));
assert.equal(u(one(sigs),0),0x0103);assert.equal(u(one(digests),0),0x0103);
assert(crypto.verify('RSA-SHA256',data,cert.publicKey,one(one(sigs).subarray(4))));
const trailer=Buffer.from(a.subarray(eocd));trailer.writeUInt32LE(beg,16);
let checks=[];
for(let s of [a.subarray(0,beg),a.subarray(central,eocd),trailer]){
 while(s.length){let piece=s.subarray(0,1048576);s=s.subarray(piece.length);
  checks.push(sha(Buffer.concat([Buffer.of(165),le(piece.length),piece])));}
}
const digest=sha(Buffer.concat([Buffer.of(90),le(checks.length),...checks]));
assert(digest.equals(one(one(digests).subarray(4))));
console.log('APK v2 signature and content verified',cert.subject);
let files={},at=central;
for(let i=0;i<h(a,eocd+10);i++){
 assert.equal(u(a,at),0x02014b50);
 let p=u(a,at+42),n=a.subarray(at+46,at+46+h(a,at+28)).toString();
 assert.equal(u(a,p),0x04034b50);assert.equal(h(a,p+8),0);
 let off=p+30+h(a,p+26)+h(a,p+28);
 assert.equal(off%4,0);assert(off+u(a,p+18)<=beg);
 let f=files[n]=a.subarray(off,off+u(a,p+18));assert.equal(require('node:zlib').crc32(f),u(a,at+16));
 at+=46+h(a,at+28)+h(a,at+30)+h(a,at+32)
}
assert.equal(at,eocd);
function chunks(b){
 let r=[],p=h(b,2);assert.equal(u(b,4),b.length);
 while(p<b.length){let l=u(b,p+4);assert(l>=8&&p+l<=b.length);r.push(b.subarray(p,p+l));p+=l}
 return r
}
function strings(b){assert.equal(h(b,0),1);return Array.from({length:u(b,8)},(_,j)=>{
 let p=u(b,20)+u(b,h(b,2)+4*j);return b.subarray(p+2,p+2+2*h(b,p)).toString('utf16le')})}
const [pool,refs,...xml]=chunks(files['AndroidManifest.xml']),st=strings(pool),stack=[],tags={};
for(let c of xml){
 if(h(c,0)===0x102){
  const name=st[u(c,20)],attrs=tags[name]={};stack.push(name);
  for(let j=0;j<h(c,28);j++){
   let off=16+h(c,24)+h(c,26)*j,i=u(c,off+4),k=st[i],v=u(c,off+16);
   if(u(c,off)!==0xffffffff)assert((u(refs,8+i*4)>>>16)===257);
   attrs[k]=c[off+15]===3?st[v]:v
  }
 }else if(h(c,0)===0x103)assert.equal(stack.pop(),st[u(c,20)])
}
assert.equal(stack.length,0);assert(!tags['uses-permission']);
assert.equal(tags.activity.name,tags.manifest.package+'.MainActivity');assert.equal(tags.activity.exported,0xffffffff);
assert.equal(tags.action.name,'android.intent.action.MAIN');assert.equal(tags.category.name,'android.intent.category.LAUNCHER');
assert.equal(tags.application.icon,0x7f010000);assert.equal(tags['uses-sdk'].minSdkVersion,26);
const [names,pkg]=chunks(files['resources.arsc']),[types,keys,spec,type]=chunks(pkg);
assert.equal(u(pkg,8),127);assert.equal(strings(types)[0],'drawable');assert.equal(strings(keys)[0],'tank');
assert.equal(type[8],1);assert(u(type,16)+16<=type.length);
assert(files[strings(names)[u(type,u(type,16)+12)]].length>0);
console.log('Manifest and icon verified',tags.manifest,tags['uses-sdk']);
const d=files['classes.dex'];assert.equal(d.toString('ascii',0,8),'dex\n035\x00');assert.equal(u(d,32),d.length);
assert(sha(d.subarray(32),'sha1').equals(d.subarray(12,32)));
let x=1,y=0;for(let z of d.subarray(12)){x=(x+z)%65521;y=(y+x)%65521}assert.equal(u(d,8),y*65536+x);
function ul(obj){let v=0,b,k=0;do{b=d[obj.pos++];v|=(b&127)<<k;k+=7}while(b&128);return v}
const section=(p,size,read)=>Array.from({length:u(d,p)},(_,j)=>read(u(d,p+4)+size*j));
const ss=section(56,4,o=>{let ptr={pos:u(d,o)},length=ul(ptr);return d.toString('ascii',ptr.pos,ptr.pos+length)});
const tt=section(64,4,o=>ss[u(d,o)]);
for(let arr of [ss,tt])assert.deepEqual([...new Set(arr)].sort(),arr);
const protos=section(72,12,o=>{
 let off=u(d,o+8),args=off?Array.from({length:u(d,off)},(_,i)=>tt[h(d,off+4+i*2)]):[];
 return {args,ret:tt[u(d,o+4)]}
});
const methods=section(88,8,o=>({owner:tt[h(d,o)],name:ss[u(d,o+4)],...protos[h(d,o+2)]}));
const def=u(d,100);assert.equal(tt[u(d,def)],'L'+tags.activity.name.replaceAll('.','/')+';');assert.equal(tt[u(d,def+8)],'Landroid/app/Activity;');
let state={pos:u(d,def+24)};
assert.deepEqual([ul(state),ul(state),ul(state),ul(state)],[0,0,1,1]);
for(let expected of ['<init>','onCreate']){
 let m=methods[ul(state)],flags=ul(state),p=ul(state);
 assert.equal(m.name,expected);assert.equal(p%4,0);assert.equal(h(d,p+2),1+m.args.length);let r=Array(h(d,p)).fill(null),calls=[],last;
 let i=p+16,end=i+2*u(d,p+12);
 while(i<end){
  let word=h(d,i),op=word&255; i+=2;
  if([0x6e,0x6f,0x70].includes(op)){
   let fn=methods[h(d,i)],regs=h(d,i+2),count=word>>12;i+=4;
   assert.equal(count,fn.args.length+1);
   const vals=Array.from({length:count},(_,j)=>r[(regs>>(j*4))&15]);
   if(fn.name.startsWith('set')&&fn.args[0]==='Z')assert.equal(vals[1],/Allow/.test(fn.name)?0:1);
   if(fn.name==='loadUrl')assert.equal(vals[1],'file:///android_asset/index.html');
   calls.push(fn.name);last=fn.ret
  }else if(op===0x22){r[word>>8]=tt[h(d,i)];i+=2}
  else if(op===0x12)r[(word>>8)&15]=word>>12;
  else if(op===0x0c)r[word>>8]=last;
  else if(op===0x13){r[word>>8]=h(d,i);i+=2}
  else if(op===0x1a){r[word>>8]=ss[h(d,i)];i+=2}
  else{assert.equal(op,0x0e);assert.equal(i,end)}
 }
 assert.equal(calls.at(-1),expected==='<init>'?'<init>':'loadUrl');
 console.log('DEX',expected,calls.join(' > '))
}
assert(files['assets/index.html'].includes('cover.png'));assert(files['assets/cover.png'].length>0);
console.log('Verified APK SHA-256',sha(a).toString('hex'))
