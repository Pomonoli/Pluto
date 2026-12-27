import {COLORS,INK,drawBot,drawMystery,drawShot,drawShield,drawIcon,drawPickup,drawDemo,glow} from './art.js?v=3';
import {drawSwarm,drawBolt,beam,rings,swipe,lash,cloud} from './bestiary.js?v=1';
import {LIQUID,drawBackdrop,drawArena,drawTeleporters,drawLiquid,drawAir} from './scenery.js?v=2';
import {createSounds} from './sounds.js?v=2';

export const preserveStage=true;
export const roomOptions={bodyClass:'bolt-brawl-active'};

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,u)=>a+(b-a)*u;
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const LIGHT={jungle:'#3fe0c0',ice:'#7cc8ff',lava:'#ff7a2a',neon:'#c04bff'};
const EFFECTS={damage:['+50% schade','damage'],armor:['−50% schade','armor'],poisonVial:['gif geladen','poison'],iceVial:['ijs geladen','ice'],poisoned:['vergiftigd','poison'],frozen:['bevroren','ice'],rooted:['zit vast','rooted']};
const UNPOWERED=new Set(['shield','beam','tail','whip','roar','bat']); // kracht doet er niet toe

let live=null;

// Bewust geen onRoomReset: Pluto roept die na een rematch pas aan als het nieuwe spel al getekend is.
// De tekenlus ruimt zichzelf op zodra het scherm uit de pagina verdwijnt.
function destroy(){
  if(!live)return;
  cancelAnimationFrame(live.frame);live.observer.disconnect();
  window.removeEventListener('keydown',live.onKey);
  live.root.remove();live=null;
}

export function render(api){
  const {room,game,els,E,action,state}=api;
  if(live?.roomId!==room.id){destroy();live=build(room,els.gameStage,E,state)}
  else if(!live.root.isConnected)els.gameStage.append(live.root);
  Object.assign(live,{action,meId:room.meId});
  update(live,game);
}

export const isWinner=({game,myId})=>{const p=game.players.find(q=>q.id===myId);return Boolean(p?.alive&&game.gameOver)};
export const metric=({player})=>({text:player.alive?`${player.hp} HP`:'uit',score:null});
export function presentResult({game}){
  const left=game.players.filter(p=>p.alive);
  return left.length===1?{title:left[0].name,copy:'staat als laatste overeind.'}:{title:'Gelijkspel',copy:game.resultText};
}
export function renderResultDetails({game,E}){
  const box=E('div','bb-result');
  [...game.players].sort((a,b)=>b.alive-a.alive||b.dealt-a.dealt).forEach(p=>{
    const row=E('div','bb-result-row'),dot=E('i');dot.style.background=COLORS[p.index];
    row.append(dot,E('strong','',p.name),E('span','',game.catalog.bots[p.bot]?.name||''),E('b','',`${p.dealt} schade`));box.append(row);
  });
  return box;
}

// ---- Opbouw ----
function build(room,stage,E,state){
  const L={roomId:room.id,E,game:null,view:new Map(),particles:[],texts:[],trails:new Map(),tails:new Map(),scars:[],shake:0,camera:null,pickIndex:0,pickSent:false,
    weapon:'missile',fuse:4,aim:{x:.45,y:-.42},touched:false,pending:false,overview:false,replay:null,water:0,sounds:createSounds(()=>state.soundMuted),start:performance.now()};
  const root=L.root=E('div','bb-root');
  const canvas=L.canvas=E('canvas','bb-canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Slagveld. Sleep om te mikken.');
  L.ctx=canvas.getContext('2d');
  const top=E('div','bb-top');
  L.pill=E('div','bb-pill');L.alert=E('div','bb-alert');L.alert.setAttribute('aria-live','polite');top.append(L.pill,L.alert);
  L.mini=E('canvas','bb-mini');L.mini.setAttribute('role','button');L.mini.setAttribute('aria-label','Wissel tussen inzoomen en overzicht');L.mini.onclick=()=>{L.overview=!L.overview};
  L.panel=E('div','bb-panel');
  L.pickLayer=E('div','bb-pick');
  L.popup=E('div','bb-popup hidden');L.popup.onclick=e=>{if(e.target===L.popup)closePopup(L)};
  root.append(canvas,top,L.mini,L.panel,L.pickLayer,L.popup);stage.append(root);
  bindAim(L);
  L.onKey=e=>key(L,e);window.addEventListener('keydown',L.onKey);
  L.observer=new ResizeObserver(()=>resize(L));L.observer.observe(root);
  L.frame=requestAnimationFrame(now=>loop(L,now));
  return L;
}

function resize(L){
  const {clientWidth:w,clientHeight:h}=L.root;if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(L.w===w&&L.h===h&&L.dpr===dpr)return;
  Object.assign(L,{w,h,dpr,portrait:w/h<1.15,camera:null});
  L.canvas.width=w*dpr;L.canvas.height=h*dpr;
  L.root.classList.toggle('portrait',L.portrait);
}

// ---- Staat verwerken ----
function update(L,game){
  const previous=L.game;L.game=game;
  if(!previous||previous.map.name!==game.map.name){L.backdrop=L.arena=null;L.scars=[]}
  const newTurn=!previous||previous.turn!==game.turn||previous.phase!==game.phase;
  L.deadline=performance.now()+game.remainingMs;
  if(newTurn&&game.phase==='pick'){L.pickSent=false;L.particles=[];L.texts=[];L.scars=[];L.view.clear();L.weapon='missile';L.ticked=null}
  if(game.phase==='replay'){
    if(!L.replay||L.replay.turn!==game.turn)startReplay(L,game);
  }else{
    L.replay=null;L.trails.clear();
    if(game.phase!=='pick')for(const p of game.players){
      const v=L.view.get(p.id)||{};
      L.view.set(p.id,Object.assign(v,{x:p.x,y:p.y,hp:p.hp,shownHp:v.shownHp??p.hp,alive:p.alive,fx:p.fx,turn:v.turn||0,face:'idle',angle:v.angle??(p.x<640?-.25:Math.PI+.25),recoil:0,shield:null,bouncy:false,leap:null,ghostAt:null}));
    }
    L.pickups=game.pickups.map(p=>({...p,born:L.pickups?.find(q=>q.id===p.id)?.born??performance.now()}));
    L.water=game.water;
  }
  if(newTurn&&game.phase==='aim'){
    L.pending=false;L.touched=false;L.submitted=false;
    const p=mine(L);
    if(p?.alive){
      const v=L.view.get(p.id);
      if(!previous||previous.phase==='pick')L.aim={x:p.x<640?.45:-.45,y:-.42};
      if(!weaponState(L,L.weapon).ok)L.weapon='missile';
      v.angle=aimed(L).angle;
      if(previous)L.sounds.play('turn');
    }
    if((game.strike||game.rise)&&previous)L.sounds.play('alarm');
  }
  if(game.phase!=='aim')L.pending=false;
  if(game.myAction)L.pending=false;
  renderPanel(L);renderPick(L,previous);renderTop(L);
}

const mine=L=>L.game?.players.find(p=>p.id===L.meId);
function weaponState(L,k){
  const p=mine(L);if(!p?.bot)return{ok:false};
  const {bots,weapons}=L.game.catalog,w=weapons[k];
  if(!w||!(['jump','missile'].includes(k)||bots[p.bot].weapons.includes(k)))return{ok:false};
  if(p.cd[k])return{ok:false,wait:p.cd[k]};
  if(w.leap&&(p.fx.frozen||p.fx.rooted))return{ok:false,stuck:p.fx.frozen?'bevroren':'zit vast'};
  return{ok:true};
}
function aimed(L){return{angle:Math.atan2(L.aim.y,L.aim.x),power:clamp(Math.hypot(L.aim.x,L.aim.y),.15,1)}}
const canAim=L=>L.game?.phase==='aim'&&mine(L)?.alive&&!L.game.myAction&&!L.pending;

function fire(L){
  if(!canAim(L)||!weaponState(L,L.weapon).ok)return;
  L.pending=true;L.sounds.play('lock');
  L.action('lock',{turn:L.game.turn,weapon:L.weapon,...aimed(L),fuse:L.fuse});
  renderPanel(L);
  // Weigert de server de actie, dan mag de speler na een moment opnieuw proberen.
  const turn=L.game.turn;
  setTimeout(()=>{if(live===L&&L.pending&&L.game.turn===turn){L.pending=false;renderPanel(L)}},2500);
}

