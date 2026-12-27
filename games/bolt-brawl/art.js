// Alle beelden van Bolt Brawl worden hier als vectoren getekend; er zijn geen losse sprites.
export const COLORS=['#3ea6ff','#ff5d52','#ffc83d','#53d882'];
export const INK='#14161f';
const TAU=Math.PI*2;

let tint=null; // Kleur van de omlijningspas; null tekent de bot zelf.

function finish(c,fill,line=2){
  c.lineJoin=c.lineCap='round';
  if(tint){c.strokeStyle=c.fillStyle=tint;c.lineWidth=line+6;c.stroke();c.fill();return}
  c.fillStyle=fill;c.fill();
  if(line){c.strokeStyle=INK;c.lineWidth=line;c.stroke()}
}
function poly(c,pts,fill,line){
  c.beginPath();
  for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[0],pts[1]);
  c.closePath();finish(c,fill,line);
}
function box(c,x,y,w,h,r,fill,line){c.beginPath();c.roundRect(x,y,w,h,r);finish(c,fill,line)}
function disc(c,x,y,r,fill,line){c.beginPath();c.arc(x,y,r,0,TAU);finish(c,fill,line)}
function shade(c,y0,y1,...stops){
  const g=c.createLinearGradient(0,y0,0,y1);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
  return g;
}
function glow(c,x,y,r,color,alpha=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore();
}

// ---- Bots ----
// Oorsprong = middelpunt van de botsingscirkel (straal 28), neus naar rechts, voeten op y=28.
function screen(c,x,y,w,h,color,face,t){
  box(c,x,y,w,h,5,'#0b0e18',2);
  if(tint)return;
  c.save();c.beginPath();c.roundRect(x+2,y+2,w-4,h-4,4);c.clip();
  c.fillStyle=color;c.globalAlpha=.3;c.fillRect(x,y,w,h);c.globalAlpha=1;
  glow(c,x+w*.55,y+h*.5,w*.75,color,.75);
  const cx=x+w*.56,cy=y+h*.47,e=w*.17;
  c.strokeStyle=c.fillStyle='#fff';c.lineWidth=2;c.lineCap='round';
  const blink=face==='idle'&&(t%3.4)<.13;
  for(const side of [-1,1]){
    const ex=cx+side*e;
    c.beginPath();
    if(face==='hurt'){c.moveTo(ex-2.2,cy-2.4);c.lineTo(ex+2.2,cy+2);c.moveTo(ex+2.2,cy-2.4);c.lineTo(ex-2.2,cy+2);c.stroke()}
    else if(face==='happy'){c.arc(ex,cy+1,2.6,Math.PI,TAU);c.stroke()}
    else if(face==='frozen'){c.moveTo(ex-2.5,cy);c.lineTo(ex+2.5,cy);c.stroke()}
    else{c.ellipse(ex,cy,1.9,blink?.5:3.3,0,0,TAU);c.fill();
      if(face==='angry'){c.beginPath();c.moveTo(ex+side*3.4,cy-5.6);c.lineTo(ex-side*2,cy-3.2);c.stroke()}}
  }
  c.beginPath();
  if(face==='hurt')c.arc(cx,cy+7,2.6,Math.PI,TAU);
  else if(face==='happy')c.arc(cx,cy+3.4,3,.1,Math.PI-.1);
  else{c.moveTo(cx-2,cy+5.6);c.lineTo(cx+2,cy+5.6)}
  c.stroke();
  c.fillStyle='#ffffff30';c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.45,y);c.lineTo(x+w*.12,y+h);c.lineTo(x,y+h);c.fill();
  c.restore();
}
function barrel(c,x,y,angle,recoil,paint){c.save();c.translate(x,y);c.rotate(angle);c.translate(-recoil*9,0);paint();c.restore()}
function wheel(c,x,y,r,tire,hub,turn,teeth=8){
  disc(c,x,y,r,tire);
  if(!tint){
    c.save();c.translate(x,y);c.rotate(turn);c.strokeStyle=INK;c.lineWidth=1.8;
    if(teeth>5)for(let i=0;i<teeth;i++){c.rotate(TAU/teeth);c.beginPath();c.moveTo(r*.55,0);c.quadraticCurveTo(r*.8,r*.1,r*.92,r*.36);c.stroke()}
    c.restore();
  }
  disc(c,x,y,r*.5,INK,0);disc(c,x,y,r*.36,hub,1.4);
}

