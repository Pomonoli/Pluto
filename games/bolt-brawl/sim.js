'use strict';

const {W,GRAVITY,DRAG,BOT_RADIUS:R,WEAPONS,BOTS,FRICTION}=require('./data');

const DT=1/60;
const BOT_DRAG=1-DRAG.bot*DT,SHOT_DRAG=1-DRAG.shot*DT;
const SAMPLE=2;             // één replaypunt per twee stappen (30 Hz)
const LAUNCH=.35;           // iedereen vuurt en springt op hetzelfde moment
const PHASE_LIMIT=11;       // vangnet voor een fase die nooit tot rust komt
const SHIELD_RADIUS=58,SHIELD_ARC=1.05;
const POISON=10;

// Speelt één volledige beurt af. `world` wordt aangepast:
// {map, water, bots:[{id,bot,x,y,hp,maxHp,cd,fx}], pickups:[{id,kind,x,y}]}
// `actions` is {botId:{weapon,angle,power,fuse}}. Met record:false blijft de replay leeg (NPC's).
function simulate(world,actions,{strike=0,rise=0,record=true,random=Math.random,extras=true}={}){
  const {map}=world,rects=map.platforms,friction=FRICTION[map.theme]??6;
  const bots=world.bots.map(b=>Object.assign(b,{vx:0,vy:0,rest:false,still:0,dying:0,bouncy:0,shield:null,hitAt:{},dealt:0,dead:false,
    mass:BOTS[b.bot].mass}));
  const byId=new Map(bots.map(b=>[b.id,b]));
  let shots=[],falling=[],wells=[],step=0,t=0,nextId=1,launched=false;
  const events=[],tracks=[];

  const emit=(e,data)=>{if(record)events.push({t:Math.round(t*1000),e,...data})};
  const alive=()=>bots.filter(b=>!b.dead);
  const round=Math.round;

  function track(id,kind,extra){
    if(!record)return null;
    const entry={id,kind,t:round(t*1000),p:[],...extra};
    tracks.push(entry);
    return entry;
  }
  for(const b of bots)b.track=track(b.id,'bot');

  function hurt(b,amount,ownerId){
    if(b.dead||b.dying)return;
    const owner=byId.get(ownerId);
    let d=amount;
    if(owner?.fx.damage)d*=1.5;
    if(b.fx.armor)d*=.5;
    d=Math.min(b.hp,Math.max(1,round(d)));
    b.hp-=d;
    if(owner&&owner!==b)owner.dealt+=d;
    emit('hurt',{id:b.id,d,hp:b.hp});
    if(b.hp<=0){b.dying=.7;emit('dying',{id:b.id})}
  }

  function shielded(b,x,y){
    if(!b.shield||b.dead)return false;
    const diff=Math.atan2(y-b.y,x-b.x)-b.shield.angle;
    return Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))<SHIELD_ARC;
  }

  function blast(x,y,range,damage,owner,kind='boom'){
    emit('boom',{x:round(x),y:round(y),r:range,k:kind});
    for(const b of alive()){
      const dx=b.x-x,dy=b.y-y,distance=Math.hypot(dx,dy),gap=Math.max(0,distance-R);
      if(gap>=range)continue;
      if(distance>R&&shielded(b,x,y)){emit('block',{id:b.id});continue}
      const f=1-.65*gap/range;
      hurt(b,damage*f,owner);
      const push=(60+damage*2.7)*f/b.mass,n=distance||1;
      b.vx+=(distance?dx/n:0)*push;
      b.vy+=(distance?dy/n:-1)*push*.75-push*.45;
      b.rest=false;b.still=0;
    }
  }

  function kill(b,cause){
    if(b.dead)return;
    b.dead=true;b.hp=0;b.dying=0;b.shield=null;
    emit('dead',{id:b.id,x:round(b.x),y:round(b.y),c:cause});
  }

  function shoot(kind,weapon,x,y,vx,vy,owner,extra={}){
    const s={id:'s'+nextId++,kind,weapon,x,y,vx,vy,owner,age:0,still:0,free:false,r:8,...extra};
    s.track=track(s.id,kind);
    shots.push(s);
    return s;
  }

  function launch(){
    launched=true;
    for(const b of alive()){
      const a=actions[b.id];
      if(!a)continue;
      const w=WEAPONS[a.weapon],c=Math.cos(a.angle),s=Math.sin(a.angle);
      if(w.kind==='shield'){
        b.shield={angle:a.angle};
        emit('shield',{id:b.id,a:a.angle});
      }else if(w.kind==='jump'||w.kind==='bouncejump'){
        const v=BOTS[b.bot].jump*a.power;
        b.vx=c*v;b.vy=s*v;b.rest=false;
        if(w.kind==='bouncejump'){b.bouncy=4;b.bounceDamage=w.damage}
        emit('jump',{id:b.id,b:w.kind==='bouncejump'?1:0});
      }else{
        const v=w.speed*a.power;
        const x=b.x+c*(R+12),y=b.y-6+s*(R+12);
        shoot(w.kind,w,x,y,c*v,s*v,b.id,{fuse:a.fuse||0});
        emit('fire',{id:b.id,x:round(x),y:round(y)});
      }
    }
  }

  // Botsing cirkel-rechthoek; geeft de normaal terug of null.
  function touch(o,r){
    let hit=null;
    for(const [x,y,w,h] of rects){
      if(o.x+r<x||o.x-r>x+w||o.y+r<y||o.y-r>y+h)continue;
      const px=Math.max(x,Math.min(x+w,o.x)),py=Math.max(y,Math.min(y+h,o.y));
      let nx=o.x-px,ny=o.y-py,d=Math.hypot(nx,ny);
      if(d>=r)continue;
      if(d>0){nx/=d;ny/=d}
      else{
        // Het middelpunt zit ín het platform: duw langs de kortste weg naar buiten.
        const left=o.x-x,right=x+w-o.x,up=o.y-y,down=y+h-o.y,m=Math.min(left,right,up,down);
        nx=m===left?-1:m===right?1:0;ny=nx?0:m===up?-1:1;d=-m;
      }
      o.x+=nx*(r-d);o.y+=ny*(r-d);
      const vn=o.vx*nx+o.vy*ny;
      if(!hit||vn<hit.vn)hit={nx,ny,vn};
      if(vn<0){o.vx-=vn*nx;o.vy-=vn*ny}
    }
    return hit;
  }

  function wrap(o){
    if(!map.teleport)return;
    if(o.x<0||o.x>W){
      o.x+=o.x<0?W:-W;
      emit('tele',{x:o.x<W/2?0:W,y:round(o.y)});
    }
  }

  function moveBot(b){
    if(b.dying){
      b.dying-=DT;
      if(b.dying<=0){kill(b,'boom');blast(b.x,b.y,140,22,b.id,'self');return}
    }
    if(b.bouncy)b.bouncy=Math.max(0,b.bouncy-DT);
    if(b.rest)return;
    b.vx*=BOT_DRAG;b.vy=b.vy*BOT_DRAG+GRAVITY*DT;
    const speed=Math.hypot(b.vx,b.vy);
    if(speed>1300){b.vx*=1300/speed;b.vy*=1300/speed}
    b.x+=b.vx*DT;b.y+=b.vy*DT;
    wrap(b);
    const hit=touch(b,R);
    if(hit){
      const bounce=b.bouncy?.82:.04;
      if(hit.vn<-70){
        b.vx-=hit.vn*bounce*hit.nx;b.vy-=hit.vn*bounce*hit.ny;
        if(b.bouncy)emit('bounce',{x:round(b.x),y:round(b.y)});
        else if(hit.vn<-260)emit('land',{x:round(b.x-hit.nx*R),y:round(b.y-hit.ny*R)});
      }
      if(hit.ny<-.6&&!b.bouncy)b.vx*=1-Math.min(1,friction*DT);
    }
    if(hit&&hit.ny<-.6&&Math.hypot(b.vx,b.vy)<16){
      if(++b.still>=8){b.rest=true;b.vx=b.vy=0}
    }else b.still=0;
    if(b.y>world.water+R*.4)kill(b,'water');
    else if(b.x<-70||b.x>W+70)kill(b,'out');
  }

  function vials(a,b){
    for(const [from,to] of [[a,b],[b,a]]){
      if(from.fx.poisonVial){from.fx.poisonVial=0;to.fx.poisoned=3;emit('fx',{id:to.id,k:'poisoned',by:from.id})}
      if(from.fx.iceVial){from.fx.iceVial=0;to.fx.frozen=2;emit('fx',{id:to.id,k:'frozen',by:from.id})}
    }
  }

  function collideBots(){
    const list=alive();
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j];
      let nx=b.x-a.x,ny=b.y-a.y,d=Math.hypot(nx,ny);
      const reach=a.shield||b.shield?SHIELD_RADIUS+R:R*2;
      if(d>=reach||(a.rest&&b.rest))continue;
      if(!d){nx=1;ny=0;d=1}
      nx/=d;ny/=d;
      const guard=shielded(a,b.x,b.y)?a:shielded(b,a.x,a.y)?b:null;
      if(guard){
        const other=guard===a?b:a,sign=guard===a?1:-1;
        const vn=(other.vx*nx+other.vy*ny)*sign;
        if(vn<0){
          const kick=Math.max(380,-vn*.95)-vn;
          other.vx+=nx*sign*kick;other.vy+=ny*sign*kick;other.rest=false;other.still=0;
          emit('reflect',{id:guard.id,x:round(guard.x+nx*sign*SHIELD_RADIUS),y:round(guard.y+ny*sign*SHIELD_RADIUS)});
        }
        continue;
      }
      if(d>=R*2)continue;
      vials(a,b);
      const overlap=R*2-d,total=a.mass+b.mass;
      a.x-=nx*overlap*b.mass/total;a.y-=ny*overlap*b.mass/total;
      b.x+=nx*overlap*a.mass/total;b.y+=ny*overlap*a.mass/total;
      const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(vn<0){
        const e=a.bouncy||b.bouncy?.9:vn<-60?.2:0;
        const impulse=-(1+e)*vn/(1/a.mass+1/b.mass);
        a.vx-=impulse/a.mass*nx;a.vy-=impulse/a.mass*ny;
        b.vx+=impulse/b.mass*nx;b.vy+=impulse/b.mass*ny;
      }
      for(const [from,to] of [[a,b],[b,a]])if(from.bouncy&&t-(from.hitAt[to.id]??-9)>.6){
        from.hitAt[to.id]=t;
        emit('bump',{x:round((a.x+b.x)/2),y:round((a.y+b.y)/2)});
        hurt(to,from.bounceDamage,from.id);
      }
      a.rest=b.rest=false;
    }
  }

  function explodeShot(s){
    s.gone=true;
    const w=s.weapon;
    if(s.kind==='pointer'){
      emit('beacon',{x:round(s.x),y:round(s.y)});
      const spread=[-75,0,75];
      spread.forEach((dx,i)=>falling.push({at:t+.55+i*.16,x:s.x+dx+(random()-.5)*24,owner:s.owner,weapon:w}));
    }else if(s.kind==='well'){
      wells.push({x:s.x,y:s.y,left:1.15,owner:s.owner,weapon:w});
      emit('well',{x:round(s.x),y:round(s.y),r:w.pull});
    }else blast(s.x,s.y,w.range,w.damage,s.owner,s.kind==='grenade'?'big':'boom');
  }

  function moveShot(s){
    s.age+=DT;
    s.vx*=SHOT_DRAG;s.vy=s.vy*SHOT_DRAG+GRAVITY*DT;
    s.x+=s.vx*DT;s.y+=s.vy*DT;
    wrap(s);
    if(s.y>world.water+6){s.gone=true;emit('splash',{x:round(s.x)});return}
    if(s.x<-260||s.x>W+260){s.gone=true;return}

    if(s.kind==='cluster'&&s.age>.25&&s.vy>=0){
      s.gone=true;
      emit('split',{x:round(s.x),y:round(s.y)});
      for(let i=-2;i<=2;i++)shoot('clusterlet',s.weapon,s.x,s.y,s.vx*.45+i*115,-60+Math.abs(i)*25,s.owner,{r:6});
      return;
    }

    const rolls=s.kind==='pointer'||s.kind==='grenade',bounces=rolls||s.kind==='bouncer';
    for(const b of alive()){
      const dx=s.x-b.x,dy=s.y-b.y,d=Math.hypot(dx,dy)||1;
      if(b.id===s.owner&&!s.free){if(d>R+s.r+16||s.age>.6)s.free=true;else continue}
      if(b.shield&&d<SHIELD_RADIUS+s.r&&d>SHIELD_RADIUS-24&&shielded(b,s.x,s.y)){
        const nx=dx/d,ny=dy/d,vn=s.vx*nx+s.vy*ny;
        if(vn<0){
          s.vx-=2*vn*nx;s.vy-=2*vn*ny;s.owner=b.id;s.free=true;
          emit('reflect',{id:b.id,x:round(s.x),y:round(s.y)});
        }
        continue;
      }
      if(d<R+s.r){
        if(!rolls)return explodeShot(s);
        const nx=dx/d,ny=dy/d,vn=s.vx*nx+s.vy*ny;
        s.x=b.x+nx*(R+s.r);s.y=b.y+ny*(R+s.r);
        if(vn<0){s.vx-=1.5*vn*nx;s.vy-=1.5*vn*ny}
      }
    }

    if(s.kind!=='drill'){
      const hit=touch(s,s.r);
      if(hit){
        if(!bounces)return explodeShot(s);
        const e=s.kind==='bouncer'?.8:.36;
        if(hit.vn<-45||s.kind==='bouncer'){
          s.vx-=hit.vn*e*hit.nx;s.vy-=hit.vn*e*hit.ny;
          if(hit.vn<-120)emit('bounce',{x:round(s.x),y:round(s.y)});
        }
        if(rolls&&hit.ny<-.6)s.vx*=1-4.5*DT;
      }
      if(rolls){
        s.still=hit&&Math.hypot(s.vx,s.vy)<30?s.still+1:0;
        if(s.still>12||s.age>5)return explodeShot(s);
      }
    }
    if(s.kind==='bouncer'&&s.age>=s.fuse)explodeShot(s);
  }

  function moveWell(w){
    w.left-=DT;
    for(const b of alive()){
      const dx=w.x-b.x,dy=w.y-b.y,d=Math.hypot(dx,dy);
      if(d>w.weapon.pull+R||d<6)continue;
      const force=2100*(1-.5*d/w.weapon.pull)/b.mass*DT;
      b.vx+=dx/d*force;b.vy+=dy/d*force;b.vx*=.985;b.vy*=.985;
      b.rest=false;b.still=0;
    }
    if(w.left<=0)blast(w.x,w.y,w.weapon.range,w.weapon.damage,w.owner,'void');
  }

  function collect(){
    for(const b of alive()){
      if(b.dying)continue;
      world.pickups=world.pickups.filter(p=>{
        if(Math.hypot(p.x-b.x,p.y-b.y)>R+20)return true;
        if(p.kind==='health')b.hp=Math.min(b.maxHp,b.hp+40);
        else if(p.kind==='cooldown')for(const k of Object.keys(b.cd))b.cd[k]=0;
        else if(p.kind==='poison')b.fx.poisonVial=1;
        else if(p.kind==='ice')b.fx.iceVial=1;
        else b.fx[p.kind]=3;
        emit('pick',{id:b.id,p:p.id,k:p.kind,hp:b.hp});
        b.picked=(b.picked||0)+1;
        return false;
      });
    }
  }

  function advance(){
    if(!launched&&t>=LAUNCH-1e-9)launch();
    for(const b of bots)if(!b.dead)moveBot(b);
    collideBots();
    falling=falling.filter(f=>{
      if(t<f.at)return true;
      const x=Math.max(10,Math.min(W-10,f.x));
      shoot('rocket',f.weapon,x,-60,0,420,f.owner,{free:true});
      return false;
    });
    for(const s of [...shots])if(!s.gone)moveShot(s);
    for(const s of shots)if(s.gone&&s.track)s.track.p.push(round(s.x),round(s.y));
    shots=shots.filter(s=>!s.gone);
    for(const w of wells)moveWell(w);
    wells=wells.filter(w=>w.left>0);
    collect();
    if(record&&step%SAMPLE===0){
      for(const b of bots)if(!b.dead)b.track.p.push(round(b.x),round(b.y));
      for(const s of shots)s.track.p.push(round(s.x),round(s.y));
    }
    step++;t=step*DT;
  }

  const busy=()=>!launched||shots.length||falling.length||wells.length||bots.some(b=>!b.dead&&(b.dying||!b.rest));
  function settle(minimum=0){
    const start=t;
    while((busy()||t-start<minimum)&&t-start<PHASE_LIMIT)advance();
    if(busy()){
      // Vangnet: rond resterende ontploffingen af en zet bots stil.
      for(const s of shots)s.gone=true;
      shots=[];falling=[];wells=[];
      for(const b of alive()){
        if(b.dying)kill(b,'boom');
        b.vx=b.vy=0;b.rest=true;
      }
    }
  }

  settle(.9);
  if(extras){
    const sick=alive().filter(b=>b.fx.poisoned);
    if(sick.length){
      for(const b of sick){emit('poison',{id:b.id});hurt(b,POISON,null)}
      settle(.5);
    }
    if(strike&&alive().length){
      emit('strike',{});
      const weapon={damage:20,range:95};
      for(let i=0;i<strike;i++)falling.push({at:t+.7+i*.22,x:60+random()*(W-120),owner:null,weapon});
      settle();
    }
    if(rise&&alive().length){
      const from=world.water;
      emit('rise',{from,to:from-rise});
      for(let i=0;i<48;i++){
        world.water=from-rise*(i+1)/48;
        for(const b of alive())b.rest=false;
        advance();
      }
      settle();
    }
  }
  if(record){
    // Stilstaande staarten weglaten: de client houdt het laatste punt vast.
    for(const {p} of tracks)while(p.length>2&&p.at(-1)===p.at(-3)&&p.at(-2)===p.at(-4))p.length-=2;
  }
  return {duration:round(t*1000),step:round(SAMPLE*DT*1000*100)/100,tracks,events};
}

module.exports={simulate,LAUNCH};
