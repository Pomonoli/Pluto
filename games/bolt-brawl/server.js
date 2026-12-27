'use strict';

const {W,H,GRAVITY,DRAG,BOT_RADIUS,WATER,WEAPONS,BOTS,PICKUPS,MAPS}=require('./data');
const {simulate,LAUNCH}=require('./sim');

const PICK_MS=60000,AIM_MS=45000,GRACE_MS=900,REPLAY_TAIL_MS=900;
const STRIKE_FROM=3,FLOOD_FROM=13;
const BOT_KEYS=Object.keys(BOTS);
const pick=list=>list[Math.floor(Math.random()*list.length)];

function createGame(roomPlayers){
  if(roomPlayers.length<2||roomPlayers.length>4)throw new Error('Speel met 2 tot 4 spelers.');
  const now=Date.now();
  const game={
    gameKey:'bolt-brawl',phase:'pick',turn:0,gameOver:false,resultText:'',log:[],
    mapIndex:Math.floor(Math.random()*MAPS.length),water:WATER,pickups:[],nextPickup:1,
    strike:0,rise:0,replay:null,deadline:now+PICK_MS,
    players:roomPlayers.map(({id,name,isNpc},index)=>({
      id,name,isNpc,index,bot:null,x:0,y:0,hp:0,maxHp:0,alive:true,outTurn:0,dealt:0,cd:{},fx:{},action:null,
      actAt:isNpc?now+600+Math.random()*1800:0
    }))
  };
  return game;
}

const living=game=>game.players.filter(p=>p.alive);
const map=game=>MAPS[game.mapIndex];
const weaponsOf=p=>['jump','missile',...BOTS[p.bot].weapons];
const isJump=key=>Boolean(WEAPONS[key].leap);
const stuck=p=>p.fx.frozen||p.fx.rooted;
const AMMO_START=3,AMMO_MAX=WEAPONS.revolver.ammo;
const usable=(p,key)=>weaponsOf(p).includes(key)&&!p.cd[key]&&!(stuck(p)&&isJump(key));

function choose(game,p,bot){
  p.bot=BOTS[bot]?bot:pick(BOT_KEYS);
  if(game.players.every(q=>q.bot))startBattle(game);
}

function startBattle(game){
  const spawns=map(game).spawns.map(([x,y])=>({x,y:y-BOT_RADIUS}));
  // Met twee spelers begin je aan weerskanten; daarna worden de plekken geschud.
  const spots=game.players.length===2?spawns.slice(0,2):spawns;
  for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]}
  game.players.forEach((p,i)=>{
    const {hp,weapons}=BOTS[p.bot];
    Object.assign(p,spots[i],{hp,maxHp:hp,cd:Object.fromEntries(weapons.map(k=>[k,0])),fx:{},ammo:weapons.includes('revolver')?AMMO_START:0});
  });
  game.log.unshift(`Het gevecht begint op ${map(game).name}.`);
  beginTurn(game);
}

function beginTurn(game,now=Date.now()){
  game.turn++;
  game.phase='aim';
  game.replay=null;
  game.deadline=now+AIM_MS;
  // Luchtaanvallen komen willekeurig; vanaf beurt 13 stijgt ook het water, zodat een potje altijd eindigt.
  game.strike=game.turn>=STRIKE_FROM&&Math.random()<(game.turn>=10?.55:.28)?4+Math.floor(game.turn/3):0;
  game.rise=game.turn>=FLOOD_FROM?45:0;
  for(const p of game.players){
    p.action=null;
    p.actAt=p.isNpc&&p.alive?now+1200+Math.random()*2800:0;
  }
}