const PAINT={
  bunker(c,o){
    barrel(c,4,-10,o.aim,o.recoil,()=>{
      box(c,8,-7,29,14,2,shade(c,-7,7,'#5d626d','#2b2e37','#16181f'));
      poly(c,[35,-10,50,-7,50,7,35,10],shade(c,-10,10,'#6b707b','#30333c','#17191f'));
      if(!tint){c.fillStyle='#07080c';c.fillRect(39,-3,7,6)}
      box(c,2,-10,13,20,3,shade(c,-10,10,'#6a7048','#3c4128'));
      if(!tint)for(const y of [-5,1,6])disc(c,9,y-.5,1.7,'#ff6a3c',0);
    });
    poly(c,[-26,2,-32,8,-36,17,-28,28,28,28,36,17,32,8,26,2],shade(c,2,28,'#4b4e57','#22242b'));
    for(const x of [-21,-7,7,21])wheel(c,x,18,8,'#363941','#7b808b',o.turn,5);
    if(!tint){c.strokeStyle='#0c0d12';c.lineWidth=3;c.setLineDash([4,4]);c.lineDashOffset=-o.turn*9;c.beginPath();c.moveTo(-29,28);c.lineTo(29,28);c.stroke();c.setLineDash([])}
    poly(c,[-31,1,-24,-5,24,-5,33,2,29,9,-29,9],shade(c,-5,9,'#8d9558','#59602f'));
    if(!tint){c.strokeStyle='#ffce3a';c.lineWidth=2.5;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-24+i*6,5);c.lineTo(-20+i*6,-1);c.stroke()}}
    poly(c,[-24,-9,-15,-30,14,-30,22,-20,22,-7,15,-2,-19,-2],shade(c,-30,-2,'#a7af6b','#767e43','#535a2c'));
    box(c,-9,-38,17,9,3,shade(c,-38,-29,'#959d5d','#626937'));
    barrel(c,-2,-35,-2.5,0,()=>box(c,2,-2.5,12,5,1,'#33363f'));
    for(const y of [-23,-17,-11])box(c,-28,y,9,4,1.5,'#f3b82d',1.4);
    screen(c,-15,-25,31,20,o.color,o.face,o.t);
  },
  pixel(c,o){
    barrel(c,3,-10,o.aim,o.recoil,()=>{
      box(c,6,-5,32,10,2,shade(c,-5,5,'#4a4f5c','#1b1d26'));
      poly(c,[13,-9,33,-10,41,-6,31,-4,14,-4],shade(c,-10,-4,'#ff9a4a','#e2611c'));
      poly(c,[13,9,33,10,41,6,31,4,14,4],shade(c,4,10,'#ee7429','#a93f0d'));
      if(!tint){c.fillStyle='#5ff2ff';c.fillRect(20,-1.6,12,3.2)}
      poly(c,[2,-8,12,-6,12,6,2,8],'#51e2f4');
    });
    const step=Math.sin(o.turn)*2.5;
    poly(c,[-9,7,-24,10,-36,28,-25,28,-15,18,-5,16],shade(c,7,28,'#ececf2','#3a3d49'));
    poly(c,[9,7,24,10,36,28,25,28,15,18,5,16],shade(c,7,28,'#d8d9e2','#2c2f3a'));
    poly(c,[-22,10,-28,18,-20,17,-13,11],'#f27a2e',1.6);poly(c,[22,10,28,18,20,17,13,11],'#f27a2e',1.6);
    poly(c,[-8,9,8,9,7+step,28,-7+step,28],shade(c,9,28,'#5a5e6c','#22242d'));
    poly(c,[-10,3,10,3,8,15,-8,15],shade(c,3,15,'#ff944a','#d95a18'));
    poly(c,[-14,-33,-2,-39,10,-39,10,-29,-14,-28],shade(c,-39,-28,'#f7f7fb','#9da1b0'));
    poly(c,[-21,-22,-13,-31,14,-31,22,-22,22,-5,15,3,-14,3,-21,-5],shade(c,-31,3,'#ff9646','#ef6f22','#c9ccd6','#8f93a3'));
    poly(c,[-27,-16,-21,-20,-21,-6,-27,-8],'#ffd23f',1.6);
    screen(c,-15,-25,31,21,o.color,o.face,o.t);
  },
  rakker(c,o){
    barrel(c,3,-10,o.aim,o.recoil,()=>{
      box(c,7,-7,26,14,2,shade(c,-7,7,'#4b4d55','#1c1d23'));
      if(!tint){c.strokeStyle='#ffe03a';c.lineWidth=3;for(let i=0;i<3;i++){c.beginPath();c.moveTo(14+i*6,-5);c.lineTo(11+i*6,3);c.stroke()}}
      poly(c,[31,-9,47,-7,50,-3,50,3,47,7,31,9],shade(c,-9,9,'#ff7b55','#d23c25','#8b1f15'));
      if(!tint){c.strokeStyle=INK;c.lineWidth=2.6;c.beginPath();c.moveTo(43,-4);c.lineTo(37,0);c.lineTo(43,4);c.stroke()}
    });
    poly(c,[-34,14,-27,3,-10,1,10,1,27,3,34,14,26,17,-26,17],shade(c,1,17,'#595c66','#24262d'));
    box(c,-12,3,24,10,4,shade(c,3,13,'#e3e6ed','#7d828f'));
    if(!tint)for(const x of [-6,0,6])disc(c,x,8,1.7,INK,0);
    box(c,8,4,6,8,2,'#e8432f',1.4);
    wheel(c,-20,16,12,shade(c,4,28,'#f6e04a','#b7a313'),'#e8432f',o.turn);
    wheel(c,20,16,12,shade(c,4,28,'#f6e04a','#b7a313'),'#e8432f',o.turn);
    box(c,-8,-39,16,7,3,shade(c,-39,-32,'#ff8a5c','#d8412a'));
    poly(c,[-23,-14,-12,-32,14,-32,22,-22,22,-5,15,2,-17,2,-23,-4],shade(c,-32,2,'#93e23c','#57b321','#e8d02c'));
    if(!tint){c.fillStyle='#e8472c';for(const x of [-10,-2,6,14]){c.beginPath();c.moveTo(x-3,-31);c.lineTo(x+3,-31);c.lineTo(x-1,-26);c.fill()}}
    poly(c,[-30,-15,-23,-17,-23,-5,-30,-6],'#3b3e48',1.6);
    screen(c,-15,-25,31,21,o.color,o.face,o.t);
  },
  schaar(c,o){
    const step=Math.sin(o.turn)*2;
    for(const side of [-1,1])for(const [i,len] of [[0,34],[1,25],[2,14]]){
      const s=side*(i%2?-step:step);
      c.beginPath();c.moveTo(side*(10+i),6);c.quadraticCurveTo(side*(len+9),3+i*3,side*len+s,28);c.quadraticCurveTo(side*(len-1),13+i*2,side*(6+i),14);c.closePath();
      finish(c,shade(c,4,28,'#9a3fd0','#2b1538'),1.8);
    }
    barrel(c,4,-10,o.aim,o.recoil,()=>{
      poly(c,[4,-6,18,-9,27,-4,27,4,18,9,4,6],shade(c,-9,9,'#5b3a78','#1b1024'));
      c.beginPath();c.moveTo(23,-3);c.quadraticCurveTo(30,-17,51,-6);c.quadraticCurveTo(39,-7,33,0);c.closePath();finish(c,shade(c,-14,0,'#c96bff','#5f2292'));
      c.beginPath();c.moveTo(23,3);c.quadraticCurveTo(30,17,51,6);c.quadraticCurveTo(39,7,33,0);c.closePath();finish(c,shade(c,0,14,'#7d33ad','#2c1240'));
      disc(c,24,0,4,'#e39cff',1.6);
    });
    for(const [x,y,a] of [[-20,-22,-.75],[-10,-31,-.3],[2,-34,0],[13,-30,.35]]){
      c.save();c.translate(x,y);c.rotate(a);poly(c,[-5,5,0,-9,5,5],shade(c,-9,5,'#d58bff','#4b1f6d'),1.8);c.restore();
    }
    c.beginPath();c.moveTo(-26,-6);c.bezierCurveTo(-27,-36,23,-40,25,-8);c.bezierCurveTo(24,14,-22,16,-26,-6);c.closePath();
    finish(c,shade(c,-32,10,'#5d3a7c','#2c1a3e','#160d20'));
    if(!tint){c.strokeStyle='#b14bf0';c.lineWidth=2;c.beginPath();c.moveTo(-20,3);c.quadraticCurveTo(0,13,20,2);c.stroke();for(const [x,y] of [[-20,-12],[-18,-18]])disc(c,x,y,1.8,'#c96bff',0)}
    screen(c,-14,-25,31,21,o.color,o.face,o.t);
  }
};

