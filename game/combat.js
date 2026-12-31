'use strict';
// The simulation always uses a 450 x 206 playfield. Only the viewport changes with orientation.
const enemyQ=()=>things.find(q=>q.id===S.b.id);
const cos=Math.cos,sin=Math.sin,atan=Math.atan2,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let arena=null,arenaKey='',particles=[],labels=[],shake=0,previousFrame=0,lastSave=0,hudTime=0;
const drive={x:0,y:0,finger:null,trigger:null,keys:new Set()};
function enemyStats(q){
 const boss=q.t==='boss',z=S.z,hp=boss?[510,890,1400][z]:[152,174,201][q.k]+z*92;
 return {id:q.id,rt:1,boss,k:q.k,hp,max:hp,atk:boss?[14,19,24][z]:8+q.k*2+z*3,
  gold:boss?zones[z].reward:55+z*26+q.k*10,t:0,
  p:{x:110,y:109,a:0,aim:0,vx:0,vy:0,inv:0,cd:0,rush:0,fix:0,flash:0},
  e:{x:331,y:99,a:PI,vx:0,vy:0,next:.8,skill:boss?2.3:3.1,wind:0,charge:0,flash:0},
  shots:[],marks:[],reload:0,cannon:0,gun:0}
}
function zeroDrive(){
 drive.x=drive.y=0;drive.finger=drive.trigger=null;drive.keys.clear();
 if($('stick'))$('stick').style.transform='none';if($('trigger'))$('trigger').classList.remove('firing')
}
function battle(restore=false){
 let b=S.b;
 if(!b.rt){
  const updated=enemyStats(enemyQ());
  updated.hp=clamp(Math.ceil(updated.max*b.hp/b.max),1,updated.max);
  S.b=b=updated
 }
 mode='battle';lock=false;moving=null;closePanel();clearMotion();zeroDrive();hideToast();
 $('title').hidden=true;particles=[];labels=[];shake=previousFrame=lastSave=hudTime=0;
 const hpbar=(id,label,red)=>'<div id="'+id+'" class="combat-meter '+(red?'hostile':'')+'"><div>'+label+'<b></b></div><div class="track"><i></i></div></div>';
 ui.innerHTML='<div id="combat">'+hpbar('armorBar','我方装甲',false)+hpbar('foeBar',pointName(enemyQ()),true)+
 '<div id="ammo">'+ico('shell')+'<b></b><div></div></div>'+square('pause','暂停','pause')+
 '<button id="fix" data-act="fix" class="repair">'+ico('heal')+'<span></span></button><div id="alert"></div>'+
 '<div id="joy" role="group" aria-label="战车摇杆"><i></i><i></i><i></i><i></i><div id="stick"></div></div>'+
 '<button id="burst" class="round" data-act="boost">'+ico('boost')+'<span>冲刺</span></button>'+
 '<button id="trigger" class="round" aria-label="按住开火">'+ico('goal')+'<strong>开火</strong><small>按住连射</small></button></div>';
 bindCombat();hud();drawBattle();save();
 if(restore)pauseFight()
}
function bindCombat(){
 const pad=$('joy'),fire=$('trigger');
 function steer(e){
  if(e.pointerId!==drive.finger)return;
  const r=pad.getBoundingClientRect();let x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  if(portrait)[x,y]=[y,-x];
  const mag=Math.hypot(x,y),radius=r.width*.28,k=mag<radius*.13?0:1/Math.max(radius,mag);
  drive.x=x*k;drive.y=y*k;
  $('stick').style.transform='translate('+drive.x*radius+'px,'+drive.y*radius+'px)'
 }
 pad.onpointerdown=e=>{if(panel||lock||drive.finger!==null)return;drive.finger=e.pointerId;pad.setPointerCapture(e.pointerId);steer(e);audioOn()};
 pad.onpointermove=steer;
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(e.pointerId!==drive.finger)return;
  drive.finger=null;drive.x=drive.y=0;$('stick').style.transform='none'
 };
 fire.onpointerdown=e=>{
  if(panel||lock||drive.trigger!==null)return;
  drive.trigger=e.pointerId;fire.setPointerCapture(e.pointerId);fire.classList.add('firing');audioOn();shoot(S.b)
 };
 fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=e=>{
  if(e.pointerId===drive.trigger){drive.trigger=null;fire.classList.remove('firing')}
 };
 // Pointer-down allows a third finger to dash while holding the other two controls.
 for(const [id,fn] of [['burst',boost],['fix',repairNow]]){
  const el=$(id);el.onpointerdown=e=>{if(panel||lock)return;e.preventDefault();fn()}
 }
}
function combatKey(e){
 if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'].includes(e.key))e.preventDefault();
 if(e.type==='keyup'){drive.keys.delete(e.key);return}
 if(e.repeat||lock)return;
 if(e.key==='Escape'||e.key==='p'){if(panel==='pause')resumeFight();else pauseFight();return}
 if(panel)return;
 drive.keys.add(e.key);
 if(e.key===' '){audioOn();shoot(S.b)}
 if(e.key==='Shift'||e.key==='q')boost();
 if(e.key==='r')repairNow()
}
function pauseFight(){
 if(mode!=='battle'||panel||lock)return;zeroDrive();save();
 popup('pause','作战暂停　 /　'+zones[S.z].area,pointName(enemyQ()),
 '<p>摇杆控制方向，按住开火会自动瞄准、连射和装填。点冲刺可短暂避开伤害。维修包能恢复 55% 装甲。</p><p>撤退后敌人会重置。返回标题可以稍后继续本场战斗。</p>',
 btn('flee','撤退','back')+btn('title','回标题','home')+btn('resume','继续','play','primary'),false)
}
function resumeFight(){
 if(panel!=='pause')return;
 closePanel();zeroDrive();previousFrame=0;S.b.p.inv=Math.max(S.b.p.inv,.45);audioOn()
}
function quitFight(){
 zeroDrive();S.b=null;save();field();toast('已撤离战场。下次遭遇时目标恢复装甲。')
}
function vector(){
 const key=k=>drive.keys.has(k)?1:0;
 let x=drive.x+key('d')+key('ArrowRight')-key('a')-key('ArrowLeft');
 let y=drive.y+key('s')+key('ArrowDown')-key('w')-key('ArrowUp'),n=Math.max(1,Math.hypot(x,y));
 return [x/n,y/n]
}
function boost(){
 if(mode!=='battle'||panel||lock)return;
 const b=S.b,p=b.p;if(p.cd>0)return;
 let [x,y]=vector();
 if(Math.hypot(x,y)<.1){
  const v=atan(b.e.y-p.y,b.e.x-p.x)+PI/2;
  x=cos(v);y=sin(v);
  if((y>0&&p.y>117)||(y<0&&p.y<=117)){x=-x;y=-y}
 }
 p.da=atan(y,x);p.rush=.195;p.cd=2.6;p.inv=.34;sfx('guard');hud()
}
function repairNow(){
 if(mode!=='battle'||panel||lock)return;
 const p=S.b.p;if(!S.kits||p.fix>0||S.hp===maxHp())return;
 const n=Math.min(maxHp()-S.hp,Math.ceil(maxHp()*.55));
 S.kits--;S.hp+=n;p.fix=4;burst(p.x,p.y,green,13);label(p,'+'+n,green);sfx('win');save();hud()
}
function hud(){
 const b=S.b;if(!b||mode!=='battle')return;
 function meter(id,n,max){
  const el=$(id);el.querySelector('b').textContent=n+' / '+max;el.querySelector('i').style.width=100*n/max+'%'
 }
 meter('armorBar',S.hp,maxHp());meter('foeBar',b.hp,b.max);
 $('armorBar').classList.toggle('critical',S.hp<=maxHp()*.28);
 $('ammo').querySelector('b').textContent='主炮 '+S.ammo+'/'+maxAmmo();
 $('ammo').querySelector('div').style.width=(S.ammo===maxAmmo()?100:b.reload/1.85*100)+'%';
 $('burst').querySelector('span').textContent=b.p.cd>0?b.p.cd.toFixed(1)+'s':'冲刺';
 $('burst').classList.toggle('cool',b.p.cd>0);
 $('fix').disabled=!S.kits||S.hp>=maxHp()||b.p.fix>0;
 $('fix').querySelector('span').textContent=b.p.fix>0?b.p.fix.toFixed(1)+'s':'维修 ×'+S.kits;
 const alarm=b.e.wind>0||b.marks.length>0;
 const msg=alarm?'⚠ '+bigMoves[b.k]+'　快闪避':b.t<2.5?'移动躲避　·　按住开火':S.ammo===0?'机枪连射　·　主炮装填中':'';
 $('alert').classList.toggle('warn',alarm);$('alert').hidden=!msg;$('alert').textContent=msg
}
function label(a,msg,c){labels.push({x:a.x,y:a.y-12,msg,c,t:.57})}
function burst(x,y,c,count){
 for(let i=0;i<count;i++){
  let a=Math.random()*PI*2,s=18+Math.random()*46;
  particles.push({x,y,vx:cos(a)*s,vy:sin(a)*s,c:i%4?c:cream,t:.14+Math.random()*.27,w:1+floor(Math.random()*3)})
 }
}
function projectile(b,us,origin,angle,speed,damage,radius){
 const size=us?13:b.boss?14:10;
 b.shots.push({us,x:origin.x+cos(angle)*size,y:origin.y+sin(angle)*size,vx:cos(angle)*speed,vy:sin(angle)*speed,r:radius,d:damage,t:4})
}
function shoot(b){
 if(b.gun>0||lock)return;
 const p=b.p,e=b.e;
 const time=dist(p,e)/400,a=atan(e.y-p.y+e.vy*time*.9,e.x-p.x+e.vx*time*.9);
 p.aim=a;
 const big=b.cannon<=0&&S.ammo>0;
 if(big){S.ammo--;b.cannon=.81;sfx('boom')}
 else if(b.gunIndex%3===0)sfx('tap');
 b.gunIndex=(b.gunIndex||0)+1;b.gun=.15;
 projectile(b,true,p,a,400,big?power():Math.max(3,round(power()*.128)),big?2.8:1.3);
 p.muzzle=big?.11:.045;p.kick=big?.13:0;
 if(big)burst(p.x+cos(a)*18,p.y+sin(a)*18,gold,4)
}
function hurt(b,n){
 const p=b.p;if(p.inv>0||!S.hp)return;
 p.inv=.42;p.flash=.16;S.hp=Math.max(0,S.hp-n);shake=2.4;burst(p.x,p.y,red,8);label(p,'−'+n,'#ff9984');sfx('hit')
}
function inside(a,r){
 a.y=clamp(a.y,38+r,198-r);
 const edge=Math.max(0,a.y-100)*1.06;
 a.x=clamp(a.x,18+r+edge,432-r-edge*1.29);
}
function chase(b,dt){
 const {e,p,k,boss}=b,hot=boss&&b.hp<=b.max*.45;
 const a=atan(p.y-e.y,p.x-e.x),d=dist(p,e),step=hot?1.2:1;
 let strafe=sin(b.t*1.75+1)>0?1:-1;
 const speed=([47,53,32][k]+S.z*3)*step;
 const range=[60,116,125][k],forward=clamp((d-range)/46,-.57,1);
 let vx=cos(a)*forward-sin(a)*strafe*.66,vy=sin(a)*forward+cos(a)*strafe*.66;
 if(e.y<67&&vy<0)vy=.6;if(e.y>158&&vy>0)vy=-.6;
 e.next-=dt;e.skill-=dt;
 if(e.charge>0){
  e.charge-=dt;e.a=e.dir;e.vx=cos(e.dir)*231;e.vy=sin(e.dir)*231
 }else if(e.wind>0){
  e.wind-=dt;e.vx=e.vy=0;e.a=e.dir;
  if(e.wind<=0){
   if(k===0){e.charge=.59}
   if(k===2){
    for(let j=-2;j<=2;j++)projectile(b,false,e,e.dir+j*.11,148,b.atk+6,3.1);
    e.kick=.15;sfx('boom')
   }
  }
 }else{
  e.vx+=(vx*speed-e.vx)*Math.min(1,dt*6);e.vy+=(vy*speed-e.vy)*Math.min(1,dt*6);e.a=a;
  if(e.skill<=0){
   e.skill=(boss?3.85:5.2)/step;e.next=1.32;e.dir=a;
   if(k===1){
    for(let i=0;i<(boss?5:2);i++){
     let c=i*PI/2;
     let m={x:p.x+(i?cos(c)*38:0),y:p.y+(i?sin(c)*38:0),r:boss?23:19,t:.94+i*.085};
     inside(m,2);b.marks.push(m)
    }
   }else e.wind=boss?.72:.96;
   sfx('guard')
  }else if(e.next<=0){
   const n=boss?(hot?5:3):1;
   for(let j=0;j<n;j++)projectile(b,false,e,a+(j-(n-1)/2)*.26,([101,117,129][k]+S.z*7)*step,b.atk,k===2?3:2.35);
   e.kick=.12;e.next=(boss?.88:1.22)/step
  }
 }
 e.x+=e.vx*dt;e.y+=e.vy*dt;inside(e,boss?16:12);
 const gap=boss?24:19,sep=dist(e,p);
 if(sep<gap){
  let n=atan(p.y-e.y,p.x-e.x);
  if(e.charge>0)hurt(b,b.atk*2);
  if(p.rush<=0){
   e.x-=cos(n)*(gap-sep)*.55;e.y-=sin(n)*(gap-sep)*.55;
   p.x+=cos(n)*(gap-sep)*.45;p.y+=sin(n)*(gap-sep)*.45;inside(p,10);inside(e,boss?16:12)
  }
 }
}

