const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../games/bolt-brawl/server');
const {simulate}=require('../games/bolt-brawl/sim');
const {MAPS,BOTS,WEAPONS,BOT_RADIUS,WATER}=require('../games/bolt-brawl/data');
const {resultsForGame}=require('../src/results');

const seats=(n,isNpc=false)=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Speler '+i,isNpc}));
const view=(g,id)=>engine.serialize(g,id,new Map(g.players.map(p=>[p.id,true])));
const FLAT={name:'Test',theme:'jungle',platforms:[[-200,600,1700,120]],spawns:[]};
const bot=(id,key,x,extra={})=>({id,bot:key,x,y:600-BOT_RADIUS,hp:BOTS[key].hp,maxHp:BOTS[key].hp,cd:Object.fromEntries(BOTS[key].weapons.map(w=>[w,0])),fx:{},...extra});
const run=(bots,actions={},options={},extra={})=>{
  const state={map:FLAT,water:WATER,bots,pickups:[],...extra};
  return{...simulate(state,actions,options),state,get:id=>state.bots.find(b=>b.id===id)};
};
const has=(result,name)=>result.events.some(e=>e.e===name);

function battle(bots,mapIndex=1){
  const g=engine.createGame(seats(bots.length));g.mapIndex=mapIndex;
  bots.forEach((b,i)=>engine.handleAction(g,'p'+i,'pick',{bot:b}));
  g.strike=0;return g;
}
const lock=(g,id,data={})=>engine.handleAction(g,id,'lock',{turn:g.turn,weapon:'missile',angle:-1.4,power:.2,...data});

for(const n of [2,3,4])test(`${n} NPC's spelen op elke arena een volledig gevecht uit`,()=>{
  for(let mapIndex=0;mapIndex<MAPS.length;mapIndex++){
    const g=engine.createGame(seats(n,true));g.mapIndex=mapIndex;
    let now=Date.now();
    for(let i=0;!g.gameOver;i++){
      assert.ok(i<2000,'het gevecht eindigt');
      now=g.phase==='replay'?g.deadline:now+1000;
      engine.tick(g,now);
      for(const p of g.players)assert.ok(p.hp>=0&&p.hp<=p.maxHp&&Number.isFinite(p.x+p.y));
    }
    assert.ok(g.turn<=30);
    const results=resultsForGame('bolt-brawl',g,1000),first=results.filter(r=>r.placement===1);
    assert.ok(first.length>=1);
    assert.equal(results.filter(r=>r.won).length,first.length===1?1:0);
    assert.equal(results.every(r=>r.draw),first.length>1);
  }
});

test('botkeuze en acties van anderen blijven geheim tot iedereen vastligt',()=>{
  const g=engine.createGame(seats(2));
  engine.handleAction(g,'p0','pick',{bot:'rakker'});
  assert.equal(view(g,'p0').players[0].bot,'rakker');
  assert.equal(view(g,'p1').players[0].bot,null);
  assert.equal(view(g,'p1').players[0].ready,true);
  assert.throws(()=>engine.handleAction(g,'p0','pick',{bot:'pixel'}));
  assert.throws(()=>engine.handleAction(g,'p1','pick',{bot:'toString'}));
  engine.handleAction(g,'p1','pick',{bot:'random'});
  assert.equal(g.phase,'aim');
  lock(g,'p0',{angle:-1.234});
  assert.ok(!JSON.stringify(view(g,'p1')).includes('-1.234'));
  assert.equal(view(g,'p0').myAction.weapon,'missile');
  engine.handleAction(g,'p0','unlock',{turn:g.turn});
  assert.equal(view(g,'p1').players[0].ready,false);
  lock(g,'p0',{angle:-1.234});lock(g,'p1');
  const shown=view(g,'p1');
  assert.equal(shown.phase,'replay');
  assert.equal(shown.replay.actions.p0.angle,-1.234);
  assert.equal(shown.replay.after,undefined,'de uitkomst lekt niet vooraf uit');
});

test('ongeldige acties veranderen niets',()=>{
  const g=battle(['pixel','bunker']),before=structuredClone(g);
  for(const data of [{weapon:'grenade'},{weapon:'__proto__'},{angle:NaN},{power:'veel'},{turn:99}])assert.throws(()=>lock(g,'p0',data));
  assert.throws(()=>engine.handleAction(g,'vreemd','lock',{turn:1}));
  assert.deepEqual(g,before);
  g.players[0].fx.frozen=1;
  assert.throws(()=>lock(g,'p0',{weapon:'jump'}),/bevroren/);
  assert.throws(()=>lock(g,'p0',{weapon:'bouncejump'}),/bevroren/);
  lock(g,'p0',{power:50});assert.equal(g.players[0].action.power,1);
  lock(g,'p1',{weapon:'bouncer',fuse:99});
  assert.equal(g.replay.actions.p1.fuse,8);
});