export function drawBot(c,key,{x=0,y=0,scale=1,angle=0,color=COLORS[0],face='idle',t=0,turn=0,recoil=0,outline=null,alpha=1,tilt=0}={}){
  const paint=PAINT[key];if(!paint)return;
  const flip=Math.cos(angle)<0;
  const aim=flip?Math.PI-angle:angle;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(flip?-scale:scale,scale);c.globalAlpha*=alpha;
  const o={aim,color,face,t,turn:flip?-turn:turn,recoil};
  if(outline){tint=outline;try{paint(c,o)}finally{tint=null}}
  paint(c,o);
  c.restore();
}

// Hologram voor de willekeurige keuze.
export function drawMystery(c,scale=1,t=0){
  c.save();c.scale(scale,scale);
  const g=shade(c,-38,28,'#7ff4ff','#1e8fb4');
  c.globalAlpha=.75+.1*Math.sin(t*3);
  box(c,12,-16,36,13,4,g,2);poly(c,[-30,6,30,6,36,17,29,28,-29,28,-36,17],g);poly(c,[-22,-24,-13,-34,14,-34,23,-24,23,-2,15,6,-14,6,-22,-2],g);
  c.save();c.beginPath();c.roundRect(12,-16,36,13,4);for(const s of [[-30,6,30,6,36,17,29,28,-29,28,-36,17],[-22,-24,-13,-34,14,-34,23,-24,23,-2,15,6,-14,6,-22,-2]]){c.moveTo(s[0],s[1]);for(let i=2;i<s.length;i+=2)c.lineTo(s[i],s[i+1]);c.closePath()}c.clip();
  c.globalAlpha=.35;c.strokeStyle='#fff';c.lineWidth=.8;c.beginPath();
  for(let i=-30;i<=30;i+=8){c.moveTo(i,-32);c.lineTo(i,27)}for(let i=-30;i<=26;i+=8){c.moveTo(-32,i);c.lineTo(34,i)}c.stroke();c.restore();
  c.globalAlpha=1;c.font='900 34px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.strokeStyle=INK;c.strokeText('?',0,-9);c.fillStyle='#fff';c.fillText('?',0,-9);
  c.restore();
}

