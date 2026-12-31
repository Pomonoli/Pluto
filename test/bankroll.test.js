const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../games/bankroll/server');
const {BOARD}=require('../games/bankroll/board');
const {worth,rentOf}=require('../games/bankroll/rules');

const make=(n=3,npc=false,options)=>engine.createGame(Array.from({length:n},(_,i)=>({id:String(i),name:'Speler '+i,isNpc:npc})),options);
const view=(g,id)=>engine.serialize(g,id,new Map(g.players.map(p=>[p.id,true])));
const act=(g,i,action,data)=>engine.handleAction(g,String(i),action,data);
const own=(g,i,...spaces)=>spaces.forEach(n=>{g.props[n].owner=i});
function first(g){g.turnIndex=0;g.phase='roll';g.deadline=Date.now()+60000;return g}
// Zet speler 0 op een vak en laat de server het vak afhandelen.
function land(g,pos,path=[pos-1,pos]){
  first(g);
  g.players[0].pos=pos;
  g.move={id:++g.moveId,player:0,path,die:1,ms:0};
  g.phase='moving';
  engine.tick(g,g.deadline=Date.now());
}

test('het bord heeft 28 vakken met vier hoeken en vier lijnen',()=>{
  assert.equal(BOARD.length,28);
  assert.deepEqual([0,7,14,21].map(n=>BOARD[n].type),['start','card','jail','auction']);
  assert.equal(BOARD.filter(s=>s.type==='line').length,4);
});

for(const n of [2,3,4]) test(n+' NPC’s spelen een volledige partij zonder ongeldige stand',()=>{
  for(let round=0;round<8;round++){
    const g=make(n,true);
    for(let i=0;!g.gameOver;i++){
      assert.ok(i<20000,'partij eindigt');
      engine.tick(g,g.phase==='auction'?Math.min(g.deadline,g.npcAt):g.deadline);
      assert.ok(g.players.every(p=>Number.isInteger(p.cash)&&p.cash>=0));
      assert.ok(g.props.every(p=>!p||p.owner===null||!g.players[p.owner].bankrupt));
    }
    const results=engine.results(g);
    assert.equal(results.filter(r=>r.won).length,1);
    assert.equal(results.find(r=>r.won).placement,1);
    assert.deepEqual(results.map(r=>r.placement).sort(),[1,2,3,4].slice(0,n));
  }
});

test('gooien verplaatst de pion en alleen de actieve speler mag handelen',()=>{
  const g=first(make());
  assert.throws(()=>act(g,1,'roll'));
  assert.throws(()=>act(g,0,'buy'));
  assert.throws(()=>act(g,0,'constructor'));
  act(g,0,'roll');
  assert.equal(g.players[0].pos,g.die);
  assert.equal(g.phase,'moving');
  assert.throws(()=>act(g,0,'roll'));
});

test('kopen, huur, volledige groep en gebouwen',()=>{
  const g=make();
  land(g,1);
  act(g,0,'buy');
  assert.equal(g.players[0].cash,1400);
  assert.equal(worth(g,0),1500);
  own(g,1,2);
  land(g,2);
  assert.equal(g.players[0].cash,1390);
  assert.equal(g.players[1].cash,1510);

  own(g,0,2);
  first(g);
  assert.equal(rentOf(g,1),20);
  assert.throws(()=>act(g,0,'build',{prop:3}));
  for(let i=0;i<3;i++) act(g,0,'build',{prop:1});
  assert.throws(()=>act(g,0,'build',{prop:1}),'maximaal drie niveaus');
  assert.equal(rentOf(g,1),200);
  assert.throws(()=>act(g,0,'sell',{prop:2}),'groep heeft nog gebouwen');
  own(g,2,4,11,18);
  assert.equal(rentOf(g,4),140);
});

test('Start passeren geeft salaris, terugzetten en naar de cel gaan niet',()=>{
  const g=make();
  land(g,1,[27,0,1]);
  assert.equal(g.players[0].cash,1700);
  const h=make();
  first(h).phase='card';
  h.players[0].pos=7;
  h.card=require('../games/bankroll/board').CARDS.findIndex(c=>c.jail);
  engine.tick(h,h.deadline=Date.now());
  engine.tick(h,h.deadline);
  assert.equal(h.players[0].pos,14);
  assert.equal(h.players[0].jail,2);
  assert.equal(h.players[0].cash,1500);
});

