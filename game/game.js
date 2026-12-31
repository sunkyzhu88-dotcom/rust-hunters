'use strict';
const icons={
 pause:'M7 4h3v16H7zM15 4h3v16h-3z',boost:'M3 5l7 7-7 7M11 5l7 7-7 7',
 play:'M6 4l13 8-13 8z',sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6',
 menu:'M4 6h16M4 12h16M4 18h16',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 close:'M5 5l14 14M19 5L5 19',shell:'M8 18V8l4-6 4 6v10zM7 21h10M8 9h8',coin:'M6 4h12l4 8-4 8H6l-4-8zM15 9h-6v6h6v-3h-2',
 goal:'M2 12h6m8 0h6M12 2v6m0 8v6M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16',go:'M4 12h15M13 5l7 7-7 7',walk:'M14 3a2 2 0 1 0 .1 0M5 12l4-4h4l3 4h4M12 8l-1 6-5 7M11 14l5 2 1 5',
 tank:'M5 14h14a3 3 0 1 1 0 6H5a3 3 0 1 1 0-6M5 14V9h3l2-4h5l2 4v5M16 7h6M7 17h1m3 0h1m3 0h1',
 radar:'M13 3a9 9 0 1 0 8 9M13 7a5 5 0 1 0 4 5M12 12l8-8',tool:'M21 4l-5 5-2-2 4-5a6 6 0 0 0-8 7l-7 8a3 3 0 0 0 4 4l8-8a6 6 0 0 0 6-9z',
 shield:'M12 2l8 3v7q-1 6-8 10-7-4-8-10V5zM12 6v11',gun:'M3 8h15v5H9l-2 6H4l1-6H3zM18 10h4m-10 4v2h3v-2M6 5h6',
 heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',back:'M10 5L3 12l7 7M4 12h11q5 0 6 6',
 box:'M3 6h18v14H3zM3 11h18M10 10h4v4h-4zM6 6V3h12v3',home:'M2 10L12 3l10 7M5 9v12h14V9M10 21v-8h4v8',
 help:'M12 2a10 10 0 1 0 .1 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.3',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
function btn(id,name,ic='',cls='',disabled=false){return '<button data-act="'+id+'" class="'+cls+'" '+(disabled?'disabled ':'')+'>'+(ic?ico(ic):'')+name+'</button>'}
function square(id,label,ic){return '<button class="square" aria-label="'+label+'" data-act="'+id+'">'+ico(ic)+'</button>'}
const zones=[
 {area:'赤砂公路',town:'风灯镇',boss:'赤钳蝎王',reward:240,story:'镇上的最后一辆送水车被堵在东边。干掉盘踞在公路尽头的蝎王，让车队进城。',win:'车队重新上路了。第一罐清水留给了你，第二罐送往北面的盐湖。',road:[[2,10],[8,10],[12,6],[17,6],[21,10],[27,10]],mobs:[[8,9,0],[14,6,1],[20,9,2],[21,14,0]],boxes:[[6,10],[11,13],[19,5]],vault:[15,12]},
 {area:'雾盐盆地',town:'白塔港',boss:'风暴猎隼',reward:390,story:'盐湖上空的无人机劫走了整批电池。沿着旧堤坝找到母机，把白塔港的灯重新点亮。',win:'盐湖两岸的航标逐一点亮。母机残骸里，传出了一段来自熔炉城的求救信号。',road:[[3,5],[8,5],[8,12],[15,12],[20,7],[26,7]],mobs:[[7,6,1],[10,12,0],[16,10,2],[23,8,1]],boxes:[[5,4],[13,11],[20,5]],vault:[15,5]},
 {area:'暮火峡谷',town:'熔炉城',boss:'铁幕要塞',reward:680,story:'失控的移动要塞正朝居民区推进。打穿它的装甲，截断指挥信号，整条公路就能重新通车。',win:'最后一门炮沉寂了。清晨，三座城镇的第一班邮车穿过峡谷。你把旧悬赏单折好，塞进驾驶室。',road:[[3,13],[9,13],[14,8],[14,4],[20,4],[25,9],[27,9]],mobs:[[8,12,2],[14,9,1],[17,4,0],[22,7,2]],boxes:[[6,13],[13,5],[24,9]],vault:[20,11]}
];
const mobs=['废铁爬虫','巡逻飞翼','劫掠装甲车'],bigMoves=['突进冲撞','空袭轰炸','要塞齐射'];
const saveKey='rusthunters.save.v1';
let S=null,hasSave=false,muted=false,writable=true,mode='title',panel='',things=[],hero={},route=[],moving=null,held=-1,autoGoal=null,stickId=null,lock=false,soundCtx=null,timer=0,sticky='',drawAt=0;
const ui=$('ui'),overlay=$('overlay');
function fresh(){return {v:1,z:0,clear:false,finished:false,x:0,y:0,face:1,ride:true,tx:0,ty:0,tf:1,hp:120,ammo:5,cash:80,kits:2,gun:0,armor:0,cores:0,history:{},used:[],kills:0,b:null}}
const maxHp=()=>120+S.armor*32+S.cores*10,maxAmmo=()=>5+floor(S.gun/2),power=()=>32+S.gun*10+S.cores*3;
const done=q=>S.used.includes(q.id),near=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<=1;
const town=()=>things[0],boss=()=>things[1],tankPos=()=>({id:'ride',t:'ride',x:S.tx,y:S.ty}),objective=()=>!S.ride?tankPos():S.clear?town():needIntel()?findType('mob'):boss();
const scouts=()=>things.filter(q=>q.t==='mob'&&done(q)).length,quota=()=>S.z===0?1:2,needIntel=()=>scouts()<quota();
function mission(){
 if(!S.ride)return '找车';if(S.clear)return '返回 · '+zones[S.z].town;
 return needIntel()?'追踪巡逻队 '+scouts()+'/'+quota():'追踪 · '+zones[S.z].boss
}
const pointName=q=>({town:zones[S.z].town,boss:zones[S.z].boss,mob:mobs[q.k],box:'物资箱',vault:'旧地堡',ride:'战车'})[q.t];
function readSave(){
 try{let a=JSON.parse(localStorage.getItem(saveKey));muted=localStorage.getItem('rhMute')==='1';if(a&&a.v===1&&zones[a.z]&&Array.isArray(a.used)){S=a;hasSave=true}}
 catch(e){writable=false}
}
function save(){
 if(!S)return;
 hasSave=true;
 try{localStorage.setItem(saveKey,JSON.stringify(S));writable=true}
 catch(e){if(writable)toast('本机未允许存档，关闭页面后进度会丢失');writable=false}
}
function audioOn(){
 if(muted)return;
 try{if(!soundCtx)soundCtx=new(window.AudioContext||window.webkitAudioContext)();if(soundCtx.state==='suspended')soundCtx.resume()}catch(e){}
}
function sfx(t='tap'){
 if(!soundCtx||muted)return;
 try{let a=soundCtx,start=a.currentTime,gain=a.createGain(),o;
 let boom=t==='boom'||t==='hit';
 if(boom){
  let len=floor(a.sampleRate*.26),b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);
  for(let i=1;i<len;i++)d[i]=.7*d[i-1]+.3*(Math.random()*2-1);
  o=a.createBufferSource();o.buffer=b;o.playbackRate.value=t==='hit'?1.4:.73;
 }else{o=a.createOscillator();o.type='square';o.frequency.value=t==='win'?490:t==='guard'?240:670;o.frequency.exponentialRampToValueAtTime(t==='win'?1100:120,start+(t==='win'?.22:.07))}
 gain.gain.value=boom?.5:.036;gain.gain.exponentialRampToValueAtTime(.0001,start+(boom?.32:t==='win'?.3:.105));
 o.connect(gain);gain.connect(a.destination);o.start();o.stop(start+.36)}catch(e){}
}
function toast(txt,ms=2000){
 clearTimeout(timer);$('toast').textContent=txt;$('toast').classList.add('show');timer=setTimeout(()=>$('toast').classList.remove('show'),ms)
}
function hideToast(){clearTimeout(timer);$('toast').classList.remove('show')}
function clearMotion(){held=-1;stickId=null;route=[];autoGoal=null;if($('stick'))$('stick').style.transform='none'}
function popup(id,cap,title,content,actions='',canClose=true,wide=false){
 clearMotion();hideToast();panel=id;
 overlay.innerHTML='<div class="veil"><section role="dialog" aria-modal="true" class="panel '+(wide?'wide':'')+'">'+(canClose?square('close','关闭','close'):'')+'<div class="e-label">'+cap+'</div><h2>'+title+'</h2>'+content+(actions?'<div class="row">'+actions+'</div>':'')+'</section></div>'
}
function closePanel(){panel='';overlay.innerHTML='';if(mode==='field')refreshAction()}
function title(){
 closePanel();clearMotion();mode='title';ui.innerHTML='<div class="tools">'+square('sound','音效',muted?'mute':'sound')+square('full','全屏','full')+'</div>';$('title').hidden=false;
 $('startBtns').innerHTML=btn('start',hasSave?'继续旅程':'开始游戏','play','primary')+(hasSave?btn('new','新游戏'):btn('help','玩法','help'))
}
function newRun(){focusId=null;S=fresh();setup(true);save();field();brief()}
function setup(reset=false){
 const m=zones[S.z],start=m.road[0],end=m.road[m.road.length-1];things=[];
 function put(t,pos,k=0){things.push({id:t+things.length,t,x:pos[0],y:pos[1],k})}
 put('town',start);put('boss',end,S.z);for(let p of m.mobs)put('mob',p,p[2]);for(let p of m.boxes)put('box',p);put('vault',m.vault);
 if(reset){S.x=start[0]+1;S.y=start[1];S.ride=true;S.face=1;S.hp=maxHp();S.ammo=maxAmmo();let old=S.history[S.z];if(!old)S.kits=Math.max(2,S.kits);S.used=old?old.used:[];S.b=null;S.clear=!!(old&&old.clear)}
 hero={x:S.x,y:S.y};moving=null;clearMotion();makeTerrain()
}
function brief(){
 let z=zones[S.z];
 popup('brief','公路悬赏　 /　0'+(S.z+1)+'　·　'+z.area,z.boss+' <small>'+z.reward+' G</small>','<div class="banner"><canvas id="targetArt" width="108" height="76"></canvas><div>'+z.story+'</div></div><p>'+(S.z===0?'先击破 <strong>1 支巡逻队</strong> 获取蝎王线索。拖动摇杆或点地面移动，点上方<strong>追踪</strong>自动寻路。':'先击破 <strong>2 支巡逻队</strong> 获取线索。记得去车库升级主炮，地堡里还有能永久提升战力的核心。')+'</p>',btn('garage','去车库','tool')+btn('close','接下悬赏','goal','primary'),false);portraitBot(S.z,true);if(!writable)toast("当前仅保留本次进度，关闭页面后会丢失",4200)
}
function help(){
 popup('help','HUNTER MANUAL','猎人手册','<p><strong>行驶</strong>　拖摇杆或点地面移动。点右上角地图，再点标记可自动寻路。左上方显示装甲、炮弹和金币。</p><p><strong>探索</strong>　靠近物资箱搜集补给。停在地堡旁下车，徒步进入地堡取核心。点上方「找车」可以返回。</p><p><strong>交战</strong>　左手移动，右手按住开火，炮塔自动跟踪。红线或红圈出现时冲刺闪避。回镇可免费整备，击败首领后回镇前往下一区。</p>',btn('close','明白了','play','primary'),true,true)
}
function meter(label,n,max,enemy=false){
 return '<div class="meter"><div>'+label+'<span class="num">'+n+' / '+max+'</span></div><div class="track"><i style="width:'+clamp(100*n/max,0,100)+'%;background:'+(enemy?'#ff794b':n<=max*.28?'#ff6950':'#51dfbd')+'"></i></div></div>'
}
function readout(){return '<div class="readout">'+meter('装甲',S.hp,maxHp())+'<span class="stat">'+ico('shell')+S.ammo+'</span><span class="stat">'+ico('coin')+S.cash+'</span></div>'}
function field(){
 mode='field';closePanel();clearMotion();$('title').hidden=true;sticky='';
 ui.innerHTML=readout()+btn('track',mission(),'goal','goal')+
 '<div class="zone">0'+(S.z+1)+'　'+zones[S.z].area+'</div><div class="tools">'+square('map','地图','map')+square('menu','菜单','menu')+'</div>'+
 '<div id="joy"><i></i><i></i><i></i><i></i><div id="stick"></div></div>'+
 btn('ride',S.ride?'下车':'上车',S.ride?'walk':'tank','round')+'<button class="round" id="interact" data-act="interact"></button>';
 bindStick();refreshAction();drawField()
}
function options(){popup('menu','旅途记录　 /　0'+(S.z+1)+'　'+zones[S.z].area,'猎人菜单','<div class="banner">'+ico('tank')+' 已击破 '+S.kills+' 台　·　地堡核心 '+S.cores+' / 3　·　'+(writable?'本机自动存档':'无法存档')+'</div><div class="help">'+btn('sound',muted?'打开音效':'关闭音效',muted?'mute':'sound')+btn('help','猎人手册','help')+btn('rescue','拖车回镇','home')+btn('title','返回标题','back')+'</div>',btn('close','继续探索','play','primary'))}
function mapPanel(){
 let opts=[['track',!S.ride?'寻找战车':S.clear?'回镇整备':needIntel()?'巡逻线索':'悬赏目标','goal'],['town','返回城镇','home'],['vault','地堡核心','tank'],['box','最近物资','box'],['mob','寻找敌人','radar']];
 popup('map','导航　 /　点击地图上的标记或右侧目的地',zones[S.z].area,'<div class="mapbox"><canvas id="map" width="1200" height="720"></canvas><div>'+opts.map(([k,label,ic],j)=>btn('nav-'+k,label,ic,j?'':'primary',j>1&&!things.some(q=>q.t===k&&!done(q)))).join('')+'</div></div><p>青点是你的位置。地堡需下车进入，战车可在镇上免费整备。</p>','',true,true);renderMap()
}