test('een speciaal wapen is pas na zijn afkoeltijd opnieuw klaar',()=>{
  const g=battle(['rakker','bunker']);
  lock(g,'p0',{weapon:'shield'});lock(g,'p1');
  for(let wait=WEAPONS.shield.cooldown-1;wait>0;wait--){
    engine.finishTurn(g);
    assert.equal(g.players[0].cd.shield,wait);
    assert.throws(()=>lock(g,'p0',{weapon:'shield'}),/afkoelen/);
    lock(g,'p0');lock(g,'p1');
  }
  engine.finishTurn(g);
  lock(g,'p0',{weapon:'shield'});
});

test('de replay eindigt precies waar de volgende beurt begint',()=>{
  const g=battle(['pixel','schaar']);
  lock(g,'p0',{weapon:'jump',angle:-1.1,power:.8});lock(g,'p1',{angle:-2.5,power:.8});
  const {tracks,duration,after}=g.replay;
  assert.ok(duration<30000);
  for(const b of after.bots)if(!b.dead){
    const track=tracks.find(t=>t.id===b.id);
    assert.deepEqual(track.p.slice(-2),[Math.round(b.x),Math.round(b.y)]);
  }
  assert.equal(engine.tick(g,g.deadline-1),false);
  assert.equal(engine.tick(g,g.deadline),true);
  assert.equal(g.phase,'aim');assert.equal(g.turn,2);
});

test('wie niets bevestigt slaat de beurt over na de tijdslimiet',()=>{
  const g=battle(['pixel','bunker']);
  lock(g,'p0');
  assert.equal(engine.tick(g,g.deadline),false);
  assert.equal(engine.tick(g,g.deadline+1000),true);
  assert.equal(g.phase,'replay');
  assert.deepEqual(Object.keys(g.replay.actions),['p0']);
});

test('een raket doet schade, versterkt door boost en gehalveerd door pantser',()=>{
  const shot={a:{weapon:'missile',angle:-.05,power:1}};
  const hit=(mine={},theirs={})=>{const r=run([bot('a','pixel',300,{fx:mine}),bot('b','pixel',450,{fx:theirs})],shot);return r.get('b').maxHp-r.get('b').hp};
  const base=hit();
  assert.ok(base>=20&&base<=WEAPONS.missile.damage,`schade ${base}`);
  assert.ok(Math.abs(hit({damage:2})-base*1.5)<=1);
  assert.ok(Math.abs(hit({},{armor:2})-base*.5)<=1);
});

test('een schild kaatst een raket terug naar de schutter',()=>{
  const shot={weapon:'missile',angle:-.05,power:1};
  const r=run([bot('a','pixel',300),bot('b','rakker',480)],{a:shot,b:{weapon:'shield',angle:Math.PI,power:1}});
  assert.ok(has(r,'reflect'));
  assert.equal(r.get('b').hp,r.get('b').maxHp);
  const away=run([bot('a','pixel',300),bot('b','rakker',480)],{a:shot,b:{weapon:'shield',angle:0,power:1}});
  assert.ok(away.get('b').hp<away.get('b').maxHp,'aan de open kant beschermt het schild niet');
});

test('alleen de boorraket gaat door een muur',()=>{
  const map={...FLAT,platforms:[...FLAT.platforms,[400,300,40,300]]};
  const damage=weapon=>{const r=run([bot('a','schaar',300),bot('b','bunker',560)],{a:{weapon,angle:-.12,power:1}},{},{map});return r.get('b').maxHp-r.get('b').hp};
  assert.equal(damage('missile'),0);
  assert.ok(damage('drill')>20);
});

test('speciale wapens doen wat hun uitleg belooft',()=>{
  const fire=(key,weapon,extra={})=>run([bot('a',key,200),bot('b','bunker',640)],{a:{weapon,angle:-.8,power:.72,...extra}});
  assert.equal(fire('bunker','pointer').tracks.filter(t=>t.kind==='rocket').length,3);
  assert.equal(fire('pixel','cluster').tracks.filter(t=>t.kind==='clusterlet').length,5);
  const well=fire('schaar','well');
  assert.ok(has(well,'well'));assert.ok(Math.abs(well.get('b').x-640)>15,'het zwarte gat verplaatst de bot');
  const bomb=run([bot('a','bunker',200)],{a:{weapon:'bouncer',angle:-1.1,power:.5,fuse:3}});
  assert.ok(Math.abs(bomb.events.find(e=>e.e==='boom').t-3350)<100);
  const ram=run([bot('a','pixel',300),bot('b','bunker',420)],{a:{weapon:'bouncejump',angle:-.4,power:1}});
  assert.ok(has(ram,'bump'));assert.ok(ram.get('b').hp<ram.get('b').maxHp);
});