// ---- Bediening ----
function bindAim(L){
  const c=L.canvas;let drag=null;
  c.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;L.sounds.unlock();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,aim:{...L.aim},moved:false};
    try{c.setPointerCapture(e.pointerId)}catch{}
  });
  c.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;if(!canAim(L))return;
    const reach=clamp(Math.min(L.w,L.h)*.52,170,330);
    let x=drag.aim.x+dx/reach,y=drag.aim.y+dy/reach;const n=Math.hypot(x,y);
    if(n>1){x/=n;y/=n}
    if(n>.02){L.aim={x,y};L.touched=true}
  });
  const end=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const tapped=!drag.moved&&e.type==='pointerup';drag=null;
    if(!tapped||!L.cam||L.game.phase==='pick')return;
    const r=c.getBoundingClientRect(),x=(e.clientX-r.left-L.cam.ox)/L.cam.s,y=(e.clientY-r.top-L.cam.oy)/L.cam.s;
    const p=L.game.players.find(q=>{const v=L.view.get(q.id);return v?.alive&&Math.hypot(v.x-x,v.y-y)<Math.max(40,24/L.cam.s)});
    if(p)botPopup(L,p);
  };
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
}
function key(L,e){
  if(!L.root.isConnected||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&!L.popup.classList.contains('hidden'))return closePopup(L);
  if(L.game?.phase==='pick'&&!mine(L)?.ready){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepPick(L,e.key==='ArrowLeft'?-1:1)}
    return;
  }
  if(!canAim(L)||e.target?.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;
  const {angle,power}=aimed(L),fine=e.shiftKey?.01:.035;let a=angle,p=power;
  if(e.key==='ArrowLeft')a-=fine;else if(e.key==='ArrowRight')a+=fine;
  else if(e.key==='ArrowUp')p+=fine;else if(e.key==='ArrowDown')p-=fine;
  else if(/^[1-4]$/.test(e.key))return selectWeapon(L,loadout(L)[e.key-1]);
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();return fire(L)}
  else return;
  e.preventDefault();p=clamp(p,.15,1);L.touched=true;L.aim={x:Math.cos(a)*p,y:Math.sin(a)*p};
}

function loadout(L){const p=mine(L);return p?.bot?['jump','missile',...L.game.catalog.bots[p.bot].weapons]:[]}
function selectWeapon(L,k){if(!weaponState(L,k).ok||!canAim(L))return;L.weapon=k;L.sounds.play('click');renderPanel(L)}

function iconCanvas(L,k,size=48){
  const c=L.E('canvas','bb-icon');c.width=c.height=size*2;
  const x=c.getContext('2d');x.scale(size/24,size/24);x.translate(24,24);x.scale(.92,.92);drawIcon(x,k,.2);return c;
}

function renderPanel(L){
  const {E,game,panel}=L,p=mine(L);
  panel.replaceChildren();
  const show=game.phase==='aim'||game.phase==='replay';
  panel.classList.toggle('hidden',!show);
  if(!show)return;
  if(!p?.alive){panel.append(E('div','bb-spectate',p?'Je bot is uitgeschakeld. Je kijkt mee.':'Je kijkt mee.'));return}
  const locked=Boolean(game.myAction)||L.pending,chosen=game.myAction?.weapon||L.weapon;
  const list=E('div','bb-weapons');
  for(const k of loadout(L)){
    const w=game.catalog.weapons[k],status=weaponState(L,k);
    const b=E('button',`bb-weapon${chosen===k?' chosen':''}`);b.type='button';
    b.disabled=!status.ok||game.phase!=='aim'||locked;b.title=w.name;
    b.setAttribute('aria-label',w.name+(status.wait?`, klaar over ${status.wait} ${status.wait===1?'beurt':'beurten'}`:status.stuck?`, ${status.stuck}`:''));b.setAttribute('aria-pressed',String(chosen===k));
    b.append(iconCanvas(L,k),E('small','',w.name));
    if(status.wait)b.append(E('em','bb-wait',String(status.wait)));
    if(status.stuck)b.append(E('em','bb-wait ice',p.fx.frozen?'❄':'✕'));
    if(w.ammo){b.append(E('em','bb-ammo',`${p.ammo}`));b.setAttribute('aria-label',`${w.name}, ${p.ammo} ${p.ammo===1?'kogel':'kogels'}`)}
    b.onclick=()=>{L.sounds.unlock();selectWeapon(L,k)};list.append(b);
  }
  panel.append(list);
  const fuse=game.catalog.weapons[chosen]?.fuse;
  if(fuse&&game.phase==='aim'){
    const seconds=game.myAction?.fuse??L.fuse,b=E('button','bb-fuse');b.type='button';b.disabled=locked;
    b.append(E('b','',`${seconds} s`),E('small','','timer'));b.setAttribute('aria-label',`Timer: ${seconds} seconden. Tik om te wijzigen.`);
    b.onclick=()=>{L.fuse=L.fuse>=fuse[1]?fuse[0]:L.fuse+1;L.sounds.play('click');renderPanel(L)};panel.append(b);
  }
  const trigger=E('button',`bb-fire${locked?' locked':''}`);trigger.type='button';
  if(game.phase==='replay'){trigger.disabled=true;trigger.textContent='Actie!'}
  else if(locked){trigger.append(E('b','','Wijzig'),E('small','','Je keuze staat vast'));trigger.disabled=L.pending;trigger.onclick=()=>L.action('unlock',{turn:game.turn})}
  else{trigger.textContent=game.catalog.weapons[chosen]?.verb||'Vuur';trigger.onclick=()=>{L.sounds.unlock();fire(L)}}
  panel.append(trigger);
}

function renderTop(L){
  const {game,alert}=L;
  let text='';
  if(game.phase==='aim'){
    if(game.strike)text='⚠ Luchtaanval na deze beurt. Zoek dekking!';
    if(game.rise)text=game.strike?'⚠ Luchtaanval én stijgend water!':'⚠ Het water stijgt na deze beurt!';
    else if(!text&&game.floodIn&&game.floodIn<=2)text=`Over ${game.floodIn===1?'1 beurt':'2 beurten'} begint het water te stijgen.`;
  }
  alert.textContent=text;alert.classList.toggle('hidden',!text);
}
function tickPill(L,now){
  const {game,pill}=L;let text='',low=false;
  const seconds=Math.max(0,Math.ceil((L.deadline-now)/1000));
  if(game.phase==='pick')text=`Kies je bot · ${seconds} s`;
  else if(game.phase==='aim'){
    const waiting=game.players.filter(p=>p.alive&&!p.ready).length;
    text=`Beurt ${game.turn} · ${seconds} s${game.myAction?` · wacht op ${waiting}`:''}`;low=seconds<=10;
    if(low&&canAim(L)&&L.ticked!==seconds&&seconds>0){L.ticked=seconds;L.sounds.play('tick')}
    // Wie gemikt heeft maar niet bevestigde, vuurt bij nul alsnog.
    if(L.deadline-now<=150&&L.touched&&!L.submitted&&canAim(L)){L.submitted=true;fire(L)}
  }else if(game.phase==='replay')text=`Beurt ${game.turn}`;
  else text='Afgelopen';
  if(pill.textContent!==text)pill.textContent=text;
  pill.classList.toggle('low',low);
}

