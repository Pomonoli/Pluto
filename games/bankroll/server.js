'use strict';

const {randomInt}=require('node:crypto');
const {BOARD,GROUPS,CARDS,MAX_LEVEL,rentTable}=require('./board');
const npc=require('./npc');
const rules=require('./rules');
const {money,isAlive,worth,rentOf,liquid,canBuild,canSell,canTrade}=rules;

const START_CASH=1500,SALARY=200,BAIL=50,JAIL=14,JAIL_TRIES=2,BID_STEP=10,TRADES_PER_TURN=3;
const TARGETS=[4000,7000,10000];
const STEP_MS=230;
const LIMITS={roll:60000,buy:25000,pick:30000,debt:45000,trade:30000};
const THINK={roll:900,buy:1000,pick:1200,debt:1200,trade:1600};
const AWAY_MS=5000;

const current=g=>g.players[g.turnIndex];
const actor=g=>g.phase==='trade'?g.players[g.trade.to]:current(g);

function normalizeRoomOptions(options={}){
  const target=Number(options.target);
  return {target:TARGETS.includes(target)?target:7000};
}

function createGame(players,options={}){
  if(players.length<2||players.length>4) throw Error('Speel met 2 tot 4 spelers.');
  const g={gameKey:'bankroll',target:normalizeRoomOptions(options).target,turn:0,turnIndex:randomInt(players.length),
    phase:'roll',deadline:0,npcAt:0,die:1,move:null,moveId:0,card:null,deck:[],debt:null,auction:null,trade:null,tradesLeft:0,
    message:'',log:[],gameOver:false,winnerId:null,resultText:'',
    props:BOARD.map(space=>space.price?{owner:null,level:0}:null),
    players:players.map(({id,name,isNpc})=>({id,name,isNpc:!!isNpc,cash:START_CASH,pos:0,jail:0,bankrupt:0,away:false,nextOffer:4}))};
  startTurn(g,Date.now());
  say(g,'{'+g.turnIndex+'} begint.');
  return g;
}

// {0}…{3} verwijst naar een speler; de client kleurt die namen in.
function say(g,text){
  g.message=text;
  g.log.unshift(text.replace(/\{(\d)\}/g,(_,i)=>g.players[i].name));
  g.log.length=Math.min(g.log.length,20);
}

function enter(g,phase,now){
  g.phase=phase;
  const p=actor(g);
  g.deadline=now+(p.isNpc?THINK[phase]:p.away?AWAY_MS:LIMITS[phase]);
}
function pause(g,phase,ms,now){g.phase=phase;g.deadline=now+ms}

function startTurn(g,now){
  g.turn++;
  g.card=g.auction=g.trade=g.debt=null;
  g.tradesLeft=TRADES_PER_TURN;
  enter(g,'roll',now);
}
function nextTurn(g,now){
  do g.turnIndex=(g.turnIndex+1)%g.players.length; while(current(g).bankrupt);
  startTurn(g,now);
  say(g,'{'+g.turnIndex+'} '+(current(g).jail?'zit vast. Gooi een even getal of betaal borg.':'is aan de beurt.'));
}
const endTurn=(g,now,ms=1500)=>pause(g,'done',ms,now);

function checkEnd(g){
  if(g.gameOver) return true;
  const alive=g.players.filter(isAlive);
  const best=alive.map(p=>[worth(g,g.players.indexOf(p)),p]).sort((a,b)=>b[0]-a[0])[0];
  if(alive.length>1&&best[0]<g.target) return false;
  g.gameOver=true;
  g.phase='over';
  g.deadline=0;
  g.winnerId=best[1].id;
  g.resultText=best[1].name+(alive.length===1?' blijft als enige over':' wint')+' met een vermogen van '+money(best[0])+'.';
  say(g,g.resultText);
  return true;
}

function travel(g,path,die,now){
  const p=current(g);
  g.move={id:++g.moveId,player:g.turnIndex,path,die,ms:(path.length-1)*STEP_MS};
  p.pos=path.at(-1);
  pause(g,'moving',g.move.ms+(die?750:300),now);
}
function steps(from,count){
  const path=[from],dir=Math.sign(count);
  for(let i=0;i<Math.abs(count);i++) path.push((path.at(-1)+dir+BOARD.length)%BOARD.length);
  return path;
}

