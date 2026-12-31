'use strict';
// Pixel art primitives. All actors use the same local ground line (y=0).
const $=id=>document.getElementById(id),screen2d=$('screen'),ctx=screen2d.getContext('2d',{alpha:false});
let g=ctx,W=440,H=208,U=1,portrait=false,now=0;
const T=28,NX=30,NY=18,ink='#121a29',metal='#40505b',light='#96a4a1',cream='#fff2b4',red='#ee5a32',gold='#ffc052',green='#53efd0';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),floor=Math.floor,round=Math.round,PI=Math.PI;
function rng(s){return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,u,v,c,w=1){let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let i=0;i<=n;i++)box(x+i*(u-x)/n,y+i*(v-y)/n,w,w,c)}
function oval(x,y,a,b,c){for(let j=-b;j<=b;j++){let q=round(a*Math.sqrt(1-(j*j)/(b*b||1)));box(x-q,y+j,2*q+1,1,c)}}
function pl(c,...p){g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
function local(x,y,s,fn,flip=false){g.save();g.translate(round(x),round(y));g.scale(flip?-s:s,s);fn();g.restore()}
function surface(w,h,fn){const a=document.createElement('canvas');a.width=w;a.height=h;const prev=g;g=a.getContext('2d');g.imageSmoothingEnabled=false;fn();g=prev;return a}
function scaleScreen(){
 const w=innerWidth,h=innerHeight;portrait=h>w;const a=Math.max(w,h),b=Math.min(w,h);
 $('app').classList.toggle('rot',portrait);$('app').style.width=a+'px';$('app').style.height=b+'px';
 U=Math.min(a/900,b/412);document.documentElement.style.fontSize=U+'px';
 W=screen2d.width=round(a/U*.50);H=screen2d.height=round(b/U*.50);ctx.imageSmoothingEnabled=false;
}
scaleScreen();window.addEventListener('resize',scaleScreen);
function coord(e){return portrait?[e.clientY/U,(innerWidth-e.clientX)/U]:[e.clientX/U,e.clientY/U]}
function tracks(x,y,n,move){
 box(x-2,y-5,n*8+3,9,ink);box(x,y-7,n*8,13,ink);box(x+3,y-7,n*8-6,1,light);
 for(let j=0;j<n;j++){let u=x+4+j*8;oval(u,y,3,3,metal);box(u-1,y-3,3,1,light);box(u-1,y-1,3,3,ink);box(u-1,y-1,1,1,'#78838a')}
 for(let j=0;j<n*2-1;j++){let u=x+1+j*4+(move?floor(now/55)%4:0);box(u,y+4,3,1,metal);box(u-1,y-6,2,1,metal)}
}
function pennant(x,y,c=red){
 line(x,y,x-2,y-21,ink);let dy=round(1.5*Math.sin(now/220));
 pl('#9b3232',x-2,y-20,x-17,y-18+dy,x-12,y-16+dy,x-18,y-13+dy,x-2,y-14);
 pl(c,x-2,y-20,x-16,y-19+dy,x-9,y-17+dy,x-2,y-15);box(x-3,y-21,2,2,cream)
}
function plate(x,y,w,h,p){
 box(x-1,y,w+2,h,ink);box(x,y-1,w,h+2,ink);box(x,y,w,h,p[0]);box(x,y,w,2,p[1]);box(x,y+h-2,w,2,p[2]);box(x+1,y+2,1,1,ink);box(x+w-2,y+h-3,1,1,ink);
}
const playerPal=['#f89420','#ffe18a','#ae431c'],foePal=['#b34e3c','#ff9561','#643139'],darkPal=['#4c7276','#b2c7ab','#28384c'];
function tank(move=false,enemy=false,heavy=false,lvl=0){
 const p=enemy?foePal:playerPal,r=enemy?'#ff7658':'#7efffa';
 if(heavy){plate(-23,-42,17,16,darkPal);for(let j=0;j<3;j++){plate(-21+j*5,-40,4,11,foePal);box(-20+j*5,-39,2,3,cream)}}
 if(!enemy){pennant(-16,-20);line(-20,-18,-24,-35,ink);box(-24,-36,1,2,cream)}
 tracks(-23,-6,6,move);
 pl(ink,-26,-17,-15,-22,14,-22,28,-14,26,-10,-26,-10);
 pl(p[0],-24,-16,-14,-20,14,-20,24,-14,24,-12,-24,-12);
 box(-24,-13,47,2,p[2]);box(-24,-17,45,2,p[1]);box(-26,-12,52,2,ink);
 plate(-24,-19,8,7,darkPal);plate(-13,-16,13,6,p);plate(3,-16,12,6,p);
 for(let j=0;j<2;j++){box(6+j*4,-16,2,6,'#ffe8c1');box(-21+j*3,-17,1,3,ink)}
 box(19,-16,7,5,ink);box(20,-15,5,2,r);box(21,-15,2,1,'white');
 let l=lvl>=2?8:0;
 if(heavy){box(5,-31,35,5,ink);box(6,-30,34,1,light);plate(36,-32,7,6,darkPal)}
 box(7,-27,31+l,6,ink);box(7,-26,31+l,3,metal);box(8,-26,28+l,1,light);
 plate(33+l,-28,7,7,darkPal);box(39+l,-26,2,4,ink);
 plate(16,-28,9,7,p);box(21,-28,2,7,p[2]);
 plate(-10,-34,12,5,darkPal);box(-6,-35,10,2,ink);box(-5,-36,7,1,light);
 pl(ink,-18,-26,-11,-32,9,-32,17,-27,17,-19,-18,-19);
 pl(p[0],-16,-26,-10,-30,9,-30,15,-26,15,-21,-16,-21);
 box(-10,-30,19,2,p[1]);box(-16,-23,31,2,p[2]);box(1,-30,3,9,cream);box(9,-28,6,4,ink);box(10,-27,4,2,r);
 plate(-19,-27,7,7,darkPal);box(-9,-27,6,2,ink);box(-8,-27,4,1,light);
 if(lvl>0){plate(-3,-38,7,4,p);box(4,-38,12,2,ink);box(12,-38,4,1,light)}
 if(heavy){plate(-25,-18,14,8,darkPal);plate(-6,-18,15,8,darkPal);plate(14,-18,13,8,darkPal)}
}
function pilot(moving){
 let d=moving&&floor(now/110)%2?2:0;
 box(-4,-5,3,5-d,ink);box(1,-5,3,3+d,ink);plate(-4,-11,8,7,darkPal);
 box(-5,-12,9,3,red);box(-9,-11+d,5,2,red);plate(-5,-19,10,7,playerPal);box(-2,-17,8,4,ink);box(-1,-16,6,2,green);
 box(4,-10,3,5,ink);box(-3,-8,6,1,gold)
}
function bot(kind,boss){
 const p=boss?foePal:darkPal,step=round(Math.sin(now/190)*2);
 if(kind===2){tank(false,true,boss);return}
 if(kind===1){
  const dy=round(Math.sin(now/260)*2)-8;
  local(0,dy,1,()=>{
   for(let f of [-1,1])local(0,0,1,()=>{
    box(8,-24,22,6,ink);box(10,-23,19,2,light);
    plate(20,-29,12,15,p);box(22,-13,8,3,ink);box(23,-10,6,4+step,'#4eb5ce');box(25,-10,2,3+step,cream);
    box(25,-37,3,8,ink);box(12+step,-37,28-2*step,2,light);box(13,-36,27,1,ink);
    if(boss){plate(31,-24,6,7,foePal);box(10,-14,5,12,ink);box(11,-12,3,8,metal)}
   },f<0);
   plate(-15,-30,30,16,p);plate(-8,-34,16,5,darkPal);box(-11,-26,22,8,ink);box(-8,-24,16,3,red);box(-4,-24,6,2,cream);
   plate(-6,-13,12,6,darkPal);box(-3,-11,6,7,ink);box(-2,-10,2,5,light)
  });return
 }
 if(boss){
  let chain=[[-11,-24],[-22,-29],[-27,-37],[-25,-46],[-19,-52],[-10,-54],[0,-52],[8,-48]];
  for(let [x,y] of chain){plate(x-4,y-3+step,9,7,darkPal)}
  plate(9,-51+step,12,9,p);box(14,-48+step,8,4,ink);box(19,-47+step,5,2,red);
  pl(gold,15,-43+step,23,-43+step,24,-35+step)
 }
 for(let f of [-1,1]) local(0,0,1,()=>{
  for(let j=0;j<3;j++){let x=9+8*j,y=-14+step*(j%2?-1:1);line(6,-9,x,y,ink,5);line(x,y,x+5,-3,ink,4);line(x,y,x+5,-5,light,1);plate(x-2,y-3,7,6,p)}
 },f<0);
 plate(-16,-22,34,15,p);plate(-12,-27,21,7,darkPal);box(1,-18,18,8,ink);box(5,-16,12,3,red);box(9,-16,6,2,cream);
 plate(-18,-19,12,10,darkPal);plate(-14,-13,16,8,p);
 if(boss){box(13,-13,15,6,ink);plate(22,-17,10,12,p);pl(ink,29,-19,45,-25,34,-12,46,-8,29,-3);pl(red,29,-18,41,-22,31,-13,41,-8,29,-6)}
}
function portraitBot(k,boss){
 const a=$('targetArt');if(!a)return;let prev=g;g=a.getContext('2d');g.imageSmoothingEnabled=false;local(55,65,1,()=>bot(k,boss),true);g=prev
}
function paintIcon(){
 return surface(192,192,()=>{
 box(0,0,192,192,'#092534');oval(90,87,81,81,'#c25527');oval(90,85,77,77,'#ffb633');
 for(let j=0;j<5;j++)box(5,95+j*14,180,3+j,'#71362a');
 local(77,153,2.65,()=>tank(false,false,false,1))
 }).toDataURL('image/png')
}

const landscapes=[
 ['#ca8650','#da9855','#e7ac64','#ab633e','#995337','#6f3b31','#f5ba6e','#d88644','#694836','#bb8858'],
 ['#708e85','#859f91','#a0b5a1','#506c69','#3b5158','#293842','#c1c7a5','#849281','#3d5053','#8d9f8d'],
 ['#936064','#ae6c61','#c88066','#79485a','#653a4e','#43293e','#ef9b66','#ae574c','#4c3542','#a87863']
];
const shade='#341e2e55';
function rock(x,y,s,p,flat=false){
 let h=flat?3:round(s*1.25);
 oval(x+3,y+1,s+2,round(s*.4),shade);
 pl(p[5],x-s,y-h+3,x-s+3,y-h-2,x+s-4,y-h-2,x+s,y-h+2,x+s,y-2,x+s-4,y+2,x-s+4,y+1,x-s,y-2);
 box(x-s+2,y-h+3,s,h-4,p[4]);box(x-s+4,y-h+2,3,h-2,p[3]);box(x+3,y-h+2,2,h-1,p[4]);
 pl(p[7],x-s,y-h+2,x-s+4,y-h-4,x+s-5,y-h-4,x+s,y-h+1,x+s-4,y-h+4,x-s+5,y-h+5);
 box(x-s+4,y-h-4,2*s-9,2,p[6]);box(x-s+2,y-h-1,3,3,p[6]);box(x-3,y-h+1,4,1,p[6]);
}
function tower(x,y,c){
 local(x,y,1,()=>{
  for(let i=0;i<4;i++){line(-7+i,-i*9,6-i,-i*9-9,c);line(7-i,-i*9,-6+i,-i*9-9,c);box(-7+i,-i*9,15-2*i,1,c)}
  line(-7,0,-2,-42,c,2);line(7,0,1,-42,c,2);box(-9,-34,18,2,c);box(-7,-40,14,2,c);box(0,-48,1,9,c);box(-1,-49,3,2,red)
 })
}
function home(x,y,z){
 local(x,y,1,()=>{
  oval(2,1,34,10,shade);tower(-18,-9,ink);
  box(19,-46,6,34,ink);box(20,-43,2,28,'#ac7661');box(18,-46,8,3,light);box(19,-38,6,6,red);
  box(8,-33,10,19,ink);box(9,-31,6,17,metal);
  plate(-23,-23,46,22,darkPal);plate(-29,-15,13,16,foePal);
  plate(18,-22,13,22,z===1?playerPal:foePal);box(20,-17,8,4,ink);box(21,-16,6,2,green);
  plate(-16,-29,32,29,darkPal);box(-13,-16,26,17,ink);
  for(let i=0;i<3;i++){box(-12,-15+i*3,24,2,metal)}
  box(-16,-2,3,3,gold);box(13,-2,3,3,gold);
  box(-12,-26,24,7,ink);box(-8,-24,16,2,green);box(-5,-21,10,1,'#259a9c');
  box(-8,-17,16,2,gold);box(-9,-1,18,2,light);box(-10,2,20,1,ink);pennant(3,-30)
 })
}
function cache(x,y,kind,opened){
 local(x,y,1,()=>{
  oval(1,1,13,4,shade);
  if(kind==='vault'){
   plate(-13,-18,26,19,darkPal);plate(-9,-22,18,5,foePal);box(-9,-14,18,15,ink);
   box(-6,-12,12,12,metal);box(0,-12,1,12,ink);box(-3,-20,6,2,opened?metal:green);
   for(let k=0;k<4;k++)box(-9+5*k,-15,3,2,gold)
  }else{
   plate(-9,-11,18,11,opened?darkPal:playerPal);box(-10,-7,20,2,ink);
   for(let j of [-6,4])box(j,-11,2,11,metal);box(-2,-8,4,4,ink);box(-1,-7,2,2,opened?metal:cream)
  }
 })
}
let terrain,blocked,camX=0,camY=0;
const key=(x,y)=>x+','+y;
function makeTerrain(){
 let z=S.z,p=landscapes[z],r=rng(998+z*93),rd=n=>floor(r()*n),m=zones[z],roads=new Set(),safe=new Set();
 const vec=m.road;
 for(let j=1;j<vec.length;j++){
  const [x1,y1]=vec[j-1],[x2,y2]=vec[j];
  let n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));
  for(let i=0;i<=n;i++)roads.add(key(round(x1+(x2-x1)*i/n),round(y1+(y2-y1)*i/n)))
 }
 for(let q of things)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)safe.add(key(q.x+i,q.y+j));
 blocked=new Set();
 for(let j=0;j<26;j++){let x=rd(NX),y=rd(NY),len=rd(5)+2;
  for(let i=0;i<len;i++){let k=key(x,y);if(!safe.has(k)&&!roads.has(k))blocked.add(k);x++;y+=rd(3)-1}
 }
 // Guarantee a clear corridor from each landmark back to the main road.
 for(let q of things){let [x,y]=[q.x,q.y],near=vec.slice().sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0];
  while(x!==near[0]||y!==near[1]){blocked.delete(key(x,y));if(x!==near[0])x+=Math.sign(near[0]-x);else y+=Math.sign(near[1]-y)}
 }
 terrain=surface((NX+24)*T,(NY+16)*T,()=>{
  g.translate(12*T,8*T);box(-12*T,-8*T,(NX+24)*T,(NY+16)*T,p[0]);
  for(let i=0;i<1600;i++){let x=rd((NX+12)*T)-6*T,y=rd((NY+12)*T)-6*T;oval(x,y,rd(48)+8,rd(13)+4,p[1])}
  for(let i=0;i<12000;i++){let x=rd((NX+10)*T)-5*T,y=rd((NY+8)*T)-4*T;box(x,y,1+rd(6),1,r()<.64?p[2]:p[3])}
  for(let j=1;j<vec.length;j++){
   const [x1,y1]=vec[j-1],[x2,y2]=vec[j];
   let n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1))*T;
   for(let i=0;i<=n;i++){
    let x=round((x1+.5)*T+(x2-x1)*i*T/n),y=round((y1+.5)*T+(y2-y1)*i*T/n);
    oval(x,y,13+rd(3),12+rd(3),p[3])
   }
  }
  for(let j=1;j<vec.length;j++){
   const [x1,y1]=vec[j-1],[x2,y2]=vec[j];
   let n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1))*T;
   for(let i=0;i<=n;i++){
    let x=round((x1+.5)*T+(x2-x1)*i*T/n),y=round((y1+.5)*T+(y2-y1)*i*T/n);
    oval(x,y,11+rd(2),11+rd(2),p[8])
   }
  }
  for(let j=1;j<vec.length;j++){
   const [x1,y1]=vec[j-1],[x2,y2]=vec[j];
   let n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1))*T;
   for(let i=0;i<=n;i++){
    let x=round((x1+.5)*T+(x2-x1)*i*T/n),y=round((y1+.5)*T+(y2-y1)*i*T/n);
    if(i%18<9)box(x,y,2,2,p[6]);box(x-9+rd(18),y-9+rd(18),rd(3)+1,1,p[9])
   }
  }
  for(let y=-5;y<NY+6;y++)for(let x=-8;x<NX+8;x++){
   let u=(x+.5)*T,v=(y+.5)*T,k=key(x,y);
   if(blocked.has(k)||x<0||y<0||x>=NX||y>=NY){
    rock(u-7,v+rd(6),10+rd(4),p);rock(u+6,v+7,8+rd(5),p);continue
   }
   if(roads.has(k)||safe.has(k))continue;
   const pick=rd(22);
   if(pick<3){rock(u,v,6,p,true);rock(u+7,v+3,4,p,true)}
   else if(pick===4){
    oval(u+2,v,6,2,shade);box(u-2,v-14,5,14,'#2b4940');box(u-1,v-14,2,12,'#78a34e');box(u-6,v-8,12,3,'#2b4940');box(u-7,v-11,3,6,'#527b46');box(u+4,v-14,3,9,'#527b46');box(u-2,v-15,3,2,red)
   }else if(pick===6){line(u,v,u+16,v+9,shade,3);tower(u,v,p[5])}
   else if(pick<10){for(let c=0;c<5;c++){let a=u-10+rd(21),b=v-9+rd(19);line(a,b,a-3+rd(7),b-3-rd(3),p[4]);box(a,b,4,1,p[3])}}
   else if(pick===11){plate(u-9,v-6,18,9,foePal);for(let k=0;k<4;k++)box(u-7+k*4,v-5,2,6,p[5]);box(u-9,v+3,20,2,shade)}
  }
 });
}
function pxText(txt,x,y,size,col=cream){
 g.textAlign='center';g.font='900 '+size+'px sans-serif';g.fillStyle=ink;g.fillText(txt,x+1,y+1);g.fillStyle=col;g.fillText(txt,x,y)
}
function beacon(x,y,col,star){
 let h=round(Math.sin(now/220)*2);y+=h;
 box(x-6,y-6,13,10,ink);pl(ink,x-5,y+3,x+6,y+3,x,y+9);box(x-5,y-5,11,8,col);
 if(star){box(x-1,y-4,3,4,ink);box(x-1,y+1,3,1,ink)}
 else{box(x-1,y-4,3,6,ink);box(x-3,y-2,7,2,ink)}
}
function drawPlayer(x,y,walking,face){
 oval(x,y+1,15,4,shade);
 if(face===0||face===2){
  local(x,y-7,1,()=>{
   for(let a of [-13,6]){box(a,-12,8,23,ink);for(let j=0;j<7;j++)box(a+1,j*3-11+(walking?floor(now/80)%2:0),6,2,metal)}
   plate(-9,-11,18,21,playerPal);box(-8,-9,3,17,cream);plate(-7,-7,14,12,playerPal);
   box(-3,-5,6,6,ink);box(-2,-4,4,3,metal);let v=face===0?-20:0;
   box(-2,v,5,20,ink);box(-1,v,2,19,light);plate(-3,face===0?-20:16,6,4,darkPal);
   box(6,face===0?-10:8,3,2,green);box(-8,face===0?-10:8,3,2,green)
  })
 }else local(x-2,y,.55,()=>tank(walking,false,false,S.gun),face===3)
}
function drawField(){
 let dx=hero.x*T+T/2,dy=hero.y*T+T/2;
 camX=round(dx-W/2);camY=round(dy-H*.54);
 g.drawImage(terrain,-12*T-camX,-8*T-camY);
 for(let j=0;j<route.length;j++){
  let a=route[j];box((a.x+.5)*T-camX-2,(a.y+.5)*T-camY-2,5,5,ink);box((a.x+.5)*T-camX-1,(a.y+.5)*T-camY-1,3,3,green)
 }
 let target=objective();
 for(const q of things){
  let x=(q.x+.5)*T-camX,y=(q.y+.5)*T-camY+6,used=done(q);
  if(x<-50||x>W+50||y<-40||y>H+62)continue;
  if(q.t==='town'){home(x,y,S.z);beacon(x,y-57,green,false)}
  else if(q.t==='box'||q.t==='vault'){cache(x,y,q.t,used);if(!used)box(x-2,y-17+round(Math.sin(now/200)*2)-(q.t==='vault'?11:0),5,2,cream)}
  else if(!used){
   oval(x,y+1,16,4,shade);local(x,y,q.t==='boss'?.65:.43,()=>bot(q.k,q.t==='boss'),true);
   if(q.t==='boss')beacon(x,y-47,red,true);else{box(x-8,y-29,16,4,ink);box(x-7,y-28,14,2,red)}
  }else{box(x-6,y-4,12,5,metal);box(x-4,y-4,6,3,ink)}
 }
 let x=round(dx-camX),y=round(dy-camY)+6;
 if(!S.ride)drawPlayer((S.tx+.5)*T-camX,(S.ty+.5)*T-camY+6,false,S.tf);
 oval(x,y,19,6,'#ffefae4a');
 if(S.ride)drawPlayer(x,y,!!moving,S.face);else local(x,y,1,()=>pilot(!!moving),S.face===3);
 box(x-1,y-34,3,3,ink);pl(cream,x-5,y-36,x+5,y-36,x,y-31);
 if(target){
  let tx=(target.x+.5)*T-camX,ty=(target.y+.5)*T-camY;
  if(tx<24||ty<42||tx>W-24||ty>H-30){
   let a=Math.atan2(ty-y,tx-x);local(x+Math.cos(a)*47,y+Math.sin(a)*41,1,()=>{
    g.rotate(a);pl(ink,10,0,-6,-8,-3,0,-6,8);pl(gold,7,0,-4,-6,-1,0,-4,6)
   })
  }
 }
 for(let j=0;j<27;j++){let a=((j*79+now*.035)%W),b=(j*247%H);box(a,b,3+j%12,1,'#fff0ba40')}
}

function renderMap(){
 let a=$('map');if(!a)return;
 let prev=g;g=a.getContext('2d');g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=true;
 g.drawImage(terrain,12*T,8*T,NX*T,NY*T,0,0,600,360);box(0,0,600,360,'#15122565');
 for(let q of things){if(done(q))continue;let x=q.x*20+10,y=q.y*20+10;oval(x,y,15,15,ink);pxText({town:'镇',box:'箱',boss:'赏',mob:'敌',vault:'堡'}[q.t],x,y+7,21,q.t==='town'?green:q.t==='mob'||q.t==='boss'?'#ff8061':gold)}
 if(!S.ride){let x=S.tx*20+10,y=S.ty*20+10;oval(x,y,14,14,ink);pxText('车',x,y+7,20,green)}
 let x=S.x*20+10,y=S.y*20+10;oval(x,y,7,7,ink);oval(x,y,6,6,'#84fff4');oval(x,y,3,3,'#12839b');g=prev
}