// ---- Projectielen ----
function rocket(c,len,wide,body,nose){
  poly(c,[-len*.5,-wide*.95,-len*.22,-wide*.45,-len*.22,wide*.45,-len*.5,wide*.95],'#3c4150',1.6);
  c.beginPath();c.moveTo(-len*.4,-wide*.5);c.lineTo(len*.15,-wide*.55);c.quadraticCurveTo(len*.45,-wide*.4,len*.55,0);c.quadraticCurveTo(len*.45,wide*.4,len*.15,wide*.55);c.lineTo(-len*.4,wide*.5);c.closePath();
  finish(c,shade(c,-wide*.5,wide*.5,body[0],body[1]),1.8);
  if(!tint&&nose){c.fillStyle=nose;c.fillRect(-len*.1,-wide*.48,len*.12,wide*.96)}
}
function flame(c,x,size,t){
  if(tint)return;
  const f=1+.25*Math.sin(t*60);
  c.fillStyle='#ff8a1f';c.beginPath();c.moveTo(x,-size*.42);c.quadraticCurveTo(x-size*1.6*f,0,x,size*.42);c.fill();
  c.fillStyle='#fff3a6';c.beginPath();c.moveTo(x,-size*.22);c.quadraticCurveTo(x-size*.8*f,0,x,size*.22);c.fill();
}
export function drawShot(c,kind,x,y,angle,t=0,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const rolling=['pointer','grenade','bouncer','well'].includes(kind);
  c.rotate(rolling?t*7*(Math.cos(angle)<0?-1:1):angle);
  if(kind==='missile'||kind==='rocket'){flame(c,-14,10,t);rocket(c,33,11,['#a9ce5a','#4d6d23'],'#ffd13b')}
  else if(kind==='cluster'){flame(c,-19,14,t);rocket(c,43,16,['#b9db63','#4a6b20'],'#ff5b34')}
  else if(kind==='clusterlet'){flame(c,-10,7,t);rocket(c,23,8,['#a9ce5a','#4d6d23'],'#ff5b34')}
  else if(kind==='drill'){
    flame(c,-12,13,t);rocket(c,24,16,['#ffcf4d','#b36b11'],null);
    poly(c,[7,-8,26,0,7,8],shade(c,-8,8,'#f1f3f8','#6d7382'));
    if(!tint){c.strokeStyle=INK;c.lineWidth=1.6;for(let i=0;i<3;i++){const px=9+((i*5+t*40)%15);c.beginPath();c.moveTo(px,-(26-px)*.4);c.lineTo(px+2,(26-px)*.4);c.stroke()}}
  }else if(kind==='bouncer'){
    disc(c,0,0,12,shade(c,-12,12,'#ffb04a','#d9600f'));
    for(const s of [-1,1]){c.beginPath();c.arc(s*13,0,8.5,0,TAU);c.save();c.clip();disc(c,0,0,12,'#6d7280',2);c.restore()}
    if(!tint){c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.moveTo(0,-12);c.lineTo(0,12);c.stroke()}
    for(let i=0;i<8;i++)disc(c,Math.cos(i*TAU/8)*12.5,Math.sin(i*TAU/8)*12.5,2,'#aeb3c0',1);
  }else if(kind==='grenade'){
    disc(c,0,0,13,shade(c,-13,13,'#ffd257','#e58a10'));
    if(!tint){c.fillStyle='#343845';c.strokeStyle=INK;c.lineWidth=1.3;for(const [px,py] of [[-10,-9],[-3.5,-12],[3,-9],[-11,-2.5],[-3.5,-3],[4,-2.5],[-10,4],[-3.5,6],[3,4]]){c.beginPath();c.roundRect(px,py,6.5,5.6,1.6);c.fill();c.stroke()}}
  }else if(kind==='pointer'){
    disc(c,0,0,10,shade(c,-10,10,'#6c717f','#2b2e38'));
    if(!tint){glow(c,0,0,18,'#ff3b4b',.5+.4*Math.sin(t*14));disc(c,0,0,4.6,'#ff4d5c',1.4)}
    for(let i=0;i<4;i++)disc(c,Math.cos(i*TAU/4)*10,Math.sin(i*TAU/4)*10,2.4,'#8d92a1',1.2);
  }else if(kind==='well'){
    if(!tint)glow(c,0,0,24,'#a04bff',.7);
    disc(c,0,0,10,'#12061f',2);
    if(!tint){c.strokeStyle='#d6a0ff';c.lineWidth=2.4;c.beginPath();c.arc(0,0,6,0,2);c.stroke();c.beginPath();c.arc(0,0,6,Math.PI,Math.PI+2);c.stroke()}
  }
  c.restore();
}

export function drawShield(c,x,y,angle,t=0,alpha=1){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
  c.beginPath();c.arc(0,0,60,-1.05,1.05);c.quadraticCurveTo(48,0,Math.cos(1.05)*60,-Math.sin(1.05)*60);c.closePath();
  c.fillStyle='#4fdcff66';c.fill();c.lineJoin='round';c.strokeStyle='#c9f8ff';c.lineWidth=3;c.stroke();
  c.save();c.clip();c.strokeStyle='#ffffff80';c.lineWidth=1.4;
  for(let i=-5;i<=5;i++){c.beginPath();c.arc(48+(i%2?6:0),i*10,6,0,TAU);c.stroke()}
  c.restore();
  c.globalAlpha*=.35+.2*Math.sin(t*6);c.strokeStyle='#4fdcff';c.lineWidth=9;c.beginPath();c.arc(0,0,61,-1.02,1.02);c.stroke();
  c.restore();
}

// ---- Wapeniconen (48×48, oorsprong in het midden) ----
export function drawIcon(c,key,t=0){
  c.save();
  if(key==='jump'||key==='bouncejump'){
    c.lineCap=c.lineJoin='round';
    c.beginPath();c.ellipse(-5,15,13,4.5,0,0,TAU);c.strokeStyle=INK;c.lineWidth=6;c.stroke();c.strokeStyle='#ffc62f';c.lineWidth=3;c.stroke();
    if(key==='jump'){c.beginPath();c.moveTo(-9,13);c.quadraticCurveTo(-9,-8,5,-8);c.lineTo(5,-16);c.lineTo(20,-3);c.lineTo(5,9);c.lineTo(5,2);c.quadraticCurveTo(-1,2,-2,13);c.closePath();finish(c,shade(c,-16,13,'#ffe57a','#f2a516'))}
    else{
      c.beginPath();c.moveTo(-19,-7);c.lineTo(-6,12);c.lineTo(5,-6);c.strokeStyle=INK;c.lineWidth=8;c.stroke();c.strokeStyle='#ffc62f';c.lineWidth=4;c.stroke();
      disc(c,9,-11,9,shade(c,-20,-2,'#ffe57a','#f2a516'));c.strokeStyle=INK;c.lineWidth=1.6;c.beginPath();c.moveTo(9,-20);c.lineTo(9,-2);c.moveTo(0,-11);c.lineTo(18,-11);c.stroke();
    }
  }else if(key==='missile'){c.rotate(-.8);drawShot(c,'missile',0,0,0,t,1.35)}
  else if(key==='drill'){c.rotate(-.8);drawShot(c,'drill',-4,0,0,t,1.2)}
  else if(key==='cluster'){
    for(let i=-2;i<=2;i++){c.save();c.translate(i*3.4,-8);c.rotate(-i*.4);c.translate(0,7);c.rotate(Math.PI/2);c.translate(3,0);rocket(c,20,6.5,['#a9ce5a','#4d6d23'],null);c.restore()}
    c.save();c.translate(0,-13);star(c,10,5,8,'#ff7b22');star(c,5,2.5,8,'#fff2a0');c.restore();
  }else if(key==='pointer'){
    for(let i=-1;i<=1;i++){c.save();c.translate(i*13,-8+Math.abs(i)*3);c.rotate(Math.PI/2+i*.35);flame(c,-8,7,t);rocket(c,19,8,['#a9ce5a','#4d6d23'],null);c.restore()}
    drawShot(c,'pointer',0,14,0,0,.8);
  }else if(key==='shield'){
    poly(c,[0,-20,18,-10,18,7,0,20,-18,7,-18,-10],shade(c,-20,20,'#8df0ff','#1c6fe0'),2.4);
    poly(c,[0,-13,11,-6.5,11,4.5,0,13,-11,4.5,-11,-6.5],shade(c,-13,13,'#d9fbff','#48b8f5'),1.6);
  }else drawShot(c,key,0,0,0,key==='well'?t*.3:.12,1.5);
  c.restore();
}
function star(c,outer,inner,n,fill){
  c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?inner:outer,a=i*Math.PI/n;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fillStyle=fill;c.fill();
}