function parseAction(p,data){
  const weapon=String(data?.weapon||'');
  if(!Object.hasOwn(WEAPONS,weapon)||!weaponsOf(p).includes(weapon))throw new Error('Dit wapen heeft je bot niet.');
  if(p.cd[weapon])throw new Error('Dit wapen is nog aan het afkoelen.');
  if(p.fx.rooted&&isJump(weapon))throw new Error('Je bot zit vast en kan niet springen.');
  if(p.fx.frozen&&isJump(weapon))throw new Error('Je bot is bevroren en kan niet springen.');
  const angle=Number(data.angle),power=Number(data.power);
  if(!Number.isFinite(angle)||!Number.isFinite(power))throw new Error('Mik eerst.');
  const action={weapon,angle:Math.atan2(Math.sin(angle),Math.cos(angle)),power:Math.max(.15,Math.min(1,power))};
  const fuse=WEAPONS[weapon].fuse;
  if(fuse)action.fuse=Math.max(fuse[0],Math.min(fuse[1],Math.round(Number(data.fuse))||fuse[0]));
  return action;
}

const fighters=game=>living(game).map(p=>({id:p.id,bot:p.bot,x:p.x,y:p.y,hp:p.hp,maxHp:p.maxHp,cd:{...p.cd},fx:{...p.fx},ammo:p.ammo}));
const world=game=>({map:map(game),water:game.water,bots:fighters(game),pickups:game.pickups.map(p=>({...p}))});

function resolve(game,now=Date.now()){
  const state=world(game),actions={};
  for(const p of living(game))if(p.action){
    actions[p.id]=p.action;
    if(p.cd[p.action.weapon]!==undefined)state.bots.find(b=>b.id===p.id).cd[p.action.weapon]=WEAPONS[p.action.weapon].cooldown;
  }
  const {duration,step,tracks,events}=simulate(state,actions,{strike:game.strike,rise:game.rise});
  game.phase='replay';
  game.replay={startedAt:now,duration,step,tracks,events,actions,
    // De uitkomst blijft op de server tot iedereen de beurt gezien heeft.
    after:{water:state.water,pickups:state.pickups,
      bots:state.bots.map(({id,x,y,hp,cd,fx,ammo,dead,dealt})=>({id,x,y,hp,cd,fx,ammo,dead,dealt}))}};
  game.deadline=now+duration+REPLAY_TAIL_MS;
}

function finishTurn(game,now=Date.now()){
  const {after}=game.replay;
  game.water=after.water;
  game.pickups=after.pickups;
  for(const b of after.bots){
    const p=game.players.find(q=>q.id===b.id);
    p.x=b.x;p.y=b.y;p.hp=b.hp;p.dealt+=b.dealt;
    for(const k of Object.keys(b.cd))p.cd[k]=Math.max(0,b.cd[k]-1);
    if(BOTS[p.bot].weapons.includes('revolver'))p.ammo=Math.min(AMMO_MAX,b.ammo+1);
    p.fx={};
    for(const [k,n] of Object.entries(b.fx)){
      const left=k.endsWith('Vial')?n:n-1;
      if(left>0)p.fx[k]=left;
    }
    if(b.dead){
      p.alive=false;p.hp=0;p.outTurn=game.turn;p.action=null;
      game.log.unshift(`${p.name} is uitgeschakeld.`);
    }
  }
  game.pickups=game.pickups.filter(p=>p.y+BOT_RADIUS<game.water);
  const left=living(game);
  if(left.length<=1){
    const winners=champions(game);
    game.gameOver=true;
    game.phase='over';
    game.replay=null;
    game.strike=game.rise=0;
    game.resultText=winners.length===1?`${winners[0].name} wint Bolt Brawl.`:`${winners.map(p=>p.name).join(' en ')} gaan samen ten onder en delen de winst.`;
    game.log.unshift(game.resultText);
    return;
  }
  dropPickup(game);
  beginTurn(game,now);
}

// Blijft niemand over, dan winnen de bots die in de laatste beurt uitvielen.
function champions(game){
  const left=living(game);
  if(left.length)return left;
  const last=Math.max(...game.players.map(p=>p.outTurn));
  return game.players.filter(p=>p.outTurn===last);
}