test('borg laat je meteen vrij en laat je daarna gooien',()=>{
  const g=first(make());
  Object.assign(g.players[0],{pos:14,jail:2});
  act(g,0,'bail');
  assert.equal(g.players[0].cash,1450);
  act(g,0,'roll');
  assert.equal(g.players[0].pos,14+g.die);
});

test('schuld: verkopen betaalt automatisch, anders gaat alles naar de schuldeiser',()=>{
  const g=make();
  own(g,1,26,27,24);
  own(g,0,1,8);
  g.players[0].cash=50;
  land(g,27);
  assert.equal(g.phase,'debt');
  assert.throws(()=>act(g,0,'roll'));
  act(g,0,'sell',{prop:8});
  assert.equal(g.phase,'debt');
  act(g,0,'sell',{prop:1});
  assert.equal(g.phase,'done');
  assert.equal(g.players[0].cash,50+90+50-160);

  own(g,0,1);
  g.players[0].cash=20;
  const creditor=g.players[1].cash;
  land(g,27);
  assert.ok(g.players[0].bankrupt);
  assert.equal(g.props[1].owner,1);
  assert.equal(g.players[1].cash,creditor+20);
  engine.tick(g,g.deadline);
  assert.equal(g.turnIndex,1);
  assert.throws(()=>act(g,0,'roll'));
});

test('veiling: geldige biedingen, opbrengst voor verkoper en eigenaar wisselt',()=>{
  const g=make();
  own(g,0,1);
  own(g,1,8);
  land(g,21);
  assert.throws(()=>act(g,0,'auction',{prop:8}));
  act(g,0,'auction',{prop:1});
  assert.throws(()=>act(g,0,'bid',{amount:50}),'verkoper biedt niet');
  assert.throws(()=>act(g,1,'bid',{amount:45}));
  assert.throws(()=>act(g,1,'bid',{amount:9000}));
  assert.throws(()=>act(g,1,'bid',{amount:NaN}));
  act(g,1,'bid',{amount:50});
  assert.throws(()=>act(g,1,'bid',{amount:60}),'niet tegen jezelf');
  act(g,2,'bid',{amount:80});
  engine.tick(g,g.deadline);
  assert.equal(g.props[1].owner,2);
  assert.deepEqual(g.players.map(p=>p.cash),[1580,1500,1420]);
});

test('ruil: server controleert bezit en cash en voert pas uit na akkoord',()=>{
  const g=first(make());
  own(g,0,1);
  own(g,1,2,8,9);
  const offer={to:'1',give:[1],get:[8],giveCash:100,getCash:0};
  for(const bad of [{to:'0'},{give:[2]},{give:[1,1]},{get:[1]},{giveCash:-5},{giveCash:1e6},{getCash:.5},{give:'x'},{give:[],get:[]}])
    assert.throws(()=>act(g,0,'trade',{...offer,...bad}));
  g.props[9].level=1;
  assert.throws(()=>act(g,0,'trade',offer),'gebouwen blokkeren de groep');
  g.props[9].level=0;
  act(g,0,'trade',offer);
  assert.equal(g.props[1].owner,0);
  assert.throws(()=>act(g,0,'accept'));
  act(g,1,'accept');
  assert.equal(g.props[1].owner,1);
  assert.equal(g.props[8].owner,0);
  assert.deepEqual(g.players.map(p=>p.cash),[1400,1600,1500]);
  assert.equal(g.phase,'roll');
});

test('doelvermogen beëindigt het spel meteen; ongeldige optie valt terug op $7.000',()=>{
  assert.deepEqual(engine.normalizeRoomOptions({target:5}),{target:7000});
  const g=first(make(2,false,{target:4000}));
  g.players[1].cash=3800;
  own(g,1,1);
  land(g,1);
  assert.equal(g.gameOver,false);
  own(g,1,25,27);
  land(g,1);
  assert.equal(g.gameOver,true);
  assert.equal(g.winnerId,'1');
  assert.equal(view(g,'0').turnPlayerId,null);
});

test('wie niet reageert krijgt een automatische zet en daarna een kortere timer',()=>{
  const g=first(make());
  engine.tick(g,g.deadline);
  assert.equal(g.phase,'moving');
  assert.equal(g.players[0].away,true);
  for(let i=0;i<200&&!(g.turnIndex===0&&g.phase==='roll');i++) engine.tick(g,g.phase==='auction'?g.deadline:g.deadline);
  assert.ok(view(g,'0').limitMs<=5000);
});