// ---- Botkeuze ----
const PICK_HEAD=150; // Het doek loopt zoveel pixels door achter de spelersnamen (zie .bb-pick-canvas).
const pickKeys=L=>[...Object.keys(L.game.catalog.bots),'random'];
function stepPick(L,d){const n=pickKeys(L).length;L.pickIndex=(L.pickIndex+d+n)%n;L.slide=d;L.slideAt=performance.now();L.sounds.play('click');renderPick(L)}
function renderPick(L){
  const {E,game,pickLayer}=L;
  const show=game.phase==='pick';pickLayer.classList.toggle('hidden',!show);L.root.classList.toggle('picking',show);
  pickLayer.replaceChildren();L.pickCanvas=null;if(!show)return;
  const me=mine(L),locked=Boolean(me?.ready)||L.pickSent,keys=pickKeys(L);
  if(me?.bot)L.pickIndex=Math.max(0,keys.indexOf(me.bot));
  const k=keys[L.pickIndex],bot=game.catalog.bots[k];
  const seats=E('div','bb-seats');
  game.players.forEach(p=>{
    const seat=E('div',`bb-seat${p.ready?' ready':''}`),badge=E('i','',p.ready?'✓':p.name.slice(0,1).toUpperCase());badge.style.background=COLORS[p.index];
    seat.append(badge,E('span','',p.id===L.meId?`${p.name} (jij)`:p.name));seats.append(seat);
  });
  const show3=E('div','bb-showcase');
  const canvas=L.pickCanvas=E('canvas','bb-pick-canvas');
  const left=E('button','bb-arrow left'),right=E('button','bb-arrow right');
  left.type=right.type='button';left.setAttribute('aria-label','Vorige bot');right.setAttribute('aria-label','Volgende bot');
  left.onclick=()=>stepPick(L,-1);right.onclick=()=>stepPick(L,1);left.disabled=right.disabled=locked;
  const title=E('div','bb-pick-title');title.append(E('h2','',bot?bot.name:'Willekeurig'),E('p','',bot?bot.text:'Laat het lot beslissen welke bot je krijgt.'));
  show3.append(canvas,title,left,right);
  if(bot){
    const bars=E('div','bb-bars');
    for(const [name,label] of [['hp','HP'],['weight','Gewicht'],['accuracy','Precisie']]){
      const row=E('div','bb-bar'),track=E('span');const fill=E('i');fill.style.width=`${bot.bars[name]*20}%`;track.append(fill);row.append(E('small','',label),track);row.setAttribute('aria-label',`${label}: ${bot.bars[name]} van 5`);bars.append(row);
    }
    show3.append(bars);
  }
  const bottom=E('div','bb-pick-bottom');
  const arena=E('div','bb-arena');const map=E('canvas');map.width=320;map.height=180;arena.append(map,E('strong','',game.map.name));if(game.map.teleport)arena.append(E('small','','met teleporters'));
  const m=map.getContext('2d');m.scale(.25,.25);drawBackdrop(m,game.map.theme,0,0,1280,720);drawArena(m,game.map);drawLiquid(m,game.map.theme,game.water,0,1280,720,0);
  const specials=E('div','bb-specials');
  if(bot)bot.weapons.forEach(w=>{
    const info=game.catalog.weapons[w],b=E('button','bb-special');b.type='button';b.append(iconCanvas(L,w),E('strong','',info.name),E('small','',info.cooldown?`elke ${info.cooldown} beurten`:'elke beurt'),E('em','','i'));
    b.onclick=()=>{L.sounds.unlock();weaponPopup(L,w,k)};specials.append(b);
  });
  const confirm=E('button','bb-confirm',locked?'Wachten op de anderen…':'Bevestig');confirm.type='button';confirm.disabled=locked||!me;
  confirm.onclick=()=>{L.sounds.unlock();L.sounds.play('lock');L.pickSent=true;L.action('pick',{bot:k});renderPick(L);setTimeout(()=>{if(live===L&&L.pickSent&&!mine(L)?.ready){L.pickSent=false;renderPick(L)}},2500)};
  bottom.append(arena,specials,confirm);
  const roster=E('div','bb-roster');roster.setAttribute('aria-label','Alle bots');
  keys.forEach((key,i)=>{
    const b=E('button',`bb-thumb${i===L.pickIndex?' chosen':''}`),name=game.catalog.bots[key]?.name||'Willekeurig';b.type='button';b.disabled=locked;b.title=name;
    b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===L.pickIndex));b.append(thumb(L,key,me?.index||0));
    b.onclick=()=>{if(i!==L.pickIndex)stepPick(L,i-L.pickIndex)};roster.append(b);
  });
  pickLayer.append(seats,show3,roster,bottom);
  const spot=roster.children[L.pickIndex];
  roster.scrollLeft=L.rosterAt??0;
  const wanted=clamp(roster.scrollLeft,spot.offsetLeft+spot.offsetWidth+60-roster.clientWidth,Math.max(0,spot.offsetLeft-60));
  roster.scrollLeft=L.rosterAt=wanted;roster.onscroll=()=>{L.rosterAt=roster.scrollLeft};
}
// Kleine portretten worden één keer getekend en daarna hergebruikt.
function thumb(L,key,index){
  L.thumbs||=new Map();const id=key+index;let c=L.thumbs.get(id);if(c)return c;
  c=L.E('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(60,76);
  if(key==='random')drawMystery(x,1.15,0);else drawBot(x,key,{scale:1.05,angle:-.12,color:COLORS[index]});
  L.thumbs.set(id,c);return c;
}
// Podium met de gekozen arena wazig op de achtergrond.
function stage(L,x,w,h,floor,scale,color,t){
  const theme=L.game.map.theme,cover=Math.max(w/1280,h/640);
  x.drawImage(backdrop(L),640,1010,1280,740,w/2-640*cover,h/2-370*cover,1280*cover,740*cover);
  let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a0e20e0');g.addColorStop(.5,'#0a0e2080');g.addColorStop(1,'#0a0e20f0');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.save();x.globalCompositeOperation='lighter';
  for(const [d,a] of [[-1,.16],[1,.16],[0,.2]]){
    const top=w/2+d*w*.24+Math.sin(t*.5+d)*14,half=62*scale;g=x.createLinearGradient(0,0,0,floor);g.addColorStop(0,d?color:'#ffffff');g.addColorStop(1,(d?color:'#ffffff')+'00');
    x.globalAlpha=a;x.fillStyle=g;x.beginPath();x.moveTo(top-12,0);x.lineTo(top+12,0);x.lineTo(w/2+half,floor);x.lineTo(w/2-half,floor);x.fill();
  }
  x.restore();
  const rx=64*scale,ry=11*scale,deep=9*scale;
  glow(x,w/2,floor,rx*1.5,color,.5);
  for(const [q,dy,dark,light] of [[1.14,deep*.9,'#0d1122','#2a3150'],[1,0,'#1a2038','#56618c']]){
    g=x.createLinearGradient(w/2-rx,0,w/2+rx,0);g.addColorStop(0,dark);g.addColorStop(.35,light);g.addColorStop(1,dark);x.fillStyle=g;
    x.beginPath();x.ellipse(w/2,floor+dy,rx*q,ry*q,0,0,Math.PI);x.lineTo(w/2-rx*q,floor+dy);x.ellipse(w/2,floor+dy+deep,rx*q,ry*q,0,Math.PI,0,true);x.lineTo(w/2+rx*q,floor+dy);x.fill();
    x.fillStyle=light;x.beginPath();x.ellipse(w/2,floor+dy,rx*q,ry*q,0,0,TAU);x.fill();x.strokeStyle=dy?'#ffffff30':color;x.lineWidth=dy?1.5:3;x.stroke();
  }
  g=x.createRadialGradient(w/2,floor,0,w/2,floor,rx);g.addColorStop(0,'#ffffff70');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.beginPath();x.ellipse(w/2,floor,rx*.92,ry*.9,0,0,TAU);x.fill();
  drawAir(x,theme,0,0,w,h,t);
}
function drawPick(L,now){
  const c=L.pickCanvas;if(!c?.isConnected)return;
  const w=c.clientWidth,h=c.clientHeight,dpr=L.dpr||1,head=PICK_HEAD,space=h-head;if(!w||space<=0)return;
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  const x=c.getContext('2d'),t=(now-L.start)/1000,keys=pickKeys(L),me=mine(L);
  x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
  const floor=head+space*.8,scale=clamp(Math.min(space*.0075,w*.0062),1.2,3.6),color=COLORS[me?.index||0],still=reducedMotion?0:t;
  stage(L,x,w,h,floor,scale,color,still);
  const u=reducedMotion?1:clamp((now-(L.slideAt||-999))/260,0,1),ease=(1-(1-u)**3-1)*-(L.slide||0);
  for(const d of [-1,1,0]){
    const k=keys[(L.pickIndex+d+keys.length)%keys.length],pos=d+ease,near=clamp(1-Math.abs(pos),0,1),s=scale*(.55+.45*near);
    x.save();x.translate(w/2+pos*w*.36,floor);
    x.globalAlpha=.4;x.fillStyle='#050a18';x.beginPath();x.ellipse(0,3,44*s,7*s,0,0,TAU);x.fill();
    x.globalAlpha=.38+.62*near;x.translate(0,-28*s+Math.sin(t*2.2)*1.2*near);
    if(k==='random')drawMystery(x,s,t);
    else drawBot(x,k,{scale:s,angle:-.12+Math.sin(t*.9)*.12*near,color,t,face:me?.ready?'happy':'idle',outline:near>.9?'#fff':null});
    x.restore();
  }
}

// ---- Popups ----
function closePopup(L){L.popup.classList.add('hidden');L.popup.replaceChildren();L.demo=null;L.lastFocus?.isConnected&&L.lastFocus.focus({preventScroll:true})}
function openPopup(L,label,...nodes){
  L.lastFocus=document.activeElement;
  const card=L.E('div','bb-card'),close=L.E('button','bb-close','×');close.type='button';close.setAttribute('aria-label','Sluiten');close.onclick=()=>closePopup(L);
  card.setAttribute('role','dialog');card.setAttribute('aria-label',label);card.append(close,...nodes);L.popup.replaceChildren(card);L.popup.classList.remove('hidden');close.focus({preventScroll:true});
}
function weaponPopup(L,k,bot){
  const {E}=L,w=L.game.catalog.weapons[k],head=E('div','bb-card-head'),copy=E('div');
  const facts=[w.damage&&`Schade: ${w.damage}`,w.range&&`Bereik: ${w.range}`,w.cooldown?`Elke ${w.cooldown} beurten`:'Elke beurt'].filter(Boolean).join('  ·  ');
  copy.append(E('h3','',w.name),E('small','',facts));head.append(iconCanvas(L,k,56),copy);
  const demo=E('canvas','bb-demo');demo.width=900;demo.height=510;L.demo={canvas:demo,weapon:k,bot,start:performance.now()};
  openPopup(L,w.name,head,demo,E('p','',w.text));
}
function botPopup(L,p){
  const {E}=L,bot=L.game.catalog.bots[p.bot],v=L.view.get(p.id);if(!bot)return;
  const head=E('div','bb-card-head'),face=E('canvas','bb-face'),copy=E('div');face.width=face.height=200;
  const c=face.getContext('2d');c.translate(88,112);c.scale(1.9,1.9);drawBot(c,p.bot,{color:COLORS[p.index],angle:-.2,outline:'#fff'});
  copy.append(E('h3','',p.name),E('small','',`${bot.name}  ·  ${v.hp}/${p.maxHp} HP`));head.append(face,copy);
  const list=E('div','bb-info-list');
  bot.weapons.forEach(k=>{
    const w=L.game.catalog.weapons[k],row=E('button','bb-info-row');row.type='button';row.append(iconCanvas(L,k,36),E('strong','',w.name),E('span','',p.cd[k]?`klaar over ${p.cd[k]}`:w.ammo?`${p.ammo} ${p.ammo===1?'kogel':'kogels'}`:'klaar'));row.onclick=()=>weaponPopup(L,k,p.bot);list.append(row);
  });
  const effects=Object.keys(v.fx||{}).filter(k=>v.fx[k]&&EFFECTS[k]).map(k=>EFFECTS[k][0]);
  openPopup(L,p.name,head,list,E('p','',effects.length?`Effecten: ${effects.join(', ')}.`:'Geen actieve effecten.'));
}

// ---- Replay ----
function startReplay(L,game){
  const r=game.replay;
  L.replay={turn:game.turn,...r,start:performance.now()-r.elapsedMs,next:0,strike:null,rise:null,wells:[],fx:[]};
  L.trails.clear();L.tails.clear();closePopup(L);
  for(const p of game.players){
    const a=r.actions[p.id],v=L.view.get(p.id)||{turn:0};
    L.view.set(p.id,Object.assign(v,{x:p.x,y:p.y,hp:p.hp,shownHp:v.shownHp??p.hp,alive:p.alive,fx:{...p.fx},face:a?'angry':'idle',recoil:0,shield:null,bouncy:false,leap:null,ghostAt:null,squashAt:null,jumpAt:null,recoilAt:null,angle:a?a.angle:v.angle??0}));
  }
  L.pickups=game.pickups.map(p=>({...p,born:0}));L.water=game.water;
}
function sample(track,time,step){
  const f=(time-track.t)/step,n=track.p.length/2;
  if(f<0||!n)return null;
  const i=Math.min(n-1,Math.floor(f)),j=Math.min(n-1,i+1),u=f-i;
  const ax=track.p[i*2],ay=track.p[i*2+1],bx=track.p[j*2],by=track.p[j*2+1];
  if(Math.abs(bx-ax)>400)return{x:u<.5?ax:bx,y:u<.5?ay:by,vx:0,vy:0,end:false};
  return{x:mix(ax,bx,clamp(u,0,1)),y:mix(ay,by,clamp(u,0,1)),vx:bx-ax,vy:by-ay,end:f>=n-1};
}
function playEvents(L,time){
  const R=L.replay;
  while(R.next<R.events.length&&R.events[R.next].t<=time){
    const e=R.events[R.next++],old=time-e.t>500,v=e.id&&L.view.get(e.id);
    if(e.e==='hurt'){v.hp=e.hp;v.hurtAt=e.t;if(!old)L.texts.push({x:v.x,y:v.y-44,text:`−${e.d}`,color:'#ff6b5e',life:1.1})}
    else if(e.e==='dead'){v.alive=false;if(e.c==='water'){if(!old){splash(L,e.x,L.water);L.texts.push({x:e.x,y:L.water-30,text:'Plons!',color:'#fff',life:1.3})}}else if(e.c==='out'&&!old)L.texts.push({x:clamp(e.x,60,1220),y:e.y,text:'Buiten!',color:'#fff',life:1.3})}
    else if(e.e==='shield')v.shield=e.a;
    else if(e.e==='jump'){v.bouncy=Boolean(e.b);v.bouncyAt=e.t;v.jumpAt=e.t;if(!old){dust(L,v.x,v.y+26,7);L.sounds.play('jump')}}
    else if(e.e==='pick'){
      v.hp=e.hp;L.pickups=L.pickups.filter(p=>p.id!==e.p);
      if(e.k==='poison')v.fx.poisonVial=1;else if(e.k==='ice')v.fx.iceVial=1;else if(e.k==='damage'||e.k==='armor')v.fx[e.k]=2;
      if(!old){L.texts.push({x:v.x,y:v.y-56,text:L.game.catalog.pickups[e.k].name,color:'#b7ff8a',life:1.6});ring(L,v.x,v.y,50,'#b7ff8a');L.sounds.play('pick')}
    }
    else if(e.e==='fx'){v.fx[e.k]=2;const by=L.view.get(e.by);if(by)delete by.fx[{frozen:'iceVial',poisoned:'poisonVial'}[e.k]];if(!old){const [text,color]={frozen:['Bevroren!','#9be2ff'],poisoned:['Vergiftigd!','#a6ff5c'],rooted:['Zit vast!','#ffcf8a']}[e.k];L.texts.push({x:v.x,y:v.y-56,text,color,life:1.5});L.sounds.play('reflect')}}
    else if(e.e==='strike')R.strike=e.t;
    else if(e.e==='rise')R.rise=e;
    else if(e.e==='well'){R.wells.push({...e});if(!old)L.sounds.play('well')}
    else if(e.e==='heal'){v.hp=e.hp;if(!old){L.texts.push({x:v.x,y:v.y-44,text:`+${e.d}`,color:'#8dff8a',life:1});L.sounds.play('heal')}}
    else if(e.e==='leap')v.leap=e.k;
    else if(e.e==='crash')v.leap=null;
    else if(e.e==='ghost')v.ghostAt=e.t;
    if(SHOWS[e.e])R.fx.push({...e,life:SHOWS[e.e],bot:v,hits:e.e==='whip'?R.events.filter(q=>q.e==='fx'&&q.k==='rooted'&&q.by===e.id).map(q=>L.view.get(q.id)):null});
    if(old)continue;
    if(e.e==='boom'){explode(L,e);L.sounds.play(e.k==='big'||e.k==='self'?'bigboom':'boom')}
    else if(e.e==='fire'){
      const kind=L.game.catalog.weapons[R.actions[e.id]?.weapon]?.kind;v.recoilAt=e.t;
      if(kind==='bat'){L.sounds.play('flap');continue}
      L.particles.push({k:'flash',x:e.x,y:e.y,r:34,life:.16,max:.16});for(let i=0;i<6;i++)smoke(L,e.x,e.y,60);L.sounds.play(kind==='bullet'?'gun':'fire')}
    else if(e.e==='hit'){L.particles.push({k:'flash',x:e.x,y:e.y,r:22,life:.14,max:.14});sparks(L,e.x,e.y,7,e.k==='bat'?'#ff5a4a':'#ffe08a');L.sounds.play('hit')}
    else if(e.e==='charge')L.sounds.play('charge');
    else if(e.e==='beam'){v.recoilAt=e.t;if(!reducedMotion)L.shake=Math.max(L.shake,9);L.sounds.play('beam')}
    else if(e.e==='bolt'){sparks(L,e.x,e.y,16,'#aef6ff');L.particles.push({k:'flash',x:e.x,y:e.y,r:70,life:.22,max:.22});L.scars.push({x:e.x,y:e.y,r:26});if(!reducedMotion)L.shake=Math.max(L.shake,8);L.sounds.play('thunder')}
    else if(e.e==='tail')L.sounds.play('swipe');
    else if(e.e==='whip')L.sounds.play('whip');
    else if(e.e==='roar'){v.recoilAt=e.t;if(!reducedMotion)L.shake=Math.max(L.shake,11);L.sounds.play('roar')}
    else if(e.e==='gas')L.sounds.play('gas');
    else if(e.e==='blink'){for(const [x,y] of [[e.x,e.y],[e.tx,e.ty]])for(let i=0;i<9;i++)smoke(L,x+rnd(40),y+rnd(40),70);L.sounds.play('blink')}
    else if(e.e==='ghost'){for(let i=0;i<10;i++)smoke(L,v.x+rnd(40),v.y+rnd(30),60,true);L.sounds.play('blink')}
    else if(e.e==='crash'&&e.k==='whirl')ring(L,e.x,e.y,180,'#43f5e0')
    else if(e.e==='split'){L.particles.push({k:'flash',x:e.x,y:e.y,r:70,life:.25,max:.25});sparks(L,e.x,e.y,14,'#ffb545');L.sounds.play('boom')}
    else if(e.e==='bounce'){sparks(L,e.x,e.y,4,'#ffe08a');L.sounds.play('bounce')}
    else if(e.e==='land'){dust(L,e.x,e.y,9);const who=[...L.view.values()].find(q=>q.alive&&Math.hypot(q.x-e.x,q.y-e.y)<60);if(who)who.squashAt=e.t;if(!reducedMotion)L.shake=Math.max(L.shake,3);L.sounds.play('bounce')}
    else if(e.e==='bump'){L.particles.push({k:'flash',x:e.x,y:e.y,r:44,life:.2,max:.2});sparks(L,e.x,e.y,12,'#ffd23f');L.shake=Math.max(L.shake,6);L.sounds.play('bump')}
    else if(e.e==='reflect'||e.e==='block'){const x=e.x??v.x,y=e.y??v.y;ring(L,x,y,44,'#8defff');sparks(L,x,y,8,'#c9f8ff');L.sounds.play('reflect')}
    else if(e.e==='splash'){splash(L,e.x,L.water);L.sounds.play('splash')}
    else if(e.e==='tele'){ring(L,e.x,e.y,60,'#4dff9a');L.sounds.play('tele')}
    else if(e.e==='beacon'){L.beacon={x:e.x,y:e.y,t:e.t};L.sounds.play('alarm')}
    else if(e.e==='strike'||e.e==='rise')L.sounds.play('alarm');
    else if(e.e==='poison')for(let i=0;i<10;i++)L.particles.push({k:'spark',x:v.x,y:v.y,vx:(Math.random()-.5)*90,vy:-60-Math.random()*90,life:.8,max:.8,color:'#a6ff5c',r:4});
    else if(e.e==='dead'&&e.c==='water')L.sounds.play('splash');
  }
}

// Hoe lang deze gebeurtenissen in beeld blijven, in ms.
const SHOWS={charge:280,beam:420,tail:380,whip:560,roar:620,gas:2700,bolt:360};

// ---- Deeltjes ----
// Zachte wolkjes worden één keer per kleur gemaakt en daarna als plaatje hergebruikt.
const puffs=new Map();
function puff(color){
  let c=puffs.get(color);if(c)return c;
  c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);
  g.addColorStop(0,color);g.addColorStop(.45,color+'b0');g.addColorStop(1,color+'00');x.fillStyle=g;x.fillRect(0,0,64,64);puffs.set(color,c);return c;
}
function stamp(c,color,x,y,r){c.drawImage(puff(color),x-r,y-r,r*2,r*2)}
const rnd=n=>(Math.random()-.5)*n;
function smoke(L,x,y,spread=30,dark=false){if(L.particles.length>460)return;const life=.5+Math.random()*.6;L.particles.push({k:'smoke',x,y,vx:rnd(spread),vy:rnd(spread)-18,r:9+Math.random()*10,life,max:life,dark})}
function sparks(L,x,y,n,color){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=110+Math.random()*340,life=.25+Math.random()*.5;L.particles.push({k:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,r:1.6+Math.random()*2,life,max:life,color,g:700})}}
function ring(L,x,y,r,color){L.particles.push({k:'ring',x,y,r,life:.42,max:.42,color})}
function dust(L,x,y,n){for(let i=0;i<n;i++){const side=i%2?1:-1,life=.35+Math.random()*.4;L.particles.push({k:'smoke',x:x+side*Math.random()*16,y:y-3,vx:side*(30+Math.random()*90),vy:-10-Math.random()*26,r:6+Math.random()*7,life,max:life})}}
function splash(L,x,y){
  for(let i=0;i<26;i++){const life=.5+Math.random()*.6;L.particles.push({k:'drop',x:x+rnd(24),y,vx:rnd(190),vy:-150-Math.random()*270,r:2.5+Math.random()*3.5,life,max:life,color:LIQUID[L.game.map.theme][0],g:900})}
  for(let i=0;i<2;i++)L.particles.push({k:'ripple',x,y:y+2,r:46+i*34,life:.7+i*.2,max:.7+i*.2});
}
const TONES={void:['#a04bff','#d79bff','#3c1660'],water:['#1fb8e8','#aefcff','#1c5f9a']};
function explode(L,e){
  const violet=e.k==='void'?TONES.void:e.k==='water'?TONES.water:null,big=e.r>130||e.k==='big';
  L.particles.push({k:'boom',x:e.x,y:e.y,r:e.r,life:.34,max:.34,violet});ring(L,e.x,e.y,e.r,violet?violet[1]:'#fff0c0');
  for(let i=0;i<(big?22:14);i++){const a=Math.random()*TAU,d=Math.random()*e.r*.34,life=.35+Math.random()*.4;L.particles.push({k:'fire',x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,vx:Math.cos(a)*e.r*1.1,vy:Math.sin(a)*e.r*1.1-34,drag:5,r:e.r*(.2+Math.random()*.16),life,max:life,violet})}
  for(let i=0;i<(big?12:7);i++){const life=.7+Math.random()*.7;L.particles.push({k:'chunk',x:e.x,y:e.y,vx:rnd(460),vy:-130-Math.random()*300,g:950,r:2.5+Math.random()*4,spin:rnd(24),life,max:life,color:violet?violet[2]:{jungle:'#7a4f30',ice:'#cfefff',lava:'#54414a',neon:'#565b93'}[L.game.map.theme]})}
  sparks(L,e.x,e.y,big?26:16,violet?violet[1]:'#ffd06a');
  if(e.y>-20&&e.y<L.water){L.scars.push({x:e.x,y:e.y,r:e.r*.42});if(L.scars.length>26)L.scars.shift()}
  if(!reducedMotion)L.shake=Math.max(L.shake,big?15:9);
}
function drawParticles(L,c,dt){
  for(const p of L.particles){
    p.life-=dt;if(p.life<=0)continue;const u=1-p.life/p.max;
    if(p.vx!==undefined){if(p.drag){const f=Math.exp(-p.drag*dt);p.vx*=f;p.vy*=f}p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    if(p.k==='smoke'){c.globalAlpha=(1-u)*.55;stamp(c,p.dark?'#2b2530':'#efe9df',p.x,p.y,p.r*(1+u*1.9))}
    else if(p.k==='fire'){
      // Van wit via geel en oranje naar rook.
      const color=p.violet?(u<.25?'#ffffff':u<.6?p.violet[0]:p.violet[2]):u<.18?'#fffbe0':u<.42?'#ffc93c':u<.68?'#ff6f1f':'#33272b';
      c.globalAlpha=u<.68?1-u*.5:(1-u)*1.7;stamp(c,color,p.x,p.y,p.r*(.75+u*.95));
    }
    else if(p.k==='spark'){const l=.028;c.globalAlpha=1-u;c.strokeStyle=p.color;c.lineWidth=p.r*1.5*(1-u*.6);c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*l,p.y-p.vy*l);c.stroke()}
    else if(p.k==='drop'){c.globalAlpha=1-u*u;c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,p.r*(1-u*.5),0,TAU);c.fill();c.fillStyle='#ffffffb0';c.beginPath();c.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.3,0,TAU);c.fill()}
    else if(p.k==='ripple'){c.globalAlpha=.8*(1-u);c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.ellipse(p.x,p.y,p.r*u,p.r*u*.14,0,0,TAU);c.stroke()}
    else if(p.k==='chunk'){c.globalAlpha=Math.min(1,(1-u)*3);c.save();c.translate(p.x,p.y);c.rotate(p.spin*u);c.fillStyle=p.color;c.strokeStyle=INK;c.lineWidth=1.4;c.beginPath();c.rect(-p.r,-p.r*.7,p.r*2,p.r*1.4);c.fill();c.stroke();c.restore()}
    else if(p.k==='ring'){c.globalAlpha=(1-u)*.9;c.strokeStyle=p.color;c.lineWidth=9*(1-u)+1;c.beginPath();c.arc(p.x,p.y,p.r*(.2+.9*(1-(1-u)**3)),0,TAU);c.stroke()}
    else if(p.k==='flash'){c.globalAlpha=1-u;c.globalCompositeOperation='lighter';stamp(c,'#ffd98a',p.x,p.y,p.r*1.5);stamp(c,'#ffffff',p.x,p.y,p.r*.7);c.globalCompositeOperation='source-over'}
    else if(p.k==='boom'){c.globalAlpha=1-u;c.globalCompositeOperation='lighter';stamp(c,p.violet?p.violet[0]:'#ff7a1f',p.x,p.y,p.r*(1.15+u*.7));stamp(c,p.violet?p.violet[1]:'#fff3c4',p.x,p.y,p.r*(.6-u*.25));c.globalCompositeOperation='source-over'}
  }
  c.globalAlpha=1;L.particles=L.particles.filter(p=>p.life>0);
}
// Gloeiend spoor achter projectielen.
const TAIL={missile:'#ffb347',rocket:'#ffb347',cluster:'#ff8a3a',clusterlet:'#ffb347',drill:'#ffe06a',bouncer:'#ff9a3c',grenade:'#ffd257',pointer:'#ff4d5c',well:'#b266ff',rune:'#4fdcff',gas:'#b45cff',bullet:'#ffd98a',star:'#ff5a5a',shark:'#43f5e0',lion:'#ffc24a',bat:'#ff3b3b'};
const THIN=new Set(['clusterlet','bullet','star','bat']);
function drawTails(L,c,dt){
  for(const q of L.shots){
    const tail=L.tails.get(q.id)||{kind:q.kind,p:[]};L.tails.set(q.id,tail);
    const last=tail.p[0];if(last&&Math.abs(last.x-q.x)>400)tail.p=[];
    tail.p.unshift({x:q.x,y:q.y,a:1});
  }
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(const [id,{kind,p}] of L.tails){
    for(let i=0;i<p.length;i++){
      p[i].a-=dt*3.6;if(i&&p[i].a>0){c.globalAlpha=p[i].a*.6;c.strokeStyle=TAIL[kind]||'#fff';c.lineWidth=(THIN.has(kind)?6:10)*p[i].a;c.beginPath();c.moveTo(p[i-1].x,p[i-1].y);c.lineTo(p[i].x,p[i].y);c.stroke()}
    }
    while(p.length&&p.at(-1).a<=0)p.pop();if(!p.length)L.tails.delete(id);
  }
  c.restore();
}