export function drawPickup(c,kind,x,y,t=0,scale=1){
  c.save();c.translate(x,y+Math.sin(t*2.6+x)*2.5);c.scale(scale,scale);
  const color={health:'#ff6262',cooldown:'#5fe9ff',damage:'#ffb03a',armor:'#5a9bff',poison:'#8ef03c',ice:'#7fd4ff'}[kind];
  glow(c,0,0,32,color,.45+.15*Math.sin(t*4));
  if(kind==='health'){box(c,-14,-11,28,23,5,shade(c,-11,12,'#fff','#c5cbd8'));c.fillStyle='#ee3b3b';c.fillRect(-3,-7,6,15);c.fillRect(-7.5,-2.5,15,6)}
  else if(kind==='cooldown'){box(c,-14,-9,28,21,4,shade(c,-9,12,'#4d5464','#22252e'));box(c,-9,-13,18,5,2,'#5fe9ff',1.6);c.strokeStyle='#7df1ff';c.lineWidth=2.2;c.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;c.moveTo(-Math.cos(a)*7,2-Math.sin(a)*7);c.lineTo(Math.cos(a)*7,2+Math.sin(a)*7)}c.stroke()}
  else if(kind==='damage'){c.rotate(-.25);for(const dx of [-8,0,8])box(c,dx-4,-13,8,25,3,shade(c,-13,12,'#ff6f55','#a71d14'),1.8);box(c,-13,-5,26,9,2,'#ffd13b',1.8);c.strokeStyle=INK;c.lineWidth=1.8;c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(3,-20,10,-18);c.stroke();disc(c,11,-18,2.6,'#ffe88a',0)}
  else if(kind==='armor'){poly(c,[0,-15,14,-10,13,4,0,15,-13,4,-14,-10],shade(c,-15,15,'#b9c2d3','#5b6375'));poly(c,[0,-10,9,-6,8,3,0,10,-8,3,-9,-6],shade(c,-10,10,'#5fb1ff','#1c4fc4'),1.4);c.strokeStyle='#fff';c.lineWidth=2.6;c.beginPath();c.moveTo(-4,0);c.lineTo(0,-4);c.lineTo(4,0);c.moveTo(0,-4);c.lineTo(0,5);c.stroke()}
  else{c.rotate(-.5);box(c,-15,-7.5,30,15,4,shade(c,-7,7,color,kind==='ice'?'#1a63bd':'#2f7d10'));box(c,-18,-8.5,7,17,2,'#2b2e38',1.6);box(c,11,-8.5,7,17,2,'#2b2e38',1.6);
    c.strokeStyle=c.fillStyle='#0c1420';c.lineWidth=2;if(kind==='ice'){c.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;c.moveTo(-Math.cos(a)*5,-Math.sin(a)*5);c.lineTo(Math.cos(a)*5,Math.sin(a)*5)}c.stroke()}else{c.beginPath();c.arc(0,-1,4.4,0,TAU);c.fill();c.fillRect(-2.6,1,5.2,4)}}
  c.restore();
}

// ---- Decor ----
export const LIQUID={jungle:['#35c6c0','#0b5a72'],ice:['#4e9fe0','#0c2c63'],lava:['#ffb02e','#c22a08'],neon:['#c94bff','#3a0f78']};
function randomizer(seed){return()=>((seed=Math.imul(seed^seed>>>15,seed|1)+0x6d2b79f5|0)>>>0)/4294967296}

