'use strict';

const {randomInt}=require('node:crypto');
const {BOARD,GROUPS,MAX_LEVEL,rentTable}=require('./board');

const money=n=>'$'+String(n).replace(/\B(?=(\d{3})+$)/g,'.');
const isAlive=p=>!p.bankrupt;
const siblings=n=>GROUPS[BOARD[n].group];
const ownsGroup=(g,i,n)=>siblings(n).every(k=>g.props[k].owner===i);
const groupBuilt=(g,n)=>siblings(n).some(k=>g.props[k].level);

function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=randomInt(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

function rentOf(g,n){
  const {owner,level}=g.props[n],table=rentTable(BOARD[n]);
  if(BOARD[n].type==='line') return table[siblings(n).filter(k=>g.props[k].owner===owner).length-1];
  return table[ownsGroup(g,owner,n)?level+1:0];
}

const owned=(g,i)=>g.props.flatMap((prop,n)=>prop?.owner===i?[n]:[]);
const invested=(g,i)=>owned(g,i).reduce((sum,n)=>sum+BOARD[n].price+g.props[n].level*(BOARD[n].upgrade||0),0);
const worth=(g,i)=>g.players[i].cash+invested(g,i);
// De bank koopt alles terug aan halve prijs.
const liquid=(g,i)=>invested(g,i)/2;
const sellValue=(g,n)=>(g.props[n].level?BOARD[n].upgrade:BOARD[n].price)/2;

const valid=(g,i,n)=>Number.isInteger(n)&&g.props[n]?.owner===i;
const canBuild=(g,i,n)=>valid(g,i,n)&&BOARD[n].type==='city'&&g.props[n].level<MAX_LEVEL&&
  ownsGroup(g,i,n)&&g.players[i].cash>=BOARD[n].upgrade;
const canTrade=(g,i,n)=>valid(g,i,n)&&!groupBuilt(g,n);
const canSell=(g,i,n)=>valid(g,i,n)&&(g.props[n].level>0||!groupBuilt(g,n));

// Eerst losse vakken, dan gebouwen, dan pas volledige groepen.
function cheapestSale(g,i){
  const cost=n=>sellValue(g,n)+(g.props[n].level?500:ownsGroup(g,i,n)?1000:0);
  return owned(g,i).filter(n=>canSell(g,i,n)).sort((a,b)=>cost(a)-cost(b))[0];
}

module.exports={money,isAlive,siblings,ownsGroup,groupBuilt,shuffle,rentOf,owned,worth,liquid,sellValue,canBuild,canTrade,canSell,cheapestSale};