test('water en de zijkant schakelen uit; een teleporter brengt je naar de overkant',()=>{
  const ledge={...FLAT,platforms:[[100,600,200,40]]},jump={a:{weapon:'jump',angle:-.7,power:1}};
  assert.equal(run([bot('a','schaar',270)],jump,{},{map:ledge}).events.find(e=>e.e==='dead').c,'water');
  const left={a:{weapon:'jump',angle:-2.4,power:1}};
  assert.equal(run([bot('a','schaar',40)],left).events.find(e=>e.e==='dead').c,'out');
  const wrapped=run([bot('a','schaar',40)],left,{},{map:{...FLAT,teleport:true}});
  assert.ok(has(wrapped,'tele'));assert.ok(!wrapped.get('a').dead&&wrapped.get('a').x>400);
});

test('een uitgeschakelde bot ontploft en beschadigt zijn buren',()=>{
  const r=run([bot('a','pixel',300,{hp:1,fx:{poisoned:1}}),bot('b','bunker',390)]);
  assert.ok(r.get('a').dead);assert.ok(r.get('b').hp<r.get('b').maxHp);
});

test('power-ups werken meteen en gif en ijs gaan over bij een aanraking',()=>{
  const grab=(kind,extra)=>run([bot('a','pixel',300,extra)],{},{},{pickups:[{id:1,kind,x:300,y:584}]}).get('a');
  assert.equal(grab('health',{hp:50}).hp,90);
  assert.equal(grab('health',{}).hp,BOTS.pixel.hp);
  assert.deepEqual(grab('cooldown',{cd:{bouncejump:2,cluster:4}}).cd,{bouncejump:0,cluster:0});
  assert.ok(grab('armor',{}).fx.armor);
  const r=run([bot('a','pixel',300,{fx:{poisonVial:1,iceVial:1}}),bot('b','bunker',390)],{a:{weapon:'jump',angle:-.3,power:.6}});
  assert.equal(r.get('b').fx.poisoned,3);assert.ok(r.get('b').fx.frozen);
  assert.equal(r.get('b').hp,r.get('b').maxHp-10);
  assert.ok(!r.get('a').fx.poisonVial&&!r.get('a').fx.iceVial);
});

test('bots remmen in de lucht, stuiteren niet na en vliegen niet ver weg van een treffer',()=>{
  const {drag,gravity}=view(battle(['pixel','bunker']),'p0').world;
  assert.ok(drag.bot>0&&drag.shot>0&&gravity>0,'de client krijgt de waarden voor de richtlijn');
  const r=run([bot('a','pixel',300)],{a:{weapon:'jump',angle:-Math.PI/4,power:1}}),height=r.tracks[0].p.filter((_,i)=>i%2);
  const landing=height.findIndex((y,i)=>i>10&&y>=600-BOT_RADIUS-1);
  assert.ok(height.slice(landing).every(y=>y>=600-BOT_RADIUS-3),'geen stuiter na de landing');
  assert.ok(r.get('a').x-300<BOTS.pixel.jump**2/gravity*.9,'luchtweerstand kort de sprong in');
  const hit=run([bot('a','pixel',300),bot('b','schaar',450)],{a:{weapon:'missile',angle:-.05,power:1}});
  assert.ok(Math.abs(hit.get('b').x-450)<40);
});

test('luchtaanval en stijgend water komen na de acties',()=>{
  const r=run([bot('a','bunker',300)],{},{strike:6,rise:120});
  const order=['strike','rise','dead'].map(k=>r.events.findIndex(e=>e.e===k));
  assert.ok(order.every((n,i)=>n>=0&&(!i||n>order[i-1])));
  assert.equal(r.tracks.filter(t=>t.kind==='rocket').length,6);
  assert.equal(r.events.find(e=>e.e==='dead').c,'water');
});

test('vallen de laatste bots samen uit, dan is het gelijkspel; anders telt de volgorde',()=>{
  const g=battle(['pixel','pixel','pixel']);
  const finish=dead=>{g.phase='replay';g.replay={after:{water:g.water,pickups:[],bots:g.players.filter(p=>p.alive).map(p=>({...p,dead:dead.includes(p.id),dealt:0}))}};engine.finishTurn(g)};
  finish(['p2']);assert.equal(g.gameOver,false);
  finish(['p0','p1']);assert.equal(g.gameOver,true);
  const results=resultsForGame('bolt-brawl',g,1);
  assert.deepEqual(results.map(r=>r.placement),[1,1,3]);
  assert.ok(results.every(r=>r.draw&&!r.won));
});
