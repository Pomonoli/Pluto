const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../games/dominoes/server');
const {layout}=require('../games/dominoes/layout.js');
const players=n=>Array.from({length:n},(_,i)=>({id:String(i),name:'Player '+i,isNpc:false}));
const make=n=>engine.createGame(players(n));
const view=(g,id)=>engine.serialize(g,id,new Map(g.players.map(p=>[p.id,true])));
const act=(g,action,data={})=>engine.handleAction(g,g.players[g.turnIndex].id,action,{turn:g.turn,...data});

for(const n of [2,3,4]) test(n+' spelers spelen tot 100 met afgeschermde handen en hervatten',()=>{
  const g=make(n);
  assert.equal(g.stock.length,28-7*n);
  assert.ok(g.players.every(p=>p.hand.length===7));
  const deck=g.players.flatMap(p=>p.hand).concat(g.stock);
  assert.equal(new Set(deck).size,28);
  assert.ok(deck.every(t=>/^[0-6]{2}$/.test(t)&&t[0]<=t[1]));
  for(let i=0;!g.gameOver;i++){
    assert.ok(i<3000);
    if(g.resumeAt){
      const round=g.round;
      assert.ok(engine.tick(g,g.resumeAt));
      assert.equal(g.round,round+1);
      continue;
    }
    const before=g.turnIndex,id=g.players[before].id;
    const v=view(g,id);
    const rejoined=view(JSON.parse(JSON.stringify(g)),id);
    assert.ok(rejoined.remainingMs<=v.remainingMs);
    assert.deepEqual(rejoined,{...v,remainingMs:rejoined.remainingMs});
    assert.deepEqual(v.hand,g.players[before].hand);
    assert.ok(v.players.every(p=>!p.hand));
    assert.equal(typeof v.stock,'number');
    const tile=v.hand.find(t=>v.choices[t].length);
    if(tile) act(g,'play',{tile,side:v.choices[tile][0]});
    else act(g,v.stock?'draw':'pass');
    if(!g.resumeAt&&!g.gameOver && g.turn!==v.turn) assert.equal(g.turnIndex,(before+1)%n);
    assert.ok(g.chain.every((t,j)=>!j||g.chain[j-1][1]===t[0]));
    assert.equal(g.chain.length+g.stock.length+g.players.reduce((s,p)=>s+p.hand.length,0),28);
  }
  assert.equal(engine.results(g).filter(p=>p.won&&p.score>=100).length,1);
});

function position(hand,other,stock=[]){
  const g=make(2);
  g.turnIndex=0;
  g.chain=['12'];
  g.players[0].hand=hand;
  g.players[1].hand=other;
  g.stock=stock;
  return g;
}

test('ongeldige zetten veranderen niets, ook bij verlopen beurt of vreemde hand',()=>{
  const g=position(['13'],['22'],['00']);
  const before=structuredClone(g);
  assert.throws(()=>engine.handleAction(g,'1','play',{turn:g.turn,tile:'22',side:'right'}));
  for(const data of [{tile:'22',side:'right'},{tile:'13',side:'right'},{tile:'13',side:'left',turn:0}]){
    assert.throws(()=>act(g,'play',data));
  }
  for(const action of ['pass','draw','score']) assert.throws(()=>act(g,action));
  assert.deepEqual(g,before);
  act(g,'play',{tile:'13',side:'left'});
  assert.deepEqual(g.chain,['31','12']);
  assert.equal(g.players[0].score,4);
});

test('trek tot eerste match, pas alleen zonder voorraad en zonder zet',()=>{
  const g=position(['33'],['22'],['00','25','44']);
  assert.throws(()=>act(g,'pass'));
  act(g,'draw');
  assert.deepEqual(g.stock,['00']);
  assert.deepEqual(g.players[0].hand,['33','44','25']);
  assert.equal(g.turnIndex,0);
  const h=position(['33'],['22'],['00']);
  act(h,'draw');
  assert.equal(h.turnIndex,1);
  const j=position(['33'],['22']);
  act(j,'pass');
  assert.equal(j.turnIndex,1);
});

test('blokkade trekt eigen ogen af, gelijke laagste scoort nul',()=>{
  for(const [other,score] of [['66',6],['06',0]]){
    const g=position(['13','15'],[other]);
    g.chain=['14'];
    act(g,'play',{tile:'13',side:'left'});
    assert.equal(g.players[0].score,score);
    assert.ok(g.resumeAt);
  }
});

test('timer en NPC gebruiken dezelfde legregels',()=>{
  const g=position(['15','36'],['25']);
  g.players[1].isNpc=true;
  assert.equal(engine.tick(g,g.deadline-1),false);
  engine.tick(g,g.deadline);
  engine.tick(g,g.deadline);
  assert.deepEqual(g.chain,['25','51','12']);
  assert.equal(g.players[1].score,9);
});

test('alle ketenlengtes passen en overlappen nergens, ook met dwarse dubbels in bochten',()=>{
  for(const [w,h] of [[190,135],[220,440],[360,280],[950,320]]){
    for(let n=1;n<=28;n++) for(let phase=0;phase<8;phase++){
      const chain=Array.from({length:n},(_,i)=>(i+phase)%4===0?'55':'12');
      const boxes=layout(chain,w,h);
      assert.equal(boxes.length,n);
      boxes.forEach((b,i)=>{
        assert.ok(b.x>=b.w/2&&b.y>=b.h/2&&b.x+b.w/2<=w&&b.y+b.h/2<=h);
        for(const a of boxes.slice(0,i)){
          assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.y-b.y)>=(a.h+b.h)/2);
        }
      });
    }
  }
});