function animateEffects(dt){
 for(let f of particles){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt}
 for(let f of labels){f.t-=dt;f.y-=dt*20}
 particles=particles.filter(f=>f.t>0);labels=labels.filter(f=>f.t>0);shake=Math.max(0,shake-dt*15)
}
function simulate(dt){
 let b=S.b,p=b.p,e=b.e;b.t+=dt;
 animateEffects(dt);
 if(lock){
  b.over-=dt;
  if(b.over<0){zeroDrive();finishFight(b.hp<=0)}
  return
 }
 for(let k of ['inv','cd','rush','fix','flash','muzzle','kick'])p[k]=Math.max(0,(p[k]||0)-dt);
 for(let k of ['kick','flash'])e[k]=Math.max(0,(e[k]||0)-dt);
 b.cannon-=dt;b.gun-=dt;
 if(S.ammo<maxAmmo()){
  b.reload+=dt;if(b.reload>=1.85){b.reload-=1.85;S.ammo++}
 }else b.reload=0;
 const [dx,dy]=vector(),dash=p.rush>0;
 const tx=dash?cos(p.da)*303:dx*82,ty=dash?sin(p.da)*303:dy*82;
 if(dash){p.vx=tx;p.vy=ty}
 else{let f=Math.min(1,dt*17);p.vx+=(tx-p.vx)*f;p.vy+=(ty-p.vy)*f}
 p.x+=p.vx*dt;p.y+=p.vy*dt;inside(p,10);
 if(Math.hypot(p.vx,p.vy)>6){
  let theta=atan(p.vy,p.vx)-p.a;p.a+=atan(sin(theta),cos(theta))*Math.min(1,dt*19);
  if(p.rush||floor(b.t*25)!==floor((b.t-dt)*25)){
   let a=p.a+PI;particles.push({x:p.x+cos(a)*12,y:p.y+sin(a)*12,vx:cos(a)*21,vy:sin(a)*21,c:dash?green:'#ebc78c99',w:dash?4:2,t:.24})
  }
 }
 chase(b,dt);p.aim=atan(e.y-p.y,e.x-p.x);
 if(drive.trigger!==null||drive.keys.has(' '))shoot(b);
 for(let m of b.marks){
  m.t-=dt;if(m.t<=0){burst(m.x,m.y,red,17);if(dist(m,p)<m.r+4)hurt(b,b.atk*2)}
 }
 b.marks=b.marks.filter(m=>m.t>0);
 for(let s of b.shots){
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.t-=dt;
  const hit=s.us?e:p,rad=s.us?(b.boss?14:10):8;
  if(dist(s,hit)<=rad+s.r){
   s.t=0;
   if(s.us){
    b.hp=Math.max(0,b.hp-s.d);e.flash=.07;
    burst(s.x,s.y,s.r>2?gold:green,s.r>2?13:3);
    if(s.r>2){label(e,'−'+s.d,cream);shake=1.15}
   }else hurt(b,s.d)
  }
 }
 b.shots=b.shots.filter(s=>s.t>0&&s.x>0&&s.x<450&&s.y>26&&s.y<205);
 if(!b.hp||!S.hp){
  // Both destroyed on the same frame counts as a win with one point of armor.
  if(!b.hp)S.hp=Math.max(S.hp,1);
  lock=true;b.over=.54;let f=b.hp?b.p:b.e;burst(f.x,f.y,red,42);burst(f.x,f.y,gold,27);
  b.shots=[];b.marks=[];shake=4;sfx('boom');zeroDrive();hud()
 }
}
function advance(t){
 let gap=previousFrame?Math.min(.09,Math.max(0,(t-previousFrame)/1000)):0;
 previousFrame=t;if(panel||mode!=='battle')return;
 while(gap>0&&mode==='battle'){let dt=Math.min(1/90,gap);simulate(dt);gap-=dt}
 if(mode!=='battle')return;
 if(t-hudTime>=66){hud();hudTime=t}
 if(t-lastSave>1100&&!lock){save();lastSave=t}
 drawBattle()
}
function floorArt(z){
 arenaKey=[W,H,z].join();const p=landscapes[z],r=rng(671+18*z),rand=n=>floor(n*r()),ox=round((W-450)/2),oy=round((H-206)/2);
 arena=surface(W,H,()=>{
  // A salvaged road sealed off with steel barriers.
  box(0,0,W,H,p[5]);g.translate(ox,oy);
  for(let j=0;j<370;j++){
   let x=rand(W+60)-ox-30,y=rand(H+40)-oy-20;
   if(x>40&&x<408&&y>42&&y<184)continue;
   rock(x,y,7+rand(13),p)
  }
  for(let i=-2;i<13;i++){let x=i*43;plate(x,rand(15)-5,32,34,darkPal);for(let j=0;j<5;j++)box(x+3+5*j,12,3,12,metal)}
  for(let x of [14,36,404,429])for(let y of [152,178,201]){plate(x-13,y-10,24,19,foePal);for(let i=0;i<5;i++)box(x-10+4*i,y-7,2,13,p[5])}
  box(-ox,-oy,W,H,'#0c14258c');
  const outer=[[18,36],[432,36],[432,100],[299,199],[122,199],[18,100]];
  const bands=[['#101723',13],['#526169',9],['#1f2931',6],['#eab052',2]];
  for(let [c,w] of bands){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let [x,y] of outer)g.lineTo(x,y);g.closePath();g.stroke()
  }
  for(let j=0;j<outer.length;j++){
   let [x,y]=outer[j],[a,b]=outer[(j+1)%outer.length],n=round(Math.hypot(a-x,b-y)/12);
   for(let i=0;i<n;i++)box(x+(a-x)*i/n-1,y+(b-y)*i/n-2,3,4,ink)
  }
  g.save();g.beginPath();for(let [x,y] of outer)g.lineTo(x,y);g.closePath();g.clip();
  box(14,33,422,170,p[1]);
  for(let i=0;i<460;i++)oval(rand(440),rand(208),5+rand(20),2+rand(5),r()>.48?p[0]:p[1]);
  for(let j=0;j<1450;j++)box(rand(450),rand(206),1+rand(4),1,j%3===0?p[3]:p[2]);
  g.save();g.translate(225,111);g.rotate([-.13,.16,-.19][z]);
  box(-240,-22,480,44,p[3]);box(-240,-19,480,38,p[8]);
  for(let j=0;j<920;j++)box(rand(460)-230,rand(40)-20,rand(7)+1,1,r()<.4?p[9]+'99':p[5]+'66');
  for(let y of [-16,15])box(-235,y,470,1,p[9]);
  for(let j=-220;j<222;j+=17)box(j,-1,10,2,'#edbe70bf');
  for(let x of [-141,124])for(let n=0;n<3;n++){
   let u=x+n*7;pl('#eed89777',u,-9,u+4,-9,u+10,-2,u+4,6,u,6,u+6,-2)
  }
  g.restore();
  // Faded tire arcs and old blast marks.
  for(let j=0;j<10;j++){
   let x=rand(405)+20,y=rand(123)+48;
   for(let i=0;i<4;i++)oval(x+rand(8)-4,y+rand(6)-3,4+rand(6),2+rand(4),'#34233426');
   for(let i=0;i<6;i++)box(x+rand(23)-12,y+rand(14)-7,2,1,p[4])
  }
  for(let j=0;j<6;j++){
   let x=rand(340)+50,y=rand(144)+35,a=r()*6.28;
   for(let i=0;i<55;i++,a+=.017){
    for(let sign of [-5,5])box(x+cos(a+PI/2)*sign,y+sin(a+PI/2)*sign,2,2,'#141c2e3d');x+=cos(a)*2.8;y+=sin(a)*2.8
   }
  }
  box(0,0,450,206,'#191a342c');g.restore();
  for(let x of [22,85,160,290,368,426]){
   box(x-5,29,11,7,ink);box(x-3,30,7,3,'#ff7954');box(x-2,30,5,1,cream)
  }
  for(let i=0;i<4;i++){
   const y=115+i*18;
   for(let x of [20+(y-100)*1.05,432-(y-100)*1.34]){
    box(x-3,y-3,6,6,ink);box(x-2,y-2,4,4,gold)
   }
  }
 })
}
function rotateAt(x,y,a,zoom,fn){
 g.save();g.translate(round(x),round(y));g.rotate(a);g.scale(zoom,zoom);fn();g.restore()
}
function drawHull(w,foe,big){
 const skin=foe?foePal:playerPal,shine=foe?'#ff5a43':'#88ffed',s=big?1.42:1;
 const moving=Math.hypot(w.vx,w.vy)>5;
 rotateAt(w.x,w.y,w.a,s,()=>{
  for(let y of [-11,6]){
   box(-13,y,26,6,ink);box(-11,y+1,22,4,metal);
   for(let i=-11;i<10;i+=4)box(i+(moving?floor(now/65)%3:0),y+1,2,4,'#192738');
   box(-9,y+1,17,3,skin[0]);box(-8,y+1,16,1,skin[1]);box(5,y+1,2,3,cream);
   box(-12,y+1,2,3,red);box(10,y+1,2,3,shine)
  }
  plate(-12,-6,24,13,skin);box(-11,-5,5,11,metal);for(let y=-4;y<=4;y+=3)box(-11,y,4,2,ink);
  box(8,-6,2,13,cream);box(11,-5,2,11,skin[2]);
  if(!foe)pl('#c32c29',-10,-7,-21,-10,-18,-7,-21,-4,-10,-5)
 });
 rotateAt(w.x,w.y,w.aim===undefined?w.a:w.aim,s,()=>{
  let len=foe?19:19+Math.min(3,S.gun),kick=w.kick>0?2:0;
  for(let y of big?[-3,3]:[0]){
   box(4,y-2,len-4-kick,5,ink);box(5,y-1,len-6-kick,2,light);box(len-3-kick,y-2,3,5,metal)
  }
  plate(-7,-6,14,13,skin);box(-6,-5,2,11,cream);oval(0,0,4,4,ink);oval(0,0,3,3,skin[2]);box(-2,-2,4,2,skin[1]);box(4,-2,2,5,shine);
  if(w.muzzle>0){pl(gold,len-2,-2,len+8,-4,len+4,0,len+9,3,len-2,2);box(len,0,7,1,cream)}
 })
}