const directions=[[0,-1],[1,0],[0,1],[-1,0]];
let focusId=null;
function nearby(){
 const qs=[...things];if(!S.ride)qs.push(tankPos());
 return qs.filter(q=>near(S,q)&&!done(q)).sort((a,b)=>rank(a)-rank(b))[0];
 function rank(q){return q.id===focusId?-1:['vault','boss','box','mob','town','ride'].indexOf(q.t)}
}
function refreshAction(){
 if(mode!=='field'||!$('interact'))return;
 let q=nearby(),k=q?q.t:'radar';
 if(k===sticky)return;sticky=k;
 let [icon,label]=({box:['box','搜集'],vault:['home','调查'],town:['home','进镇'],ride:['tank','上车'],boss:['goal','挑战'],mob:['goal','交战'],radar:['radar','雷达']})[k];
 $('interact').innerHTML=ico(icon)+label
}
function pass(x,y){
 return x>=0&&x<NX&&y>=0&&y<NY&&!blocked.has(key(x,y))&&!things.some(q=>q.x===x&&q.y===y&&!done(q))&&!(!S.ride&&S.tx===x&&S.ty===y)
}
function path(dest){
 const first={x:S.x,y:S.y},open=[first],seen=new Set([key(S.x,S.y)]);let found;
 for(let i=0;i<open.length;i++){
  let cell=open[i];if(dest.t?near(cell,dest):cell.x===dest.x&&cell.y===dest.y){found=cell;break}
  for(let [dx,dy] of directions){
   let x=cell.x+dx,y=cell.y+dy,k=key(x,y);if(seen.has(k)||!pass(x,y))continue;
   seen.add(k);open.push({x,y,parent:cell})
  }
 }
 if(!found)return null;let a=[];while(found.parent){a.unshift({x:found.x,y:found.y});found=found.parent}return a
}
function navigate(dest){
 closePanel();clearMotion();
 if(!dest){toast('区域已清理');return}
 let a=path(dest);if(!a){toast('前方有障碍，换个落脚点');return}
 route=a;autoGoal=dest.t?dest:null;focusId=dest.id||null;refreshAction();
 if(!a.length&&autoGoal)arrive();else if(autoGoal)toast('前往'+pointName(dest)+'　·　拖动摇杆可中止',1450)
}
function arrive(){
 let q=autoGoal;autoGoal=null;if(!q)return;
 focusId=q.id;refreshAction();
 if(q.t==='ride')toggle();else interact()
}
function findType(t){
 let d=q=>Math.hypot(q.x-S.x,q.y-S.y);
 return things.filter(q=>q.t===t&&!done(q)).sort((a,b)=>d(a)-d(b))[0]
}
function moveTo(x,y){
 S.face=x>S.x?1:x<S.x?3:y>S.y?2:0;
 if(!pass(x,y))return false;
 moving={x:S.x,y:S.y,t:now,d:S.ride?142:186};S.x=x;S.y=y;refreshAction();save();return true
}
function step(){
 if(moving){
  let m=moving,f=clamp((now-m.t)/m.d,0,1);
  hero.x=m.x+(S.x-m.x)*f;hero.y=m.y+(S.y-m.y)*f;if(f<1)return;
  moving=null;
 }
 if(panel)return;
 if(held>=0){let [dx,dy]=directions[held];moveTo(S.x+dx,S.y+dy);return}
 if(route.length){let n=route.shift();if(!moveTo(n.x,n.y))clearMotion()}
 else if(autoGoal)arrive()
}
function bindStick(){
 const joy=$('joy'),knob=$('stick');
 function update(e){
  if(e.pointerId!==stickId)return;
  let b=joy.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
  if(portrait)[dx,dy]=[dy,-dx];
  let r=Math.hypot(dx,dy),s=Math.min(1,39*U/(r||1));
  knob.style.transform='translate('+dx*s+'px,'+dy*s+'px)';
  held=r<8*U?-1:Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0
 }
 joy.onpointerdown=e=>{audioOn();clearMotion();focusId=null;stickId=e.pointerId;joy.setPointerCapture(e.pointerId);update(e);if(held>=0)moveKey()};
 joy.onpointermove=update;
 joy.onlostpointercapture=joy.onpointerup=joy.onpointercancel=e=>{if(e.pointerId===stickId)clearMotion()}
}
function toggle(){
 clearMotion();
 if(S.ride){
  let list=directions.map(([dx,dy])=>({x:S.x+dx,y:S.y+dy})).filter(n=>pass(n.x,n.y));
  if(!list.length){toast('周围没有空地');return}
  let q=things.find(a=>a.t==='vault'&&!done(a)&&near(S,a)),n=q?list.find(p=>near(p,q))||list[0]:list[0];
  S.tx=S.x;S.ty=S.y;S.tf=S.face;S.ride=false;S.x=n.x;S.y=n.y;hero={x:S.x,y:S.y};moving=null;
  toast('已下车　·　点上方「找车」可返回')
 }else{
  if(!near(S,tankPos())){navigate(tankPos());return}
  S.x=S.tx;S.y=S.ty;S.face=S.tf;S.ride=true;hero={x:S.x,y:S.y};moving=null;toast('已登车')
 }
 focusId=null;save();field()
}
function interact(){
 clearMotion();let q=nearby();if(!q){mapPanel();return}
 if(q.t==='town'){garage();return}
 if(q.t==='ride'){toggle();return}
 if(q.t==='box'){
  let g=45+20*S.z;S.cash+=g;S.ammo=Math.min(maxAmmo(),S.ammo+2);S.kits++;S.used.push(q.id);sfx('win');save();field();toast('物资箱　+'+g+' G　·　维修包 +1　·　补充炮弹');return
 }
 if(q.t==='vault'){
  if(S.ride){popup('vault','地下设施','入口太窄了','<p>战车开不进去。可以在入口旁下车，步行取出地堡中的动力核心。</p>',btn('close','稍后再来')+btn('enter','下车调查','walk','primary'));return}
  S.cores++;S.hp+=10;S.used.push(q.id);save();field();sfx('win');
  popup('loot','永久强化','找到动力核心','<p>战车装甲上限 <strong>+10</strong>，主炮伤害 <strong>+3</strong>。已收集 '+S.cores+' / 3 枚核心。</p>',btn('close','继续步行')+btn('mount','返回战车','tank','primary'));return
 }
 if(!S.ride){toast('步行无法迎战，请先上车');return}
 if(q.t==='boss'&&needIntel()){
  popup('intel','侦察任务','还缺 '+(quota()-scouts())+' 份线索','<p>守卫仍在干扰雷达。击破沿途巡逻队，取得目标位置和装甲弱点。</p>',btn('close','先探索')+btn('track','追踪巡逻队','goal','primary'));return
 }
 let stats=enemyStats(q),b=q.t==='boss';focusId=q.id;
 popup('challenge',b?'悬赏目标　 /　'+zones[S.z].area:'野外遭遇',pointName(q),'<div class="banner"><canvas id="targetArt" width="108" height="76"></canvas><div>敌方装甲 <strong>'+stats.max+'</strong>　赏金 <strong>'+stats.gold+' G</strong><br>危险招式　'+bigMoves[q.k]+'</div></div><p>左手摇杆走位，右手<strong>按住开火</strong>自动瞄准。红线、红圈是敌人的攻击范围，点<strong>冲刺</strong>闪避。</p>',btn('close','先撤离','back')+btn('fight','实时开战','goal','primary'));portraitBot(q.k,b)
}
function rescue(){
 S.ride=true;S.x=town().x+1;S.y=town().y;S.face=1;S.hp=maxHp();S.ammo=maxAmmo();S.b=null;hero={x:S.x,y:S.y};moving=null;focusId=null;save();field();garage()
}
function cost(k){return k==='kit'?35:(k==='gun'?110:85)+S[k]*(k==='gun'?75:55)}
function garage(){
 let m=zones[S.z];S.hp=maxHp();S.ammo=maxAmmo();save();field();
 const line=(k,ic,name,desc)=>{let full=k!=='kit'&&S[k]>=4;
  return '<div class="item">'+ico(ic)+'<span><b>'+name+'</b>　'+desc+'</span>'+btn('buy-'+k,full?'已满级':cost(k)+' G','','',full||cost(k)>S.cash)+'</div>'};
 let end=S.clear&&S.z===2;
 popup('garage','整备完成　 /　装甲和弹药已补满',m.town+' · 车库 <small>'+S.cash+' G</small>',
 '<p>装甲 <strong>'+maxHp()+'</strong>　主炮 <strong>'+power()+'</strong>　弹仓 <strong>'+maxAmmo()+'</strong>　核心 <strong>'+S.cores+'/3</strong></p>'+
 line('gun','shell','主炮 Lv.'+(S.gun+1),'每级伤害 +10')+
 line('armor','shield','装甲 Lv.'+(S.armor+1),'每级耐久 +32')+
 line('kit','heal','维修包 × '+S.kits,'即时修复 55% 装甲'),
 btn('close','离开车库','tank')+(S.z>0||Object.keys(S.history).length?btn('travel','换区域','map'):'')+(S.clear?btn(end?'ending':'next',end?'查看结局':'前往'+zones[S.z+1].area,'go','primary'):btn('track','追踪悬赏','goal','primary')),true,true)
}
function travel(target){
 if(target===S.z)return garage();
 const first=!S.history[target];if(first&&(!S.clear||target!==S.z+1))return;
 S.history[S.z]={used:S.used,clear:S.clear};S.z=target;focusId=null;setup(true);save();field();
 if(first)brief();else garage()
}
function stations(){
 const actions=zones.map((z,i)=>btn('jump-'+i,z.town,'home',i===S.z?'primary':'',i!==S.z&&!S.history[i]&&!(S.clear&&i===S.z+1))).join('');
 popup('travel','驿站　 /　免费转运','选择停靠点','<p>可以回到去过的区域寻找遗漏的物资和地堡核心。已击破的目标不会重新出现。</p>',actions,true,true)
}
function purchase(k){
 if((k!=='kit'&&S[k]>=4)||S.cash<cost(k))return;
 S.cash-=cost(k);if(k==='kit')S.kits++;else S[k]++;garage();sfx('win')
}
function ending(){
 S.finished=true;save();
 popup('end','旅程完成　 /　03 · 03','公路重新通车','<p>'+zones[2].win+'</p><div class="banner">悬赏 3 / 3　·　击破 '+S.kills+' 台　·　核心 '+S.cores+' / 3</div><p>你可以留在暮火峡谷，或从标题画面开始新旅程。</p>',btn('title','回到标题','home')+btn('close','继续探索','tank','primary'),false)
}