function dropPickup(game){
  if(game.pickups.length>=3||Math.random()>.6)return;
  const {platforms}=map(game);
  for(let attempt=0;attempt<30;attempt++){
    const [x,y,w]=pick(platforms.filter(r=>r[2]>=100));
    const spot={x:Math.round(x+30+Math.random()*(w-60)),y:y-16};
    const covered=platforms.some(r=>spot.x>r[0]-16&&spot.x<r[0]+r[2]+16&&r[1]<spot.y&&r[1]+r[3]>spot.y-30);
    if(covered||spot.x<20||spot.x>W-20||y>game.water-20)continue;
    if([...living(game),...game.pickups].some(p=>Math.hypot(p.x-spot.x,p.y-spot.y)<90))continue;
    game.pickups.push({id:game.nextPickup++,kind:pick(Object.keys(PICKUPS)),...spot});
    return;
  }
}

function handleAction(game,playerId,action,data={}){
  if(game.gameOver)throw new Error('Het spel is afgelopen.');
  const p=game.players.find(q=>q.id===playerId);
  if(!p||p.isNpc)throw new Error('Je speelt niet mee.');
  if(action==='pick'){
    if(game.phase!=='pick'||p.bot)throw new Error('Je bot staat al vast.');
    if(data.bot!=='random'&&!Object.hasOwn(BOTS,String(data.bot)))throw new Error('Onbekende bot.');
    return choose(game,p,data.bot);
  }
  if(!['lock','unlock'].includes(action))throw new Error('Onbekende actie.');
  if(game.phase!=='aim'||data.turn!==game.turn)throw new Error('Deze beurt is al gestart.');
  if(!p.alive)throw new Error('Je bot is uitgeschakeld.');
  if(action==='unlock'){p.action=null;return}
  p.action=parseAction(p,data);
  if(living(game).every(q=>q.action))resolve(game);
}

function tick(game,now=Date.now()){
  if(game.gameOver)return false;
  if(game.phase==='pick'){
    const waiting=game.players.filter(p=>!p.bot);
    const next=now>=game.deadline?waiting[0]:waiting.find(p=>p.isNpc&&now>=p.actAt);
    if(!next)return false;
    choose(game,next,'random');
    return true;
  }
  if(game.phase==='aim'){
    if(now>=game.deadline+GRACE_MS){resolve(game,now);return true}
    // Eén NPC per tick, zodat het rekenwerk de server niet lang bezet houdt.
    const npc=living(game).find(p=>p.isNpc&&!p.action&&now>=p.actAt);
    if(!npc)return false;
    npc.action=npcAction(game,npc);
    if(living(game).every(q=>q.action))resolve(game,now);
    return true;
  }
  if(now<game.deadline)return false;
  finishTurn(game,now);
  return true;
}