// ---- Tekenlus ----
function camera(L,dt){
  const {w,h,game}=L,world=game.world,side=!L.portrait&&!L.root.classList.contains('picking');
  // Liggend staat het bedieningspaneel rechts, staand onderaan.
  const panel=L.panel.classList.contains('hidden')?0:side?L.panel.offsetWidth:L.panel.offsetHeight;
  const area={w:w-(side?panel:0),h:h-(L.portrait?panel:0)};
  const fit=Math.min(area.w/world.w,area.h/world.h);
  let s=fit,cx=world.w/2,bottom=world.h;
  L.zoomed=L.portrait&&!L.overview&&game.phase!=='over';
  if(L.zoomed){
    s=Math.max(fit,Math.min(area.w/600,(area.h-70)/world.h));
    const me=L.view.get(L.meId);let focus=me?.alive?me.x:null;
    if(L.replay){const shot=L.shots?.find(q=>q.kind!=='rocket')||L.shots?.[0];if(shot)focus=shot.x;else if(L.replay.focus!=null)focus=L.replay.focus;L.replay.focus=focus}
    else if(focus!=null&&canAim(L))focus+=L.aim.x*260;
    if(focus==null){const alive=[...L.view.values()].filter(v=>v.alive);focus=alive.length?alive.reduce((n,v)=>n+v.x,0)/alive.length:640}
    const half=area.w/s/2;cx=half*2>world.w?world.w/2:clamp(focus,half-40,world.w-half+40);
  }
  if(!L.camera)L.camera={s,cx};
  const k=reducedMotion?1:1-Math.exp(-dt*5);L.camera.s=mix(L.camera.s,s,k);L.camera.cx=mix(L.camera.cx,cx,k);
  s=L.camera.s;
  const spare=area.h-world.h*s;
  const jitter=()=>L.shake>.3?(Math.random()-.5)*L.shake:0;
  L.shake*=Math.exp(-dt*7);
  L.cam={s,ox:area.w/2-L.camera.cx*s+jitter()*s,oy:area.h-bottom*s-Math.max(0,spare)*(L.portrait?.12:.35)+jitter()*s,area};
}