// Tekent de achtergrond in wereldcoördinaten; ruim buiten het veld zodat elk schermformaat gevuld is.
export function drawBackdrop(c,theme,x0,y0,x1,y1){
  const r=randomizer(theme.length*977+13),w=x1-x0;
  const sky={jungle:['#0a4a5e','#1d9aa3','#8fdcae'],ice:['#0b1c4d','#3566ad','#c5e6f5'],lava:['#16060d','#5a1418','#d8541c'],neon:['#070618','#1d1150','#7b2a8e']}[theme];
  const g=c.createLinearGradient(0,-260,0,700);sky.forEach((s,i)=>g.addColorStop(i/2,s));c.fillStyle=g;c.fillRect(x0,y0,w,y1-y0);
  if(theme==='jungle'){
    glow(c,700,250,620,'#e8ffc4',.55);
    for(const [n,col,bottom] of [[17,'#4fb7a6',640],[13,'#2b8d86',690]])for(let i=0;i<n;i++){
      const x=x0+(i+r())*w/n,t=16+r()*26;c.fillStyle=col;c.beginPath();c.moveTo(x-t,bottom+60);c.quadraticCurveTo(x-t*.3,200,x-t*.6,y0);c.lineTo(x+t*.6,y0);c.quadraticCurveTo(x+t*.3,200,x+t,bottom+60);c.fill();
      for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+(r()-.5)*130,40-r()*260,70+r()*70,28+r()*26,0,0,TAU);c.fill()}
    }
    for(const [col,base,size] of [['#2c9273',600,95],['#1c705f',655,80]])for(let x=x0;x<x1;x+=size*.8){c.fillStyle=col;c.beginPath();c.ellipse(x,base+r()*30,size*(.8+r()*.5),size*(.7+r()*.5),0,0,TAU);c.fill()}
    c.strokeStyle='#135049';c.lineWidth=5;for(let i=0;i<9;i++){const x=x0+r()*w;c.beginPath();c.moveTo(x,y0);c.quadraticCurveTo(x+40*(r()-.5),20,x+80*(r()-.5),60+r()*120);c.stroke()}
    c.fillStyle='#fffbd0';for(let i=0;i<50;i++){c.globalAlpha=.2+r()*.5;c.beginPath();c.arc(x0+r()*w,r()*620,1.2+r()*2.4,0,TAU);c.fill()}c.globalAlpha=1;
  }else if(theme==='ice'){
    for(let i=0;i<140;i++){c.fillStyle='#fff';c.globalAlpha=r();c.fillRect(x0+r()*w,y0+r()*(500-y0),2,2)}c.globalAlpha=1;
    for(const [col,y] of [['#5effc4',60],['#7ab8ff',130]]){const a=c.createLinearGradient(0,y-120,0,y+90);a.addColorStop(0,col+'00');a.addColorStop(.7,col+'66');a.addColorStop(1,col+'00');c.fillStyle=a;c.beginPath();c.moveTo(x0,y-120);for(let x=x0;x<=x1;x+=60)c.lineTo(x,y+Math.sin(x/170+y)*45+60);c.lineTo(x1,y-140);c.lineTo(x0,y-140);c.fill()}
    for(const [col,base,height,step] of [['#6d9ccb',640,300,230],['#43719f',690,230,190]])for(let x=x0-60;x<x1;x+=step){
      const h=height*(.6+r()*.5),m=x+step*.5;poly(c,[x-step*.35,base,m,base-h,x+step*1.35,base],col,0);poly(c,[m-h*.16,base-h*.75,m,base-h,m+h*.19,base-h*.73,m+h*.06,base-h*.66,m-h*.03,base-h*.76],'#eef9ff',0);
    }
  }else if(theme==='lava'){
    glow(c,640,430,640,'#ff7a26',.6);
    poly(c,[250,690,540,170,600,190,680,186,740,168,1040,690],'#3a1216',0);poly(c,[540,170,600,190,680,186,740,168,700,250,672,232,640,330,610,240,575,236],'#ff9a2e',0);
    glow(c,640,170,210,'#ffb04a',.75);
    for(const [col,base,step] of [['#2a0d12',650,130],['#1b090d',700,100]])for(let x=x0;x<x1;x+=step){const h=70+r()*170;poly(c,[x-step*.6,base+60,x-step*.1,base-h,x+step*.2,base-h*.8,x+step*.8,base+60],col,0)}
    for(let i=0;i<90;i++){c.fillStyle=r()>.5?'#ffb545':'#ff6a26';c.globalAlpha=.3+r()*.6;c.beginPath();c.arc(x0+r()*w,y0+r()*(700-y0),1+r()*2.6,0,TAU);c.fill()}c.globalAlpha=1;
  }else{
    glow(c,640,520,700,'#ff4fb0',.35);disc(c,930,60,74,'#ffd9f3',0);glow(c,930,60,170,'#ff9be0',.4);
    for(const [col,base,lit,min] of [['#2a1a63',690,'#6a55c9',190],['#150d3b',720,'#ffd35e',120]])for(let x=x0;x<x1;){
      const bw=60+r()*80,h=min+r()*260;c.fillStyle=col;c.fillRect(x,base-h,bw,h+200);
      for(let wy=base-h+14;wy<base-20;wy+=20)for(let wx=x+9;wx<x+bw-10;wx+=15)if(r()>.62){c.fillStyle=r()>.85?'#4ff0ff':lit;c.globalAlpha=.55;c.fillRect(wx,wy,7,9)}
      c.globalAlpha=1;x+=bw+4+r()*16;
    }
  }
}