// ---- NPC ----
// Probeert willekeurige acties uit in dezelfde simulatie en neemt met wat mikfout de beste.
const DIRECT=new Set(['beam','bullet','bat','tail','whip','shark']); // hiermee mikt een NPC ook recht op zijn doel
function npcAction(game,p){
  const enemies=living(game).filter(q=>q!==p),bot=BOTS[p.bot];
  const nearest=q=>Math.min(...enemies.map(e=>Math.hypot(e.x-q.x,e.y-q.y)));
  const roofed=q=>map(game).platforms.some(([x,y,w])=>q.x>x-10&&q.x<x+w+10&&y<q.y-BOT_RADIUS);
  const start=nearest(p);
  let best=null;

  function consider(action){
    const state=world(game);
    simulate(state,{[p.id]:action},{record:false,extras:false});
    const me=state.bots.find(b=>b.id===p.id);
    let value=0;
    for(const b of state.bots){
      if(b===me)continue;
      const before=enemies.find(e=>e.id===b.id).hp;
      value+=(before-b.hp)+(b.dead?35:0)+(b.fx.rooted?8:0);
    }
    value-=(p.hp-me.hp)*1.3+(me.dead?400:0)+Math.max(0,me.y-(game.water-game.rise-40))*3;
    value+=(me.picked||0)*(p.hp<p.maxHp*.6?26:18);
    if(WEAPONS[action.weapon].kind==='ghost')value+=p.hp<p.maxHp*.45?14:2;
    // Een half leeg magazijn alleen gebruiken als het echt iets oplevert.
    if(action.weapon==='revolver')value-=(AMMO_MAX-p.ammo)*2;
    if(isJump(action.weapon)){
      value+=Math.min(8,(start-nearest(me))*.02);
      if(game.strike)value+=roofed(me)?10:-2;
    }
    if(!best||value>best.value)best={value,action};
  }

  for(const weapon of weaponsOf(p)){
    if(!usable(p,weapon)||WEAPONS[weapon].kind==='shield')continue;
    const samples=weapon==='jump'?16:32;
    for(let i=0;i<samples;i++){
      const target=pick(enemies),side=target.x<p.x?Math.PI:0,lift=Math.random()*1.35-.12;
      const direct=DIRECT.has(WEAPONS[weapon].kind)&&i%2===0,angle=weapon==='jump'||WEAPONS[weapon].kind==='blink'?-Math.PI/2+(Math.random()-.5)*2.6
        :direct?Math.atan2(target.y-p.y,target.x-p.x)+(Math.random()-.5)*.12:side?Math.PI+lift:-lift;
      const fuse=WEAPONS[weapon].fuse;
      consider({weapon,angle,power:.35+Math.random()*.65,...(fuse&&{fuse:fuse[0]+Math.floor(Math.random()*4)})});
    }
  }
  const shield=weaponsOf(p).find(k=>WEAPONS[k].kind==='shield');
  if(shield&&usable(p,shield)&&(!best||best.value<14||(p.hp<50&&Math.random()<.45))){
    const threat=enemies.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
    return {weapon:shield,angle:game.strike?-Math.PI/2:Math.atan2(threat.y-p.y-90,threat.x-p.x),power:1};
  }
  const action=best?.action||{weapon:'missile',angle:-Math.PI/4,power:.7};
  const noise=(Math.random()+Math.random()-1)*(.26-.03*bot.accuracy);
  return {...action,angle:action.angle+noise*.7,power:Math.max(.15,Math.min(1,action.power+noise*.6))};
}

// ---- Client ----
function serialize(game,requesterId,connected){
  const now=Date.now(),me=game.players.find(p=>p.id===requesterId);
  const picking=game.phase==='pick';
  let replay=null;
  if(game.replay){
    const {startedAt,after,...shown}=game.replay;
    replay={...shown,elapsedMs:Math.max(0,now-startedAt)};
  }
  return {
    kind:game.gameKey,phase:game.phase,turn:game.turn,gameOver:game.gameOver,resultText:game.resultText,
    world:{w:W,h:H,gravity:GRAVITY,drag:DRAG,radius:BOT_RADIUS,launch:LAUNCH},
    map:map(game),water:game.water,catalog:{bots:BOTS,weapons:WEAPONS,pickups:PICKUPS},
    strike:Boolean(game.strike),rise:Boolean(game.rise),floodIn:Math.max(0,FLOOD_FROM-game.turn),
    remainingMs:game.gameOver||game.phase==='replay'?0:Math.max(0,game.deadline-now),
    players:game.players.map(p=>({
      id:p.id,name:p.name,isNpc:p.isNpc,index:p.index,connected:p.isNpc||Boolean(connected.get(p.id)),
      // Keuzes van anderen blijven geheim tot iedereen vastligt.
      ready:picking?Boolean(p.bot):Boolean(p.action),bot:picking&&p!==me?null:p.bot,
      x:Math.round(p.x),y:Math.round(p.y),hp:p.hp,maxHp:p.maxHp,alive:p.alive,dealt:p.dealt,cd:p.cd,fx:p.fx,ammo:p.ammo||0
    })),
    pickups:game.pickups,replay,myAction:me?.action||null,log:game.log.slice(0,12)
  };
}

function results(game){
  const winners=champions(game);
  const rank=p=>p.alive?Infinity:p.outTurn;
  return game.players.map(p=>{
    const won=winners.length===1&&winners[0]===p;
    return {
      playerId:p.id,placement:1+game.players.filter(q=>rank(q)>rank(p)).length,score:p.dealt,won,moves:game.turn,
      outcome:won?'Wint':winners.includes(p)?'Gelijkspel':'Verliest'
    };
  });
}

module.exports={createGame,handleAction,serialize,tick,results,npcAction,resolve,finishTurn};
