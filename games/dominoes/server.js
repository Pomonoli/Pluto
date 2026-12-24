'use strict';

const {randomInt}=require('node:crypto');
const current=g=>g.players[g.turnIndex];
const pips=t=>Number(t[0])+Number(t[1]);
const weight=t=>(t[0]===t[1]?200:0)+10*pips(t)+Number(t[1]);

function createGame(players){
  if(players.length<2 || players.length>4) throw Error('Speel met 2 tot 4 spelers.');
  const g={gameKey:'dominoes',round:0,turn:0,gameOver:false,resultText:'',log:[],
    players:players.map(({id,name,isNpc})=>({id,name,isNpc,score:0}))};
  deal(g,Date.now());
  return g;
}

function beginTurn(g,now){
  g.log.length=Math.min(12,g.log.length);
  g.turn++;
  g.deadline=now+(current(g).isNpc?1150:60000);
}

function deal(g,now){
  g.round++;
  g.resultText="";
  g.resumeAt=0;
  g.chain=[];
  const deck=g.stock=[];
  for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) deck.push(''+a+b);
  for(let i=deck.length-1;i>0;i--){
    const j=randomInt(i+1);
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  g.opening=null;
  g.players.forEach((p,i)=>{
    p.hand=deck.splice(-7);
    for(const tile of p.hand){
      if(!g.opening || weight(tile)>weight(g.opening)){
        g.opening=tile;
        g.turnIndex=i;
      }
    }
  });
  beginTurn(g,now);
}

function sides(g,tile){
  if(!g.chain.length) return tile===g.opening?['start']:[];
  const options=[];
  if(tile.includes(g.chain[0][0])) options.push('left');
  if(tile.includes(g.chain.at(-1)[1])) options.push('right');
  return options;
}

function playable(g,p){
  return p.hand.some(t=>sides(g,t).length);
}

function finishRound(g,now){
  const totals=g.players.map(p=>p.hand.reduce((n,t)=>n+pips(t),0));
  const low=Math.min(...totals);
  const winner=g.players[totals.indexOf(low)];
  const blocked=current(g).hand.length>0;
  const tied=blocked && totals.filter(n=>n===low).length>1;
  const scorer=blocked?winner:current(g);
  const points=totals.reduce((a,b)=>a+b,0)-2*low;
  if(!tied) scorer.score+=points;
  g.resultText=tied?'Geblokkeerd · gelijkspel, geen punten':
    (blocked?'Geblokkeerd · ':'')+scorer.name+' +'+points+' pt';
  g.log.unshift('Ronde '+g.round+' · '+g.resultText);
  g.deadline=0;
  if(scorer.score>=100){
    g.gameOver=true;
    g.resultText=scorer.name+' wint met '+scorer.score+' punten.';
  }else g.resumeAt=now+4000;
}

function advance(g,now){
  if(!current(g).hand.length || (!g.stock.length && !g.players.some(p=>playable(g,p)))){
    finishRound(g,now);
    return;
  }
  g.turnIndex=(g.turnIndex+1)%g.players.length;
  beginTurn(g,now);
}

function move(g,action,{tile,side},now){
  const p=current(g);
  if(action==='play'){
    const index=p.hand.indexOf(tile);
    if(index<0 || !sides(g,tile).includes(side)) throw Error('Ongeldige steen of aansluiting.');
    p.hand.splice(index,1);
    const reverse=tile[1]+tile[0];
    if(side==='left') g.chain.unshift(tile[1]===g.chain[0][0]?tile:reverse);
    else g.chain.push(side==='start'||tile[0]===g.chain.at(-1)[1]?tile:reverse);
    g.log.unshift(p.name+' legt '+tile[0]+'–'+tile[1]+'.');
  }else if(action==='draw' && g.stock.length && !playable(g,p)){
    const before=p.hand.length;
    do p.hand.push(g.stock.pop()); while(g.stock.length && !playable(g,p));
    g.log.unshift(p.name+' trekt '+(p.hand.length-before)+'×.');
    if(playable(g,p)){
      if(p.isNpc) g.deadline=now+900;
      return;
    }
  }else if(action==='pass' && !g.stock.length && !playable(g,p)){
    g.log.unshift(p.name+' past.');
  }else throw Error('Ongeldige actie.');
  advance(g,now);
}

function handleAction(g,id,action,data={}){
  const now=Date.now();
  if(g.gameOver || g.resumeAt || current(g).id!==id || current(g).isNpc ||
    data.turn!==g.turn || now>=g.deadline) throw Error('Niet jouw beurt.');
  move(g,action,data,now);
}

function tick(g,now=Date.now()){
  if(g.gameOver) return false;
  if(g.resumeAt){
    if(now<g.resumeAt) return false;
    deal(g,now);
  }else{
    if(now<g.deadline) return false;
    const tile=current(g).hand.filter(t=>sides(g,t).length).sort((a,b)=>pips(b)-pips(a))[0];
    if(tile) move(g,'play',{tile,side:sides(g,tile)[0]},now);
    else move(g,g.stock.length?'draw':'pass',{},now);
  }
  return true;
}

function serialize(g,id,connected){
  const me=g.players.find(p=>p.id===id);
  const active=g.gameOver||g.resumeAt?null:current(g);
  const hand=me?.hand||[];
  return {kind:g.gameKey,gameOver:g.gameOver,resultText:g.resultText,round:g.round,
    paused:!!g.resumeAt,turn:g.turn,turnPlayerId:active?.id??null,
    remainingMs:active&&!active.isNpc?Math.max(0,g.deadline-Date.now()):0,
    players:g.players.map(({id,name,isNpc,score,hand})=>({id,name,isNpc,score,
      connected:isNpc||!!connected.get(id),count:hand.length})),
    chain:g.chain,stock:g.stock.length,hand,log:g.log.slice(0,12),
    choices:me && me===active?Object.fromEntries(hand.map(t=>[t,sides(g,t)])):{}};
}

function results(g){
  return g.players.map(p=>{
    const placement=1+g.players.filter(q=>q.score>p.score).length;
    return {playerId:p.id,placement,score:p.score,won:placement===1,outcome:placement===1?'Wint':'Verliest'};
  });
}

module.exports={createGame,handleAction,tick,serialize,results};