function roll(g,now){
  const p=current(g),me='{'+g.turnIndex+'}';
  const die=g.die=randomInt(1,7);
  if(p.jail&&die%2){
    p.jail--;
    say(g,me+' gooit '+die+(p.jail?' en blijft in de cel.':' en komt volgende beurt vrij.'));
    g.move={id:++g.moveId,player:g.turnIndex,path:[p.pos],die,ms:0};
    return endTurn(g,now,1900);
  }
  say(g,me+' gooit '+die+(p.jail?' en is vrij!':'.'));
  p.jail=0;
  g.move=null;
  travel(g,steps(p.pos,die),die,now);
}

function land(g,now){
  const i=g.turnIndex,p=g.players[i],me='{'+i+'}',path=g.move.path,space=BOARD[p.pos];
  const passed=!g.move.back&&path.length>1&&path.slice(1).includes(0);
  if(passed){
    p.cash+=SALARY;
    if(checkEnd(g)) return;
  }
  if(space.price){
    const prop=g.props[p.pos];
    if(prop.owner===null){
      if(p.cash+liquid(g,i)<space.price){
        say(g,me+' kan '+space.name+' niet betalen.');
        return endTurn(g,now);
      }
      say(g,me+' landt op '+space.name+'.');
      return enter(g,'buy',now);
    }
    if(prop.owner===i){
      say(g,me+' is thuis in '+space.name+'.');
      return endTurn(g,now,1000);
    }
    return charge(g,rentOf(g,p.pos),prop.owner,now);
  }
  if(space.type==='card'){
    if(!g.deck.length) g.deck=rules.shuffle(CARDS.map((_,n)=>n));
    g.card=g.deck.pop();
    say(g,me+' trekt een kaart.');
    return pause(g,'card',2900,now);
  }
  if(space.type==='jail'){
    p.jail=JAIL_TRIES;
    say(g,me+' zit in de cel.');
    return endTurn(g,now);
  }
  if(space.type==='auction'){
    if(!lots(g,i).length) return endTurn(g,now);
    say(g,me+' mag een veiling starten.');
    return enter(g,'pick',now);
  }
  say(g,me+' ontvangt '+money(SALARY)+' op Start.');
  endTurn(g,now);
}

function charge(g,amount,to,now,reason='huur'){
  const i=g.turnIndex;
  g.debt={amount,to,reason};
  if(g.players[i].cash>=amount) return settle(g,now);
  if(g.players[i].cash+liquid(g,i)<amount) return goBankrupt(g,now);
  say(g,'{'+i+'} moet '+money(amount)+' betalen en heeft te weinig cash.');
  enter(g,'debt',now);
}
function settle(g,now){
  const {amount,to,reason}=g.debt,i=g.turnIndex;
  g.players[i].cash-=amount;
  if(to!==null) g.players[to].cash+=amount;
  g.debt=null;
  say(g,'{'+i+'} betaalt '+money(amount)+' '+(to===null?'aan de bank.':reason+' aan {'+to+'}.'));
  endTurn(g,now,1900);
}
function goBankrupt(g,now){
  const i=g.turnIndex,p=g.players[i],to=g.debt.to;
  g.props.forEach((prop,n)=>{
    if(prop?.owner!==i) return;
    p.cash+=prop.level*BOARD[n].upgrade/2||0;
    prop.level=0;
    prop.owner=to;
  });
  if(to!==null) g.players[to].cash+=p.cash;
  p.cash=0;
  p.jail=0;
  p.bankrupt=1+g.players.filter(q=>q.bankrupt).length;
  g.debt=null;
  say(g,'{'+i+'} is failliet!'+(to===null?' Alles gaat terug naar de bank.':' {'+to+'} neemt alles over.'));
  endTurn(g,now,2600);
}