export function drawPlatform(c,theme,[x,y,w,h]){
  const pillar=h>w*1.2;
  if(theme==='jungle'){
    box(c,x,y,w,h,6,shade(c,y,y+Math.min(h,120),'#8a5b36','#52321f'),2.5);
    c.save();c.beginPath();c.roundRect(x,y,w,h,6);c.clip();
    const r=randomizer(x*7+y+w);
    c.fillStyle='#0000001f';for(let i=0;i<w*h/1500;i++){c.beginPath();c.roundRect(x+r()*w,y+16+r()*h,14+r()*24,7+r()*8,4);c.fill()}
    c.restore();
    if(pillar)return;
    c.beginPath();c.moveTo(x-3,y+9);
    for(let px=x;px<=x+w-7;px+=14)c.quadraticCurveTo(px+7,y+15+((px*7)%9),Math.min(x+w+3,px+14),y+8);
    c.lineTo(x+w+3,y-2);c.lineTo(x-3,y-2);c.closePath();finish(c,shade(c,y-2,y+17,'#a6e34c','#3f9a35'),2);
    c.strokeStyle='#c4f368';c.lineWidth=2;c.beginPath();for(let px=x+6;px<x+w-4;px+=11){const k=((px*13)%7)-3;c.moveTo(px,y-1);c.lineTo(px+k,y-6-Math.abs(k))}c.stroke();
  }else if(theme==='ice'){
    c.fillStyle='#bfeaff';c.strokeStyle='#2f6ba5';c.lineWidth=1.6;
    for(let px=x+12;px<x+w-10;px+=19){const l=8+((px*11)%15);c.beginPath();c.moveTo(px-5,y+h-2);c.lineTo(px,y+h+l);c.lineTo(px+5,y+h-2);c.fill();c.stroke()}
    box(c,x,y,w,h,8,shade(c,y,y+h,'#a9e1ff','#3f83c4'),2.5);
    c.strokeStyle='#ffffff90';c.lineWidth=2;for(let px=x+24;px<x+w-20;px+=52){c.beginPath();c.moveTo(px,y+h-7);c.lineTo(px+14,y+13);c.stroke()}
    box(c,x-3,y-3,w+6,11,6,'#fbfeff',2);
  }else if(theme==='lava'){
    box(c,x,y,w,h,5,shade(c,y,y+Math.min(h,140),'#5b4a52','#231a21'),2.5);
    const r=randomizer(x*3+y);c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();c.strokeStyle='#ff7a1f';c.lineWidth=2;c.shadowColor='#ff6a00';c.shadowBlur=8;
    for(let px=x+22;px<x+w;px+=62){c.beginPath();let qx=px,qy=y+12;c.moveTo(qx,qy);for(let i=0;i<4&&qy<y+h;i++){qx+=(r()-.5)*34;qy+=9+r()*15;c.lineTo(qx,qy)}c.stroke()}
    c.restore();box(c,x-2,y-2,w+4,9,4,'#8c7a80',2);
  }else{
    box(c,x,y,w,h,5,shade(c,y,y+Math.min(h,120),'#454a78','#191b3a'),2.5);
    c.strokeStyle='#ffffff1c';c.lineWidth=1.5;c.beginPath();for(let px=x+34;px<x+w-8;px+=34){c.moveTo(px,y+9);c.lineTo(px,y+h-3)}c.stroke();
    c.save();c.shadowColor='#35f0ff';c.shadowBlur=12;c.fillStyle='#5ff6ff';c.fillRect(x+4,y+1,w-8,4);c.restore();
  }
}

export function drawLiquid(c,theme,level,x0,x1,bottom,t){
  const [top,deep]=LIQUID[theme];
  for(const [shift,alpha,amp] of [[-7,.45,5],[0,.88,4]]){
    c.beginPath();c.moveTo(x0,bottom);
    for(let x=x0;x<=x1+16;x+=16)c.lineTo(x,level+shift+Math.sin(x/46+t*(shift?1.3:-1.7))*amp);
    c.lineTo(x1+16,bottom);c.closePath();
    c.globalAlpha=alpha;c.fillStyle=shade(c,level-10,level+110,top,deep);c.fill();
    if(!shift){c.globalAlpha=.8;c.strokeStyle='#ffffff90';c.lineWidth=2.5;c.stroke()}
  }
  c.globalAlpha=1;
}

export function drawArena(c,map,water,t){
  for(const p of map.platforms)drawPlatform(c,map.theme,p);
  if(map.teleport)for(const x of [0,1280]){
    const g=c.createLinearGradient(x-34,0,x+34,0);g.addColorStop(0,'#4dff9a00');g.addColorStop(.5,'#4dff9a');g.addColorStop(1,'#4dff9a00');
    c.globalAlpha=.55+.2*Math.sin(t*3);c.fillStyle=g;c.fillRect(x-34,-900,68,water+900);c.globalAlpha=1;
  }
}