function finishFight(won){
 let q=enemyQ(),b=S.b;S.b=null;lock=false;
 if(won){
  S.kills++;S.cash+=b.gold;S.used.push(q.id);let big=q.t==='boss';if(big)S.clear=true;
  save();field();sfx('win');
  popup('won',big?'赏金到账　 /　公路悬赏':'战斗胜利','击破'+pointName(q)+' <small>+'+b.gold+' G</small>',
  '<p>'+(big?(S.z===2?'要塞停了下来。回到熔炉城，把通车的消息带给大家。':zones[S.z].win):(scouts()<=quota()?(needIntel()?'线索到手。还需击败 '+(quota()-scouts())+' 支巡逻队。':'线索已集齐，已锁定'+zones[S.z].boss+'！建议先回镇升级战车。'):'公路上的威胁又少了一个。回镇可免费修理战车。'))+'</p>',btn('close','继续探索','tank')+btn('rescue','回镇整备','home','primary'),false)
 }else{
  let loss=Math.min(25,S.cash);S.cash-=loss;S.hp=maxHp();S.ammo=maxAmmo();S.x=town().x+1;S.y=town().y;
  hero={x:S.x,y:S.y};moving=null;save();field();
  popup('lost','救援完成','车组安全返镇','<p>拖车费 <strong>'+loss+' G</strong>。战车已修复，改装全部保留。移动中也能开火。看到红色预警时，冲出敌人的攻击范围。</p>',btn('close','重新出发','tank')+btn('garage','打开车库','tool','primary'),false)
 }
}
function act(id){
 if(lock)return;audioOn();sfx();
 switch(id){
 case 'start':if(!hasSave){newRun();return}setup();if(S.b)battle(true);else field();break;
 case 'new':popup('reset','新旅程','重新开始？','<p>新游戏会替换本机的现有进度。</p>',btn('close','取消')+btn('reset','清除并开始','play','hot'));break;
 case 'reset':closePanel();newRun();break;
 case 'close':closePanel();break;
 case 'help':help();break;
 case 'full':try{if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('当前环境已是全屏或不支持全屏'));else toast('当前环境不支持全屏')}catch(e){}break;
 case 'sound':muted=!muted;try{localStorage.setItem('rhMute',muted?'1':'0')}catch(e){}if(mode==='title')title();else options();break;
 case 'map':mapPanel();break;
 case 'menu':options();break;
 case 'title':save();title();break;
 case 'rescue':rescue();break;
 case 'garage':garage();break;
 case 'ride':case 'mount':closePanel();toggle();break;
 case 'enter':closePanel();toggle();navigate(findType('vault'));break;
 case 'track':navigate(objective());break;
 case 'interact':interact();break;
 case 'fight':{
  let q=nearby();if(!q||!S.ride||!['mob','boss'].includes(q.t))return;
  S.b=enemyStats(q);closePanel();save();battle();break
 }
 case 'pause':pauseFight();break;
 case 'resume':resumeFight();break;
 case 'flee':quitFight();break;
 case 'travel':stations();break;
 case 'next':if(S.clear&&S.z<2)travel(S.z+1);break;
 case 'ending':ending();break;
 default:
  if(id.startsWith('jump-'))travel(+id.slice(5));
  else if(id.startsWith('buy-'))purchase(id.slice(4));
  else if(id.startsWith('nav-'))navigate(id==='nav-track'?objective():findType(id.slice(4)));

 }
}
function onMap(e){
 let rect=e.target.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
 if(portrait)[x,y]=[y,1-x];x=x*NX-.5;y=y*NY-.5;
 let all=things.filter(q=>!done(q));if(!S.ride)all.push(tankPos());
 let d=q=>Math.hypot(q.x-x,q.y-y),n=all.sort((a,b)=>d(a)-d(b))[0];
 if(n&&d(n)<1.5)navigate(n);else navigate({x:round(x),y:round(y)})
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(b&&!b.disabled){
  if(b.id==='trigger'||b.id==='fix'||b.id==='burst'){
   if(e.detail===0&&mode==='battle'&&!lock&&!panel){
    if(b.id==='trigger')shoot(S.b);else if(b.id==='fix')repairNow();else boost()
   }
   return
  }
  act(b.dataset.act);return
 }
 if(e.target.id==='map'){onMap(e);return}
 if(mode!=='field'||panel||e.target!==screen2d)return;
 let [u,v]=coord(e);u=u/2+camX;v=v/2+camY;
 let all=things.filter(q=>!done(q));if(!S.ride)all.push(tankPos());
 let q=all.find(a=>Math.abs(u-(a.x+.5)*T)<17&&v<(a.y+1)*T&&v>(a.y+.5)*T-(a.t==='town'?35:21));
 navigate(q||{x:floor(u/T),y:floor(v/T)})
});
const keys={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3};
document.addEventListener('keydown',e=>{
 if(mode==='battle'){combatKey(e);return}
 if(e.repeat||lock)return;
 if(panel){if(e.key==='Escape'&&overlay.querySelector('[data-act="close"]'))closePanel();return}
 if(mode==='title'&&e.key==='Enter'){e.preventDefault();act('start');return}
 if(mode==='field'){
  if(keys[e.key]!==undefined){e.preventDefault();clearMotion();focusId=null;held=keys[e.key];moveKey();return}
  let id={e:'interact',' ':'interact',m:'map',q:'ride',Escape:'menu',t:'track'}[e.key];
  if(id){e.preventDefault();act(id)}
 }
});
function moveKey(){if(!moving)step()}
document.addEventListener('keyup',e=>{if(mode==='battle')combatKey(e);if(keys[e.key]===held)held=-1});
window.addEventListener('blur',()=>{clearMotion();pauseFight()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearMotion();pauseFight();if(!lock)save()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
function loop(t){
 now=t;
 if(mode==='battle')advance(t);
 else if(mode==='field'&&t-drawAt>=(panel?98:29)){
  drawAt=t;step();if(mode==='field')drawField()
 }
 requestAnimationFrame(loop)
}
readSave();title();requestAnimationFrame(loop);