function applyCard(g,now){
  const card=CARDS[g.card],i=g.turnIndex,p=g.players[i];
  if(card.to!==undefined){
    travel(g,[p.pos,card.to],0,now);
    g.move.ms=700;
    g.deadline=now+1000;
    g.move.back=!!card.jail;
  }else if(card.step){
    travel(g,steps(p.pos,card.step),0,now);
    g.move.back=card.step<0;
  }else if(card.each){
    let total=0;
    for(const q of g.players) if(q!==p&&isAlive(q)){
      const gift=Math.min(q.cash,card.each);
      q.cash-=gift;
      total+=gift;
    }
    p.cash+=total;
    say(g,'{'+i+'} krijgt '+money(total)+' aan verjaardagsgeld.');
    endTurn(g,now);
  }else{
    const amount=card.repair?-card.repair*g.props.reduce((n,q)=>n+(q?.owner===i?q.level:0),0):card.cash;
    if(amount<0) return charge(g,-amount,null,now);
    p.cash+=amount;
    say(g,'{'+i+'} '+(amount?'ontvangt '+money(amount)+'.':'hoeft niets te betalen.'));
    endTurn(g,now);
  }
}

function buy(g,now){
  const i=g.turnIndex,p=g.players[i],space=BOARD[p.pos];
  if(p.cash<space.price) throw Error('Je hebt niet genoeg cash.');
  p.cash-=space.price;
  g.props[p.pos].owner=i;
  say(g,'{'+i+'} koopt '+space.name+' voor '+money(space.price)+'.');
  endTurn(g,now);
}
function pass(g,now){
  say(g,'{'+g.turnIndex+'} koopt '+BOARD[current(g).pos].name+' niet.');
  endTurn(g,now,1100);
}

function build(g,i,n){
  if(!canBuild(g,i,n)) throw Error('Hier kun je nu niet bouwen.');
  g.players[i].cash-=BOARD[n].upgrade;
  g.props[n].level++;
  say(g,'{'+i+'} bouwt in '+BOARD[n].name+'.');
}
function sell(g,i,n){
  if(!canSell(g,i,n)) throw Error('Dit kun je nu niet verkopen.');
  const prop=g.props[n],value=rules.sellValue(g,n);
  g.players[i].cash+=value;
  if(prop.level) prop.level--;
  else prop.owner=null;
  say(g,'{'+i+'} verkoopt '+(prop.owner===null?BOARD[n].name:'een bouwniveau in '+BOARD[n].name)+' voor '+money(value)+'.');
}
function payIfPossible(g,now){
  if(g.phase==='debt'&&current(g).cash>=g.debt.amount) settle(g,now);
}

// Vrije vakken en eigen bezit zonder gebouwen in de groep.
const lots=(g,i)=>g.props.flatMap((prop,n)=>prop&&(prop.owner===null||canTrade(g,i,n))?[n]:[]);

function startAuction(g,n,now){
  const i=g.turnIndex;
  if(!lots(g,i).includes(n)) throw Error('Dit vak kan niet geveild worden.');
  const seller=g.props[n].owner;
  g.auction={prop:n,seller,start:BOARD[n].price/2,high:0,bidder:null};
  g.phase='auction';
  g.deadline=now+12000;
  g.npcAt=now+1500;
  say(g,'{'+i+'} veilt '+BOARD[n].name+'.');
}
const minBid=a=>a.bidder===null?a.start:a.high+BID_STEP;
const mayBid=(g,i)=>isAlive(g.players[i])&&i!==g.auction.seller&&i!==g.auction.bidder&&g.players[i].cash>=minBid(g.auction);
function bid(g,i,amount,now){
  if(!mayBid(g,i)) throw Error('Je kunt nu niet bieden.');
  if(!Number.isInteger(amount)||amount<minBid(g.auction)||amount%5||amount>g.players[i].cash) throw Error('Ongeldig bod.');
  Object.assign(g.auction,{high:amount,bidder:i});
  g.deadline=Math.max(g.deadline,now+6000);
  g.npcAt=now+800+randomInt(900);
  say(g,'{'+i+'} biedt '+money(amount)+'.');
}
function closeAuction(g,now){
  const {prop,seller,high,bidder}=g.auction;
  if(bidder===null) say(g,'Geen bod op '+BOARD[prop].name+'.');
  else{
    g.players[bidder].cash-=high;
    if(seller!==null) g.players[seller].cash+=high;
    g.props[prop].owner=bidder;
    say(g,'{'+bidder+'} wint '+BOARD[prop].name+' voor '+money(high)+'.');
  }
  g.auction=null;
  endTurn(g,now,1900);
}
function tickAuction(g,now){
  if(now>=g.deadline){closeAuction(g,now);return true}
  if(now<g.npcAt) return false;
  const able=g.players.map((_,i)=>i).filter(i=>mayBid(g,i));
  const bids=able.filter(i=>g.players[i].isNpc).map(i=>[i,npc.bid(g,i,minBid(g.auction))]).filter(b=>b[1]);
  if(bids.length){
    const [i,amount]=bids[randomInt(bids.length)];
    bid(g,i,amount,now);
    return true;
  }
  g.npcAt=Infinity;
  // Niemand kan of wil nog bieden: niet laten wachten.
  if(!able.some(i=>!g.players[i].isNpc&&!g.players[i].away)&&g.deadline>now+1500){
    g.deadline=now+1500;
    return true;
  }
  return false;
}