function backdrop(L){
  if(L.backdrop)return L.backdrop;
  const c=document.createElement('canvas'),k=1;c.width=2560*k;c.height=1900*k;const x=c.getContext('2d');x.scale(k,k);x.translate(640,1000);
  drawBackdrop(x,L.game.map.theme,-640,-1000,1920,900);return L.backdrop=c;
}

// Platformen staan stil en worden één keer op schermresolutie getekend.
function arena(L){
  const k=clamp(L.cam.s*L.dpr,.6,2),old=L.arena;
  if(old&&old.k>=k*.98)return old;
  const c=document.createElement('canvas');c.width=1480*k;c.height=880*k;const x=c.getContext('2d');x.scale(k,k);x.translate(100,100);
  drawArena(x,L.game.map);return L.arena={c,k};
}
function drawScars(L,c){
  if(!L.scars.length)return;
  c.save();c.beginPath();for(const [x,y,w,h] of L.game.map.platforms)c.rect(x,y-3,w,h+3);c.clip();c.globalAlpha=.6;
  for(const q of L.scars)stamp(c,'#0c0709',q.x,q.y,q.r);
  c.restore();
}
// Schaduw op het platform onder een bot; vervaagt met de hoogte.
function drawShadow(L,c,v){
  const feet=v.y+28;let top=Infinity;
  for(const [x,y,w] of L.game.map.platforms)if(v.x>x-6&&v.x<x+w+6&&y>=feet-8&&y<top)top=y;
  if(top===Infinity)return;const u=clamp(1-(top-feet)/260,0,1);
  c.globalAlpha=.5*u;c.fillStyle='#02040c';c.beginPath();c.ellipse(v.x,top+2,36*(.55+.45*u),5.5,0,0,TAU);c.fill();c.globalAlpha=1;
}
function loop(L,now){
  if(live!==L)return;
  if(!L.root.isConnected)return destroy();
  L.frame=requestAnimationFrame(n=>loop(L,n));
  if(!L.game||!L.w)return;
  const dt=Math.min(.05,(now-(L.last||now))/1000);L.last=now;
  try{tickPill(L,now);L.game.phase==='pick'?drawPick(L,now):draw(L,now,dt);drawPopupDemo(L,now)}
  catch(error){console.error('Bolt Brawl kon het beeld niet tekenen:',error);cancelAnimationFrame(L.frame)}
}
function drawPopupDemo(L,now){
  const d=L.demo;if(!d?.canvas.isConnected)return;
  const c=d.canvas.getContext('2d');c.setTransform(3,0,0,3,0,0);drawDemo(c,d.weapon,d.bot,COLORS[mine(L)?.index||0],reducedMotion?1.1:(now-d.start)/1000);
}