// ---- Wapendemo voor de uitlegpopup (300×170) ----
const mix=(a,b,u)=>a+(b-a)*u;
export function drawDemo(c,weapon,bot,color,t){
  const T=t%3.4,floor=132,foe=bot==='pixel'?'rakker':'pixel',foeColor=COLORS[1];
  const g=c.createLinearGradient(0,0,0,170);g.addColorStop(0,'#0b1024');g.addColorStop(.7,'#18285c');g.addColorStop(1,'#0d3b9a');c.fillStyle=g;c.fillRect(0,0,300,170);
  c.strokeStyle='#7ea2ff30';c.lineWidth=1;c.beginPath();for(let x=0;x<=300;x+=20){c.moveTo(x,0);c.lineTo(x,floor);c.lineTo((x-150)*1.8+150,170)}for(let y=12;y<floor;y+=20){c.moveTo(0,y);c.lineTo(300,y)}for(const y of [132,140,152])c.moveTo(0,y),c.lineTo(300,y);c.stroke();
  const wall=(x,y,h)=>{box(c,x,y,13,h,2,'#3c7df0',0);c.strokeStyle='#dfeaff';c.lineWidth=1.6;c.stroke()};
  const S=.72,ground=floor-28*S,me={x:46,y:ground},them={x:252,y:ground};
  const arc=(ax,ay,bx,by,h,u)=>[mix(ax,bx,u),mix(ay,by,u)-Math.sin(u*Math.PI)*h];
  // Volgt een reeks bogen; elk deel is [ax,ay,bx,by,hoogte,duur].
  const follow=(parts,clock)=>{for(const p of parts){if(clock<p[5]){const u=clock/p[5],a=arc(...p.slice(0,5),u),b=arc(...p.slice(0,5),Math.min(1,u+.03));return{x:a[0],y:a[1],a:Math.atan2(b[1]-a[1],b[0]-a[0]),done:false}}clock-=p[5]}const p=parts.at(-1);return{x:p[2],y:p[3],a:0,done:true,after:clock}};
  const dots=parts=>{c.fillStyle='#ffffffb0';for(const p of parts)for(let i=1;i<14;i++){const [x,y]=arc(...p.slice(0,5),i/14);c.fillRect(x-1,y-1,2,2)}};
  const boom=(x,y,size,since)=>{if(since<0||since>.55)return false;const u=since/.55;glow(c,x,y,size*(.7+u),'#ffb52e',1-u);c.save();c.translate(x,y);c.globalAlpha=1-u;star(c,size*(.5+u*.5),size*.28,9,'#ff7a1e');star(c,size*(.3+u*.3),size*.15,9,'#fff1a0');c.restore();return true};
  let hurt=false,foeAt=them,meAt=me,angle=-.55,showMe=true;
  const clock=T-.35,start=[me.x+26,me.y-20];
  const path={
    missile:[[...start,them.x-14,them.y-6,48,1.1]],
    pointer:[[...start,190,floor-6,42,.9],[190,floor-6,214,floor-6,9,.35]],
    grenade:[[...start,186,floor-8,46,.9],[186,floor-8,222,floor-8,15,.4],[222,floor-8,236,floor-8,2,.25]],
    bouncer:[[...start,161,66,8,.45],[161,66,105,40,4,.35],[105,40,them.x-8,them.y-18,30,.9]],
    well:[[...start,206,floor-7,46,1]],
    drill:[[...start,them.x-14,them.y-6,30,1.2]],
    cluster:[[...start,150,26,8,.7]]
  }[weapon];
  if(weapon==='bouncer'){wall(92,16,48);wall(168,54,78)}
  if(weapon==='drill')wall(158,34,98);
  if(path&&weapon!=='cluster')dots(path);
  if(path&&clock>0){
    const p=follow(path,clock);
    if(weapon==='cluster'){
      if(!p.done)drawShot(c,'cluster',p.x,p.y,p.a,T,.75);
      else{boom(150,26,22,p.after);for(let i=0;i<5;i++){const ex=130+i*33,u=p.after/.9;if(u<1){const [x,y]=[mix(150,ex,u),mix(26,floor-4,u*u)];drawShot(c,'clusterlet',x,y,Math.PI/2-(i-2)*.12,T,.8)}else boom(ex,floor-6,18,p.after-.9)}hurt=p.after>.9&&p.after<1.6}
    }else if(!p.done)drawShot(c,weapon,p.x,p.y,p.a,T,.75);
    else if(weapon==='pointer'){
      if(p.after<1.3){c.fillStyle=`rgba(255,50,70,${.25+.12*Math.sin(T*20)})`;c.fillRect(176,0,78,floor);drawShot(c,'pointer',214,floor-6,0,T,.75)}
      for(let i=0;i<3;i++){const u=(p.after-.45-i*.14)/.5,x=190+i*26;if(u>0&&u<1)drawShot(c,'rocket',x,mix(-16,floor-6,u),Math.PI/2,T,.8);else if(u>=1)boom(x,floor-6,22,(u-1)*.5)}
      hurt=p.after>1.1&&p.after<1.7;
    }else if(weapon==='well'){
      const pull=Math.min(1,p.after/.9);
      if(pull<1){glow(c,206,floor-10,52,'#9a3dff',.8);c.strokeStyle='#d9a5ff';c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.arc(206,floor-10,12+i*11,T*7+i*2,T*7+i*2+3.4);c.stroke()}}
      foeAt={x:mix(them.x,226,pull),y:them.y-Math.sin(pull*Math.PI)*6};if(pull>=1)boom(212,floor-12,38,p.after-.9);hurt=pull>.95&&p.after<1.6;
    }else{boom(p.x,p.y,weapon==='grenade'?52:weapon==='bouncer'?40:32,p.after);hurt=p.after<.8}
  }
  if(weapon==='shield'){
    angle=-.12;const parts=[[them.x-24,them.y-16,me.x+50,me.y-9,0,.8],[me.x+50,me.y-9,them.x-14,them.y-4,16,.8]];dots(parts);
    if(clock>0){const p=follow(parts,clock);if(!p.done)drawShot(c,'missile',p.x,p.y,p.a,T,.75);else{boom(p.x,p.y,32,p.after);hurt=p.after<.8}}
  }
  if(weapon==='jump'||weapon==='bouncejump'){
    const parts=weapon==='jump'?[[me.x,me.y,170,60-28*S,40,1.2]]:[[me.x,me.y,132,them.y,58,.7],[132,them.y,them.x-22,them.y-20,46,.6],[them.x-22,them.y-20,175,them.y,26,.6]];
    if(weapon==='jump')box(c,140,60,68,10,2,'#3c7df0',0);
    dots(parts);const p=clock>0?follow(parts,clock):{x:me.x,y:me.y};meAt=p;angle=-.2;hurt=weapon==='bouncejump'&&clock>1.3&&clock<2;
    if(weapon==='bouncejump'&&clock>1.3)boom(them.x-20,them.y-12,20,clock-1.3);
  }
  if(showMe){drawBot(c,bot,{x:meAt.x,y:meAt.y,scale:S,angle,color,outline:'#fff',t,face:'angry'});if(weapon==='bouncejump'&&clock>0){c.strokeStyle='#ffd75e';c.lineWidth=2.5;c.fillStyle='#ffd75e40';c.beginPath();c.arc(meAt.x,meAt.y-3,31,0,TAU);c.fill();c.stroke()}}
  if(weapon==='shield')drawShield(c,me.x,me.y,-.12,t,.95),c.globalAlpha=1;
  drawBot(c,foe,{x:foeAt.x,y:foeAt.y,scale:S,angle:Math.PI,color:foeColor,outline:'#ff3b3b',t,face:hurt?'hurt':'idle'});
}
export {glow,star,shade,box};