function propose(g,data,now){
  const from=g.turnIndex,to=g.players.findIndex(p=>p.id===data.to);
  if(!g.tradesLeft) throw Error('Je hebt deze beurt genoeg voorstellen gedaan.');
  if(to<0||to===from||!isAlive(g.players[to])) throw Error('Kies een andere speler.');
  const list=(value,owner)=>{
    if(!Array.isArray(value)||value.length>BOARD.length||new Set(value).size!==value.length||
      !value.every(n=>Number.isInteger(n)&&canTrade(g,owner,n))) throw Error('Deze vakken kun je niet ruilen.');
    return [...value];
  };
  const cash=(value,owner)=>{
    if(!Number.isInteger(value)||value<0||value>g.players[owner].cash) throw Error('Ongeldig bedrag.');
    return value;
  };
  const trade={from,to,give:list(data.give,from),get:list(data.get,to),giveCash:cash(data.giveCash,from),getCash:cash(data.getCash,to)};
  if(!trade.give.length&&!trade.get.length) throw Error('Kies minstens één vak.');
  g.tradesLeft--;
  g.trade=trade;
  say(g,'{'+from+'} doet {'+to+'} een voorstel.');
  enter(g,'trade',now);
}
function answer(g,accept,now){
  const {from,to,give,get,giveCash,getCash}=g.trade;
  if(accept){
    for(const n of give) g.props[n].owner=to;
    for(const n of get) g.props[n].owner=from;
    g.players[from].cash+=getCash-giveCash;
    g.players[to].cash+=giveCash-getCash;
  }
  say(g,'{'+to+'} '+(accept?'aanvaardt':'weigert')+' het voorstel van {'+from+'}.');
  g.trade=null;
  enter(g,'roll',now);
}

function bail(g,now){
  const p=current(g);
  if(!p.jail||p.cash<BAIL) throw Error('Je kunt geen borg betalen.');
  p.cash-=BAIL;
  p.jail=0;
  say(g,'{'+g.turnIndex+'} betaalt '+money(BAIL)+' borg.');
  enter(g,'roll',now);
}

// Acties van de speler die aan zet is, per fase.
const ACTIONS={
  roll:{roll,bail,trade:(g,now,d)=>propose(g,d,now),
    build:(g,now,d)=>build(g,g.turnIndex,d.prop),sell:(g,now,d)=>sell(g,g.turnIndex,d.prop)},
  buy:{buy,pass,sell:(g,now,d)=>sell(g,g.turnIndex,d.prop)},
  pick:{auction:(g,now,d)=>startAuction(g,d.prop,now),skip:(g,now)=>{say(g,'{'+g.turnIndex+'} veilt niets.');endTurn(g,now,900)}},
  debt:{sell:(g,now,d)=>{sell(g,g.turnIndex,d.prop);payIfPossible(g,now)}},
  trade:{accept:(g,now)=>answer(g,true,now),decline:(g,now)=>answer(g,false,now)}
};

function perform(g,action,data,now){
  const allowed=ACTIONS[g.phase];
  if(!allowed||!Object.hasOwn(allowed,action)) throw Error('Dat kan nu niet.');
  allowed[action](g,now,data);
}

function handleAction(g,id,action,data={}){
  const now=Date.now(),i=g.players.findIndex(p=>p.id===id),p=g.players[i];
  if(g.gameOver||!p||p.isNpc||!isAlive(p)) throw Error('Je kunt nu niets doen.');
  data=data&&typeof data==='object'?data:{};
  if(g.phase==='auction'){
    if(action!=='bid') throw Error('Er loopt een veiling.');
    bid(g,i,data.amount,now);
  }else{
    if(actor(g)!==p) throw Error('Je bent niet aan de beurt.');
    perform(g,action,data,now);
  }
  p.away=false;
  checkEnd(g);
}

