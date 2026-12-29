'use strict';

const {BOARD,GROUPS}=require('./board');
const {isAlive,siblings,ownsGroup,groupBuilt,owned,canBuild,cheapestSale}=require('./rules');

const RESERVE=160;
const missing=(g,i,n)=>siblings(n).filter(k=>k!==n&&g.props[k].owner!==i).length;
const completes=(g,i,n)=>BOARD[n].type==='city'&&missing(g,i,n)===0;
const blocks=(g,i,n)=>g.players.some((p,q)=>q!==i&&isAlive(p)&&completes(g,q,n));

function appraise(g,i,n){
  const factor=completes(g,i,n)?1.9:blocks(g,i,n)?1.35:siblings(n).some(k=>g.props[k].owner===i)?1.1:.9;
  return BOARD[n].price*factor;
}

function bid(g,i,min){
  const p=g.players[i],n=g.auction.prop,limit=Math.min(appraise(g,i,n),p.cash-60);
  if(min>limit) return 0;
  const step=Math.max(10,Math.round(BOARD[n].price/100)*10);
  return Math.floor(Math.min(limit,g.auction.bidder===null?min:min-10+step)/5)*5;
}

// Waarde van iemands bezit bij een denkbeeldige verdeling van eigenaars.
function portfolio(g,owners,i){
  let total=0;
  for(const [group,spaces] of Object.entries(GROUPS)){
    const mine=spaces.filter(n=>owners[n]===i);
    const bonus=group==='line'?1+.15*(mine.length-1):mine.length===spaces.length?2:mine.length>1?1.15:1;
    total+=mine.reduce((sum,n)=>sum+BOARD[n].price,0)*(mine.length?bonus:0);
  }
  return total;
}
function likesTrade(g,trade,i){
  const {from,to,give,get,giveCash,getCash}=trade;
  const before=g.props.map(p=>p?.owner),after=[...before];
  for(const n of give) after[n]=to;
  for(const n of get) after[n]=from;
  const gain=q=>portfolio(g,after,q)-portfolio(g,before,q)+(q===from?getCash-giveCash:giveCash-getCash);
  return gain(i)>Math.max(0,gain(i===from?to:from))*.35;
}

function findTrade(g,i){
  const me=g.players[i];
  for(const n of g.props.keys()){
    const other=g.props[n]?.owner;
    if(other==null||other===i||!completes(g,i,n)||groupBuilt(g,n)) continue;
    // Ruil liefst een vak dat de ander zelf nodig heeft, anders cash.
    const wanted=owned(g,i).find(k=>completes(g,other,k)&&BOARD[k].group!==BOARD[n].group&&!ownsGroup(g,i,k)&&!groupBuilt(g,k));
    const offers=[];
    if(wanted!==undefined) for(const cash of [0,100,200,300]) offers.push({give:[wanted],giveCash:cash});
    offers.push({give:[],giveCash:Math.round(BOARD[n].price*.19)*10});
    for(const offer of offers){
      const trade={from:i,to:other,get:[n],getCash:0,...offer};
      if(me.cash-trade.giveCash>=100&&likesTrade(g,trade,i)&&likesTrade(g,trade,other))
        return {...trade,to:g.players[other].id};
    }
  }
  return null;
}

function decide(g,i){
  const p=g.players[i];
  if(g.phase==='trade') return [likesTrade(g,g.trade,i)?'accept':'decline'];
  if(g.phase==='debt') return ['sell',{prop:cheapestSale(g,i)}];
  if(g.phase==='buy'){
    const n=p.pos,price=BOARD[n].price,need=completes(g,i,n)||blocks(g,i,n)?0:80;
    return [p.cash-price>=need?'buy':'pass'];
  }
  if(g.phase==='pick'){
    const free=[...g.props.keys()].filter(n=>g.props[n]?.owner===null&&p.cash-60>=BOARD[n].price/2)
      .sort((a,b)=>appraise(g,i,b)-appraise(g,i,a))[0];
    return free===undefined?['skip']:['auction',{prop:free}];
  }
  if(g.turn>=p.nextOffer&&g.tradesLeft){
    p.nextOffer=g.turn+4*g.players.length;
    const trade=findTrade(g,i);
    if(trade) return ['trade',trade];
  }
  const site=owned(g,i).filter(n=>canBuild(g,i,n)&&p.cash-BOARD[n].upgrade>=RESERVE)
    .sort((a,b)=>g.props[a].level-g.props[b].level||BOARD[b].price-BOARD[a].price)[0];
  if(site!==undefined) return ['build',{prop:site}];
  // Laat in het spel is een nachtje cel juist veilig.
  if(p.jail&&p.cash>300&&g.props.some(q=>q&&q.owner===null)) return ['bail'];
  return ['roll'];
}

module.exports={bid,decide,likesTrade,findTrade};