function drawDrone(e,b){
 const skin=b.boss?foePal:darkPal;
 rotateAt(e.x,e.y,e.a,b.boss?1.38:1,()=>{
  for(let y of [-13,13]){
   box(-5,Math.min(0,y),10,14,ink);box(-4,Math.min(0,y),6,14,metal);
   plate(-7,y-4,15,8,skin);oval(0,y,6,6,ink);oval(0,y,5,5,metal);
   rotateAt(0,y,now*.035,1,()=>{box(-7,-1,14,2,light);box(-1,-7,2,14,light)});
   oval(0,y,2,2,ink);box(-10,y-1,3,3,green)
  }
  plate(-11,-6,22,12,skin);plate(-6,-4,14,8,darkPal);
  box(3,-4,5,8,ink);box(5,-3,2,6,red);box(5,-1,2,2,cream)
 })
}
function drawScorpion(e,b){
 const shell=b.boss?foePal:darkPal;
 rotateAt(e.x,e.y,e.a,b.boss?1.2:.88,()=>{
  for(let side of [-1,1]){
   let k=round(sin(now*.02)*1.5);
   for(let i=0;i<3;i++){
    let x=-10+i*6,u=x+(i%2?k:-k);
    line(x,3*side,u,13*side,ink,3);line(u,13*side,u+4,14*side,metal,2);box(u,10*side,3,3,shell[1])
   }
   line(6,3*side,12,11*side,ink,4);plate(10,side*11-3,7,7,shell);
   pl(ink,16,side*7,24,side*7,19,side*11,22,side*16,15,side*15);
   pl(red,16,side*8,21,side*8,18,side*11,20,side*14,16,side*14)
  }
  plate(-11,-6,20,13,shell);plate(-7,-8,12,17,shell);plate(6,-5,6,10,darkPal);
  for(let y of [-3,2])box(9,y,4,2,'#ff5528');
  for(let i=0;i<4;i++)plate(-13-i*3,round(sin(now*.006+i*.55)*i)-2,4,5,darkPal);
  pl(gold,-22,0,-28,-5,-26,1,-28,5)
 })
}
function ring(x,y,r,c,width=1,dash=[]){
 g.save();g.beginPath();g.arc(x,y,r,0,PI*2);g.strokeStyle=c;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.restore()
}
function drawBattle(){
 const b=S.b;if(!b)return;
 if(arenaKey!==[W,H,S.z].join())floorArt(S.z);
 const p=b.p,e=b.e;
 g.save();if(shake>0)g.translate(round(shake*cos(now*.12)),round(shake*sin(now*.11)));
 g.drawImage(arena,0,0);g.translate(round((W-450)/2),round((H-206)/2));
 if(e.wind>0){
  rotateAt(e.x,e.y,e.dir,1,()=>{
   let w=b.k===2?45:14;
   pl('#e4202f69',0,-10,205,-w,205,w,0,10);
   for(let side of [-1,1])line(0,10*side,205,w*side,'#ff5438');
   for(let i=0;i<196;i+=10)box(i,0,5,1,cream)
  })
 }
 for(let m of b.marks){
  oval(m.x,m.y,m.r,m.r,'#ff382e55');ring(m.x,m.y,m.r,'#ffc59b',1.6);ring(m.x,m.y,m.r*clamp(m.t,0,1),red,2);
  box(m.x-5,m.y,10,1,cream);box(m.x,m.y-5,1,10,cream)
 }
 if(!lock){
  const a=atan(e.y-p.y,e.x-p.x);
  for(let i=25+(b.t*32)%8;i<dist(e,p)-20;i+=8)box(p.x+i*cos(a),p.y+i*sin(a),2,1,'#abffe4bc')
 }
 if(S.hp){
  oval(p.x+2,p.y+4,16,11,'#17173177');
  ring(p.x,p.y,17,p.inv>0?'#dbfffb':'#64ffdc',p.inv>0?2:1,[7,4]);drawHull(p,false,false);
  if(p.flash>0)oval(p.x,p.y,11,11,'#ff714f88')
 }
 if(b.hp){
  let size=b.boss?24:18;
  oval(e.x+2,e.y+(b.k===1?8:4),size-2,size-6,'#1c162681');
  if(b.k===0)drawScorpion(e,b);else if(b.k===1)drawDrone(e,b);else drawHull(e,true,b.boss);
  for(let i of [-1,1])for(let j of [-1,1]){
   let x=e.x+size*i,y=e.y+size*j;
   line(x,y,x-i*6,y,'#ffe1bc');line(x,y,x,y-j*6,'#ffe1bc');box(x-1,y-1,3,3,red)
  }
  if(e.flash>0)oval(e.x,e.y,10,10,'#fff1b977')
 }
 for(let s of b.shots){
  let x=s.x,y=s.y,a=atan(s.vy,s.vx);
  if(s.us){
   const big=s.r>2;
   line(x,y,x-cos(a)*11,y-sin(a)*11,big?gold:green,big?3:1);
   oval(x,y,big?2:1,big?2:1,cream)
  }else{
   line(x,y,x-cos(a)*8,y-sin(a)*8,'#ff3c2799',3);
   oval(x,y,5,5,'#91172d9c');oval(x,y,4,4,'#e43128');oval(x,y,2,2,'#fff4c1')
  }
 }
 for(let f of particles)box(f.x,f.y,f.w,f.w,f.c);
 for(let f of labels)pxText(f.msg,f.x,Math.max(45,f.y),11,f.c);
 if(p.flash>.09)box(-10,-10,470,225,'#ff473220');g.restore()
}