// Wat er gebeurt als de bedenktijd om is.
const FALLBACK={roll:['roll'],buy:['pass'],pick:['skip'],trade:['decline']};

function tick(g,now=Date.now()){
  if(g.gameOver) return false;
  if(g.phase==='auction'){
    const changed=tickAuction(g,now);
    if(changed) checkEnd(g);
    return changed;
  }
  if(now<g.deadline) return false;
  if(g.phase==='moving') land(g,now);
  else if(g.phase==='card') applyCard(g,now);
  else if(g.phase==='done'){if(!checkEnd(g)) nextTurn(g,now)}
  else{
    const p=actor(g);
    if(!p.isNpc) p.away=true;
    const [action,data={}]=p.isNpc?npc.decide(g,g.players.indexOf(p)):
      g.phase==='debt'?['sell',{prop:rules.cheapestSale(g,g.turnIndex)}]:FALLBACK[g.phase];
    const before=g.phase;
    perform(g,action,data,now);
    if(g.phase===before&&(action==='build'||action==='sell')) g.deadline=now+700;
  }
  checkEnd(g);
  return true;
}

function serialize(g,id,connected){
  const i=g.players.findIndex(p=>p.id===id);
  const waiting=!g.gameOver&&!['moving','card','done'].includes(g.phase);
  const who=waiting&&g.phase!=='auction'?actor(g):null;
  const timed=waiting&&(g.phase==='auction'||!who.isNpc);
  const mine=i>=0&&who===g.players[i];
  return {kind:g.gameKey,gameOver:g.gameOver,resultText:g.resultText,winnerId:g.winnerId,target:g.target,
    turn:g.turn,turnPlayerId:g.gameOver?null:current(g).id,actorId:who?.id??null,phase:g.phase,
    remainingMs:timed?Math.max(0,g.deadline-Date.now()):0,
    limitMs:timed?(g.phase==='auction'?12000:who.away?AWAY_MS:LIMITS[g.phase]):0,
    board:BOARD,rents:BOARD.map(space=>space.price?rentTable(space):null),
    props:g.props.map((prop,n)=>prop&&{...prop,rent:prop.owner===null?0:rentOf(g,n),
      canBuild:mine&&g.phase==='roll'&&canBuild(g,i,n),
      canSell:mine&&['roll','buy','debt'].includes(g.phase)&&canSell(g,i,n),
      canAuction:mine&&g.phase==='pick'&&lots(g,i).includes(n),
      canTrade:prop.owner!==null&&canTrade(g,prop.owner,n),
      sellValue:prop.owner===null?0:rules.sellValue(g,n)}),
    players:g.players.map((p,n)=>({id:p.id,name:p.name,isNpc:p.isNpc,cash:p.cash,pos:p.pos,jail:p.jail,
      bankrupt:!!p.bankrupt,worth:worth(g,n),connected:p.isNpc||!!connected.get(p.id)})),
    die:g.die,move:g.move,card:g.phase==='card'?CARDS[g.card].text:null,debt:g.debt,trade:g.trade,tradesLeft:g.tradesLeft,
    auction:g.auction&&{...g.auction,min:minBid(g.auction),canBid:i>=0&&mayBid(g,i)},
    bail:BAIL,maxLevel:MAX_LEVEL,message:g.message,log:g.log};
}

function results(g){
  // Failliete spelers eindigen achter alle anderen; wie het langst overleeft staat hoger.
  const rank=g.players.map((p,i)=>p.id===g.winnerId?Infinity:p.bankrupt?p.bankrupt-10:worth(g,i));
  return g.players.map((p,i)=>{
    const placement=1+rank.filter(r=>r>rank[i]).length,won=p.id===g.winnerId;
    return {playerId:p.id,placement,score:worth(g,i),won,outcome:won?'Wint':p.bankrupt?'Failliet':'Verliest'};
  });
}

module.exports={createGame,handleAction,tick,serialize,results,normalizeRoomOptions};