function draw(L,now,dt){
  const {ctx:c,game}=L,t=(now-L.start)/1000;
  L.shots=[];
  if(L.replay){
    const R=L.replay,time=now-R.start;
    if(R.rise){const u=clamp((time-R.rise.t)/800,0,1);L.water=mix(R.rise.from,R.rise.to,u)}
    for(const track of R.tracks){
      const q=sample(track,time,R.step);if(!q)continue;
      if(track.kind==='bot'){
        const v=L.view.get(track.id);if(!v)continue;
        const moved=q.x-v.x;v.air=!q.end&&Math.abs(q.vy)>2;if(Math.abs(moved)<200)v.turn+=moved/12;v.x=q.x;v.y=q.y;
      }else if(!q.end)L.shots.push({id:track.id,kind:track.kind,...q});
    }
    playEvents(L,time);
    for(const v of L.view.values()){
      if(v.recoilAt!=null)v.recoil=clamp(1-(time-v.recoilAt)/260,0,1);
      if(v.bouncy&&time-v.bouncyAt>4000)v.bouncy=false;
      v.face=v.fx.frozen&&v.face==='idle'?'frozen':time-(v.hurtAt??-9999)<900?'hurt':v.face==='hurt'?'idle':v.face;
      if(time<900)v.hurtAt=v.hurtAt>time?undefined:v.hurtAt;
    }
  }else if(canAim(L)){L.view.get(L.meId).angle=aimed(L).angle}
  else if(game.myAction)L.view.get(L.meId).angle=game.myAction.angle;
  camera(L,dt);
  const {s,ox,oy,area}=L.cam,x0=-ox/s,x1=(L.w-ox)/s,y0=-oy/s,y1=(L.h-oy)/s;
  c.setTransform(L.dpr,0,0,L.dpr,0,0);
  c.fillStyle='#0b1020';c.fillRect(0,0,L.w,L.h);
  c.translate(ox,oy);c.scale(s,s);
  // Achtergrond beweegt trager mee dan het veld en vult altijd het hele scherm.
  const drift=L.zoomed?(L.camera.cx-640)*.25:0,cover=Math.max(1,(x1-x0+80)/2560,(y1-y0)/1700);
  c.drawImage(backdrop(L),640+drift-1280*cover,720-1720*cover,2560*cover,1900*cover);
  const still=reducedMotion?0:t,theme=game.map.theme,field=arena(L);
  c.drawImage(field.c,-100,-100,1480,880);drawScars(L,c);if(game.map.teleport)drawTeleporters(c,L.water,still);
  if(!game.map.teleport){c.fillStyle='#00000042';if(x0<-70)c.fillRect(x0,y0,-70-x0,y1-y0);if(x1>1350)c.fillRect(1350,y0,x1-1350,y1-y0)}

  for(const p of L.pickups||[]){const age=(now-p.born)/350;drawPickup(c,p.kind,p.x,p.y,t,age<1?.3+.7*age:1)}
  if(L.replay)drawHazards(L,c,now-L.replay.start,t,y0);

  if(game.phase==='aim')drawGuide(L,c,t);
  for(const p of game.players){
    const v=L.view.get(p.id);if(!v?.alive)continue;
    const me=p.id===L.meId,dying=v.hp<=0,clock=L.replay?now-L.replay.start:0;
    // Inveren bij de landing, uitrekken bij de afzet.
    const landed=L.replay&&v.squashAt!=null?(clock-v.squashAt)/300:1,left=L.replay&&v.jumpAt!=null?(clock-v.jumpAt)/240:1;
    const squash=reducedMotion?0:landed>=0&&landed<1?.26*Math.cos(landed*Math.PI*1.5)*(1-landed):left>=0&&left<1?-.16*(1-left):0;
    drawShadow(L,c,v);
    if(v.ghostAt!=null&&clock-v.ghostAt<4000){drawSwarm(c,v.x,v.y,t);continue}
    if(v.leap)drawLeap(c,v,t,false);
    drawBot(c,p.bot,{x:v.x,y:v.y+(L.replay?0:Math.sin(t*2.4+p.index)*.6),angle:v.angle,color:COLORS[p.index],face:dying?'hurt':v.fx.frozen&&!L.replay?'frozen':v.face,t:t+p.index,turn:v.turn,recoil:v.recoil,outline:me?'#fff':COLORS[p.index],squash,wear:clamp(1-v.hp/p.maxHp*1.7,0,1),light:LIGHT[theme]});
    if(v.fx.frozen){c.globalAlpha=.4;c.fillStyle='#a5e9ff';c.beginPath();c.roundRect(v.x-34,v.y-36,68,64,12);c.fill();c.globalAlpha=1}
    if(v.fx.armor){c.strokeStyle='#6db1ff';c.lineWidth=3;c.globalAlpha=.55+.25*Math.sin(t*4);c.beginPath();c.arc(v.x,v.y-3,42,0,TAU);c.stroke();c.globalAlpha=1}
    if(v.fx.poisoned&&Math.random()<dt*5)L.particles.push({k:'spark',x:v.x+(Math.random()-.5)*40,y:v.y-10,vx:0,vy:-45,r:3.5,life:.9,max:.9,color:'#a6ff5c'});
    if(v.fx.damage&&Math.random()<dt*7)L.particles.push({k:'spark',x:v.x+(Math.random()-.5)*46,y:v.y+16,vx:0,vy:-70,r:2.6,life:.7,max:.7,color:'#ff9a3a'});
    if(v.leap)drawLeap(c,v,t,true);
    if(v.fx.rooted){c.save();c.lineCap='round';for(const [col,l] of [[INK,8],['#d99a55',4.6]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.ellipse(v.x,v.y+6,33,9,-.08,0,TAU);c.stroke();c.beginPath();c.ellipse(v.x,v.y+15,32,8,.08,0,TAU);c.stroke()}c.restore()}
    if(v.bouncy){glow(c,v.x,v.y,50,'#ffd75e',.55);c.strokeStyle='#ffe28a';c.lineWidth=3;c.beginPath();c.arc(v.x,v.y-2,40,0,TAU);c.stroke()}
    if(v.shield!=null)drawShield(c,v.x,v.y,v.shield,t);
    if(dying){glow(c,v.x,v.y,60,'#ff3b2b',.5+.5*Math.sin(t*30));if(Math.random()<dt*30)smoke(L,v.x,v.y-20,60,true)}
  }
  if(L.replay)drawShows(L,c,now-L.replay.start,t);
  drawTails(L,c,dt);
  for(const q of L.shots){
    const moving=Math.hypot(q.vx,q.vy)>1;if(moving)L.trails.set(q.id,Math.atan2(q.vy,q.vx));
    if(moving&&['missile','rocket','cluster','clusterlet','drill','shark','lion'].includes(q.kind)&&Math.random()<dt*50)smoke(L,q.x,q.y,16);
    drawShot(c,q.kind,q.x,q.y,L.trails.get(q.id)??0,moving?t:0,q.kind==='clusterlet'?1:1.1);
  }
  drawParticles(L,c,dt);
  drawLiquid(c,theme,L.water,x0-20,x1,y1+10,still);
  drawAir(c,theme,x0,Math.max(y0,-300),x1,L.water,still);
  vignette(L,c);
  drawLabels(L,c,s,ox,oy,dt,area,t);
  drawMini(L,c);
}

// Stormbal en draaikolk om een springende bot.
function drawLeap(c,v,t,front){
  if(v.leap==='slam'){
    if(!front)return glow(c,v.x,v.y,66,'#5fb8ff',.7);
    c.save();c.translate(v.x,v.y-2);c.rotate(v.turn);
    for(let i=0;i<10;i++){c.rotate(TAU/10);c.beginPath();c.moveTo(35,-6);c.lineTo(48,0);c.lineTo(35,6);c.closePath();c.fillStyle='#e0823f';c.fill();c.strokeStyle=INK;c.lineWidth=2;c.stroke()}
    c.strokeStyle=INK;c.lineWidth=9;c.beginPath();c.arc(0,0,36,0,TAU);c.stroke();c.strokeStyle='#a39a8c';c.lineWidth=5;c.stroke();c.restore();
  }else if(v.leap==='whirl'){
    if(!front)return glow(c,v.x,v.y,60,'#1fd8d0',.6);
    c.save();c.lineCap='round';c.strokeStyle='#8dfff2';for(let i=0;i<3;i++){c.globalAlpha=.85-i*.2;c.lineWidth=5-i;c.beginPath();c.ellipse(v.x,v.y-14+i*16,44-i*7,13,0,t*11+i*2,t*11+i*2+3.8);c.stroke()}c.restore();
  }
}
function vignette(L,c){
  const {w,h}=L.cam.area;c.setTransform(L.dpr,0,0,L.dpr,0,0);
  const g=c.createRadialGradient(w/2,h*.52,Math.min(w,h)*.42,w/2,h*.52,Math.hypot(w,h)*.6);g.addColorStop(0,'#04061000');g.addColorStop(1,'#04061094');c.fillStyle=g;c.fillRect(0,0,L.w,L.h);
}
function drawHazards(L,c,time,t,top){
  const R=L.replay;
  for(const w of R.wells){
    const u=(time-w.t)/1150;if(u<0||u>=1)continue;
    glow(c,w.x,w.y,w.r*.85,'#7a26d8',.5);c.save();c.translate(w.x,w.y);c.strokeStyle='#d8a6ff';
    for(let i=0;i<7;i++){const r=w.r*(1-((u*2.2+i/7)%1));c.globalAlpha=.7*(1-r/w.r)+.1;c.lineWidth=3;c.beginPath();c.arc(0,0,r,t*8+i,t*8+i+3.6);c.stroke()}
    c.restore();c.globalAlpha=1;c.fillStyle='#07020e';c.beginPath();c.arc(w.x,w.y,20+Math.sin(t*20)*2,0,TAU);c.fill();c.strokeStyle='#c98bff';c.lineWidth=3;c.stroke();
  }
  const b=L.beacon;
  if(b&&time>=b.t&&time<b.t+1500){const g=c.createLinearGradient(0,b.y,0,b.y-520);g.addColorStop(0,'#ff2f49');g.addColorStop(1,'#ff2f4900');c.globalAlpha=.3+.12*Math.sin(t*22);c.fillStyle=g;c.fillRect(b.x-95,top,190,b.y-top+8);c.globalAlpha=1;drawShot(c,'pointer',b.x,b.y,0,t)}
  if(R.strike!=null&&time-R.strike<900){c.fillStyle='#ff2f49';c.globalAlpha=.13+.1*Math.sin(t*20);c.fillRect(-900,top,3200,1800);c.globalAlpha=1}
}

// Aanvallen zonder projectiel tonen het gebied dat ze raken.
function drawReach(L,c,p,w,bot,angle,power,t){
  const cos=Math.cos(angle),sin=Math.sin(angle),{world,water}=L.game;
  const zone=()=>{c.fillStyle='#ffffff24';c.fill();c.strokeStyle='#fff';c.lineWidth=2.5;c.setLineDash([10,8]);c.lineDashOffset=reducedMotion?0:-t*26;c.stroke();c.setLineDash([])};
  c.beginPath();
  if(w.kind==='beam'){
    const l=190+bot.accuracy*70,half=world.radius*.5+w.width;c.save();c.translate(p.x,p.y-6);c.rotate(angle);
    const g=c.createLinearGradient(30,0,l,0);g.addColorStop(0,'#ffffff80');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(34,-half/2,l,half);
    c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([14,10]);c.lineDashOffset=reducedMotion?0:-t*40;c.beginPath();c.moveTo(34,0);c.lineTo(l,0);c.stroke();c.restore();
  }else if(w.kind==='tail'){c.arc(p.x+cos*70,p.y+sin*56,w.range,0,TAU);zone()}
  else if(w.kind==='roar'){c.arc(p.x,p.y,w.range,0,TAU);zone()}
  else if(w.kind==='whip'){c.moveTo(p.x,p.y);c.arc(p.x,p.y,w.range,angle-.99,angle+.99);c.closePath();zone()}
  else if(w.kind==='blink'){
    const r=world.radius,tx=clamp(p.x+cos*w.reach*power,r,world.w-r),ty=clamp(p.y+sin*w.reach*power,r+12,water-r-6);
    // Zelfde regel als de server: in een platform landen kan niet.
    let x=p.x,y=p.y;for(let u=1;u>0;u-=.04){const a=mix(p.x,tx,u),b=mix(p.y,ty,u);if(L.game.map.platforms.every(([l,top,ww,hh])=>Math.hypot(a-clamp(a,l,l+ww),b-clamp(b,top,top+hh))>=r-1)){x=a;y=b;break}}
    c.moveTo(p.x,p.y);c.lineTo(x,y);c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([4,12]);c.lineCap='round';c.stroke();c.setLineDash([]);
    c.globalAlpha*=.55;drawBot(c,p.bot,{x,y,angle,color:COLORS[p.index],outline:'#fff'});
  }else return false;
  return true;
}
// Stralen, zwiepen, wolken en bliksem bovenop de bots.
function drawShows(L,c,time,t){
  for(const f of L.replay.fx){
    const u=(time-f.t)/f.life;if(u<0||u>=1)continue;const v=f.bot;
    if(f.e==='charge')glow(c,v.x+Math.cos(v.angle)*44,v.y-6+Math.sin(v.angle)*44,18+34*u,'#8df6ff',.5+.5*u);
    else if(f.e==='beam')beam(c,f.x+Math.cos(f.a)*46,f.y+Math.sin(f.a)*46,f.a,1700,(f.w+6)*(1-u)**.7,f.w>8?'#ff9a3a':'#4fdcff',t);
    else if(f.e==='tail')swipe(c,v.x,v.y,f.a,92,u);
    else if(f.e==='roar')rings(c,v.x,v.y,f.r,u);
    else if(f.e==='gas')cloud(c,f.x,f.y-14,f.r,u,reducedMotion?0:t);
    else if(f.e==='bolt'){c.globalAlpha=1-u*u;drawBolt(c,f.x+30,-420,f.x,f.y,Math.floor(time/45),7*(1-u*.6));glow(c,f.x,f.y,70*(1-u),'#7df3ff',.9);c.globalAlpha=1}
    else if(f.e==='whip'){c.globalAlpha=Math.min(1,(1-u)*3);const ends=f.hits.length?f.hits:[{x:v.x+Math.cos(f.a)*f.r,y:v.y+Math.sin(f.a)*f.r}];for(const q of ends)lash(c,v.x+Math.cos(f.a)*24,v.y-8,q.x,q.y+4,Math.min(1,u/.36));c.globalAlpha=1}
  }
}

// Richtlijn: bot met meer precisie ziet een langer stuk van de baan.
function drawGuide(L,c,t){
  const p=mine(L),{game}=L;if(!p?.alive)return;
  const chosen=game.myAction||{weapon:L.weapon,...aimed(L)},w=game.catalog.weapons[chosen.weapon],bot=game.catalog.bots[p.bot];
  const {angle,power}=chosen,cos=Math.cos(angle),sin=Math.sin(angle),dim=game.myAction||L.pending?.5:1;
  c.globalAlpha=dim;
  if(w.kind==='shield'){drawShield(c,p.x,p.y,angle,t,.75);c.globalAlpha=1;return}
  if(drawReach(L,c,p,w,bot,angle,power,t)){c.globalAlpha=1;return}
  const jump=Boolean(w.leap),float=w.kind==='bat',v=(jump?bot.jump:w.speed)*power;
  let x=p.x+(jump?0:cos*(game.world.radius+12)),y=p.y+(jump?0:-6+sin*(game.world.radius+12)),vx=cos*v*(float?1/power:1),vy=sin*v*(float?1/power:1);
  const horizon=(jump?.3:.22)+bot.accuracy*(jump?.1:.12),dt=1/60,keep=1-game.world.drag[jump?'bot':'shot']*dt,radius=jump?game.world.radius:8;
  let lastX=x,lastY=y,n=0;const pulse=reducedMotion?0:t*5;
  for(let time=0;time<horizon;time+=dt){
    if(!float){vx*=keep;vy=vy*keep+game.world.gravity*dt}x+=vx*dt;y+=vy*dt;
    if(game.map.teleport)if(x<0)x+=game.world.w;else if(x>game.world.w)x-=game.world.w;
    if(w.kind!=='drill'&&time>.05&&game.map.platforms.some(([a,b,ww,hh])=>x+radius*.8>a&&x-radius*.8<a+ww&&y+radius*.8>b&&y-radius*.8<b+hh))break;
    if(Math.hypot(x-lastX,y-lastY)>=(jump?26:30)){lastX=x;lastY=y;n++;const q=Math.max(2.4,6-n*.18)*(1+.16*Math.sin(n*.9-pulse));c.beginPath();c.arc(x,y,q,0,TAU);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2.4;c.stroke();c.fill()}
  }
  if(jump){c.globalAlpha=.4*dim;drawBot(c,p.bot,{x,y,angle,color:COLORS[p.index]});}
  else drawShot(c,w.kind,x,y,Math.atan2(vy,vx),0,.9);
  c.globalAlpha=1;
}

// Namen, HP en schadegetallen in schermpixels, zodat ze ook klein leesbaar blijven.
function drawLabels(L,c,s,ox,oy,dt,area,t){
  const {game}=L;c.setTransform(L.dpr,0,0,L.dpr,0,0);
  const size=clamp(15*s+2,10,16);c.textBaseline='middle';
  const placed=[];
  for(const p of [...game.players].sort((a,b)=>(a.id===L.meId)-(b.id===L.meId))){
    const v=L.view.get(p.id);if(!v?.alive)continue;
    v.shownHp=mix(v.shownHp,v.hp,1-Math.exp(-dt*7));
    const wide=size*5.6,real=v.x*s+ox,x=clamp(real,wide/2+4,area.w-wide/2-4);
    if(real<-10||real>area.w+10){
      // Buiten beeld (ingezoomd): alleen een wegwijzer naar deze bot.
      const right=real>0;c.font=`800 ${size}px system-ui,sans-serif`;c.textAlign=right?'right':'left';
      text(c,right?`${p.name} ▶`:`◀ ${p.name}`,right?area.w-6:6,clamp(v.y*s+oy,30,area.h-20),COLORS[p.index],3);continue;
    }let y=(v.y-46)*s+oy-size*.4;
    for(const q of placed)if(Math.abs(q.x-x)<wide&&Math.abs(q.y-y)<size*2.3)y=q.y-size*2.4;
    y=Math.max(size*2+4,y);placed.push({x,y});
    const bar=size*.72;c.fillStyle='#0b0e18e8';c.beginPath();c.roundRect(x-wide/2-2,y-bar/2-2,wide+4,bar+4,5);c.fill();
    // Wit deel = zojuist verloren HP, loopt daarna leeg.
    const shown=clamp(v.shownHp/p.maxHp,0,1),share=Math.min(shown,clamp(v.hp/p.maxHp,0,1)),[light,deep]=share>.5?['#8cf59a','#25a84b']:share>.25?['#ffe07a','#e8920f']:['#ff9a88','#d9281f'];
    if(shown>share){c.fillStyle='#fff';c.beginPath();c.roundRect(x-wide/2,y-bar/2,wide*shown,bar,3);c.fill()}
    if(share>0){const g=c.createLinearGradient(0,y-bar/2,0,y+bar/2);g.addColorStop(0,light);g.addColorStop(1,deep);c.fillStyle=g;c.beginPath();c.roundRect(x-wide/2,y-bar/2,wide*share,bar,3);c.fill()}
    c.font=`900 ${size*.78}px system-ui,sans-serif`;c.textAlign='center';text(c,String(Math.round(v.shownHp)),x,y+.5,'#fff',2.5);
    const ready=game.phase==='aim'&&p.ready?'✓ ':'',off=p.connected?'':'○ ';
    let name=p.id===L.meId?'Jij':p.name;if(name.length>12)name=name.slice(0,11)+'…';
    c.font=`800 ${size}px system-ui,sans-serif`;text(c,ready+off+name,x,y-bar/2-size*.75,ready?'#a8ff9a':COLORS[p.index],3);
    const icons=Object.keys(v.fx).filter(k=>v.fx[k]&&EFFECTS[k]);
    icons.forEach((k,i)=>drawPickup(c,EFFECTS[k][1],x+wide/2+size*.9+i*size*1.3,y-size*.2,0,size/26));
  }
  const me=mine(L);
  if(canAim(L)&&me){
    const {angle,power}=aimed(L),v=L.view.get(me.id),deg=Math.round(-Math.atan2(Math.sin(angle),Math.abs(Math.cos(angle)))*180/Math.PI);
    c.font=`800 ${size}px system-ui,sans-serif`;c.textAlign='center';
    const kind=game.catalog.weapons[L.weapon].kind,label=kind==='roar'?'rondom':UNPOWERED.has(kind)?`${deg}°`:`${deg}° · ${Math.round(power*100)}%`;
    text(c,label,clamp(v.x*s+ox,40,area.w-40),Math.min(area.h-12,(v.y+30)*s+oy+size),'#fff',3.5);
    if(!L.touched&&game.turn<=1){c.font=`800 ${clamp(size*1.1,13,18)}px system-ui,sans-serif`;text(c,'Sleep over het veld om te mikken',area.w/2,area.h*(L.portrait?.3:.24)+Math.sin(t*3)*3,'#fff',4)}
  }
  c.font=`900 ${size*1.5}px system-ui,sans-serif`;c.textAlign='center';
  for(const q of L.texts){q.life-=dt;q.y-=38*dt;c.globalAlpha=clamp(q.life*2,0,1);text(c,q.text,clamp(q.x*s+ox,40,area.w-40),Math.max(20,q.y*s+oy),q.color,4)}
  c.globalAlpha=1;L.texts=L.texts.filter(q=>q.life>0);
  // Projectielen boven het beeld krijgen een pijltje aan de rand.
  for(const q of L.shots){const y=q.y*s+oy,x=q.x*s+ox;if(y<-10&&x>0&&x<area.w){c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.moveTo(x,6);c.lineTo(x-8,18);c.lineTo(x+8,18);c.closePath();c.stroke();c.fill()}}
}
function text(c,value,x,y,color,line){c.lineJoin='round';c.strokeStyle='#0a0c14';c.lineWidth=line;c.strokeText(value,x,y);c.fillStyle=color;c.fillText(value,x,y)}

function drawMini(L){
  const show=L.portrait&&L.game.phase!=='over';L.mini.classList.toggle('hidden',!show);if(!show)return;
  const m=L.mini,c=m.getContext('2d');if(m.width!==320){m.width=320;m.height=180}
  c.setTransform(.25,0,0,.25,0,0);c.clearRect(0,0,1280,720);c.fillStyle='#0b1020cc';c.fillRect(0,0,1280,720);
  c.fillStyle='#ffffff85';for(const [x,y,w,h] of L.game.map.platforms)c.fillRect(x,y,w,Math.max(14,h));
  c.fillStyle=LIQUID[L.game.map.theme][0];c.fillRect(0,L.water,1280,720);
  for(const p of L.pickups||[]){c.fillStyle='#b7ff8a';c.fillRect(p.x-14,p.y-14,28,28)}
  for(const q of L.shots){c.fillStyle='#ffe08a';c.beginPath();c.arc(q.x,q.y,16,0,TAU);c.fill()}
  for(const p of L.game.players){const v=L.view.get(p.id);if(!v?.alive)continue;c.fillStyle=COLORS[p.index];c.beginPath();c.arc(v.x,v.y,34,0,TAU);c.fill();if(p.id===L.meId){c.strokeStyle='#fff';c.lineWidth=12;c.stroke()}}
  if(L.zoomed){const {s,ox,area}=L.cam;c.strokeStyle='#fff';c.lineWidth=8;c.strokeRect(-ox/s,6,area.w/s,708)}
}
