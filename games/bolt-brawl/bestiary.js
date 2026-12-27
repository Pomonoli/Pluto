// De acht extra bots van Bolt Brawl met hun projectielen, iconen en demo's.
import {INK,tint,glow,star,shade,box,poly,disc,barrel,screen,seam,rivets,rocket,flame,finish,drawBot,drawShot} from './art.js?v=3';

const TAU=Math.PI*2;
function curve(c,pts,fill,line){
  // Vloeiende gesloten vorm door de middens van de punten.
  const n=pts.length/2,p=i=>[pts[(i%n)*2],pts[(i%n)*2+1]];
  c.beginPath();for(let i=0;i<n;i++){const [x,y]=p(i),[a,b]=p(i+1);if(!i){const [q,r]=p(n-1);c.moveTo((q+x)/2,(r+y)/2)}c.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2)}
  c.closePath();finish(c,fill,line);
}
const line=(c,color,wide,...p)=>{if(tint)return;c.strokeStyle=color;c.lineWidth=wide;c.lineCap=c.lineJoin='round';c.beginPath();for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[0],p[1]);c.stroke()};
const eye=(c,x,y,color,r=2.2)=>{if(tint)return;glow(c,x,y,r*3.4,color,.8);c.fillStyle=color;c.beginPath();c.ellipse(x,y,r*1.4,r*.8,.25,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x+.6,y-.3,r*.35,0,TAU);c.fill()};
const teeth=(c,x0,y0,x1,y1,n,size)=>{for(let i=0;i<n;i++){const u=(i+.5)/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;poly(c,[x-2.2,y,x+2.2,y,x+.4,y+size],'#fff6e0',1)}};
function bolt(c,x0,y0,x1,y1,seed,wide,color='#7df3ff'){
  const pts=[],n=9,dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1;
  for(let i=0;i<=n;i++){const u=i/n,j=i&&i<n?Math.sin(i*12.9+seed*7.3)*l*.045:0;pts.push(x0+dx*u-dy/l*j,y0+dy*u+dx/l*j)}
  c.save();c.globalCompositeOperation='lighter';line(c,color+'55',wide*3.2,...pts);line(c,color,wide*1.4,...pts);line(c,'#ffffff',wide*.6,...pts);c.restore();
}
function bat(c,x,y,s,flap,fill='#2c1a34'){
  const w=9*s,h=6*s*flap;
  c.beginPath();c.moveTo(x,y-2*s);c.lineTo(x+1.5*s,y-4*s);c.lineTo(x+2.4*s,y-1.5*s);c.quadraticCurveTo(x+w*.6,y-h-2*s,x+w,y-h);c.quadraticCurveTo(x+w*.75,y-h*.2+2*s,x+w*.5,y+1.5*s);c.lineTo(x,y+4*s);c.lineTo(x-w*.5,y+1.5*s);c.quadraticCurveTo(x-w*.75,y-h*.2+2*s,x-w,y-h);c.quadraticCurveTo(x-w*.6,y-h-2*s,x-2.4*s,y-1.5*s);c.lineTo(x-1.5*s,y-4*s);c.closePath();c.fillStyle=fill;c.fill();
  c.fillStyle='#ff4338';c.fillRect(x-1.5*s,y-1.6*s,1*s,1*s);c.fillRect(x+.6*s,y-1.6*s,1*s,1*s);
}
// Zwerm waarin Vlerk verandert tijdens zijn schemervlucht.
export function drawSwarm(c,x,y,t,alpha=1){
  c.save();c.globalAlpha=alpha;glow(c,x,y,58,'#3a1030',.6);
  for(let i=0;i<13;i++){const a=i*2.4+t*(i%2?2.6:-2.1),r=8+(i*7%30);bat(c,x+Math.cos(a)*r*1.25,y-4+Math.sin(a)*r,1+i%3*.22,Math.sin(t*22+i*2),i%3?'#1b1424':'#5b1020')}
  c.restore();
}
export {bolt as drawBolt};

export const MORE_BOTS={
  tyran(c,o){
    curve(c,[-22,-14,-40,-10,-53,-15,-62,-30,-58,-12,-44,3,-22,4],shade(c,-28,4,'#b8703a','#5a2d16'));
    for(const [x,y] of [[-34,-11],[-44,-12],[-53,-18]])poly(c,[x-4,y+1,x-3,y-8,x+4,y],'#6b3419',1.4);
    line(c,'#ff5a2c',3,-31,-8,-33,1);line(c,'#ff5a2c',3,-41,-8,-43,0);line(c,'#ff5a2c',2.5,-50,-13,-53,-6);
    barrel(c,8,-12,o.aim,o.recoil,()=>{
      const jaw=o.recoil*5+(o.face==='angry'?2:0);
      poly(c,[-4,-9,14,-10,18,-7,18,8,12,10,-4,9],shade(c,-10,10,'#a9632f','#57290f'));
      line(c,'#ff5a2c',2.6,3,-8,5,2);line(c,'#ff5a2c',2.6,9,-8,11,1);
      curve(c,[14,4,24,4+jaw,38,5+jaw,47,4+jaw,46,10+jaw,34,14+jaw,20,13+jaw,13,9],shade(c,2,14+jaw,'#e6b768','#9a6a2c'));
      for(let i=0;i<4;i++)poly(c,[26+i*5,6+jaw,30+i*5,6+jaw,28+i*5,1+jaw],'#fff6e0',1);
      teeth(c,27,1,49,-1,5,5.5);
      poly(c,[12,-8,18,-15,28,-14,34,-10,46,-11,53,-5,51,1,38,2,26,3,16,4],shade(c,-15,4,'#c07a40','#74391a'));
      for(const x of [16,22,28])poly(c,[x-3,-13,x-2,-19,x+3,-13],'#6b3419',1.3);
      if(!tint){c.fillStyle='#20100a';c.beginPath();c.arc(48,-6,1.3,0,TAU);c.fill()}
      eye(c,29,-7,'#d8ff3a');line(c,INK,2.4,24,-11.5,33,-8.5);
    });
    for(const x of [-18,2,20]){
      if(!x)continue;for(let i=0;i<9;i++){const a=o.turn+i*TAU/9;poly(c,[x+Math.cos(a-.22)*8,19+Math.sin(a-.22)*8,x+Math.cos(a)*12.5,19+Math.sin(a)*12.5,x+Math.cos(a+.22)*8,19+Math.sin(a+.22)*8],'#d9a24a',1.1)}
      disc(c,x,19,9,shade(c,10,28,'#575a63','#24262d'));disc(c,x,19,4,'#8b8f9a',1.4);
    }
    for(const [x,y,a] of [[-23,-25,-.7],[-15,-34,-.35],[-4,-38,-.05],[7,-36,.25],[17,-29,.6]]){c.save();c.translate(x,y);c.rotate(a);poly(c,[-6,5,-1,-10,6,5],shade(c,-10,5,'#8c4a22','#4a2210'),1.8);c.restore()}
    curve(c,[-29,-2,-27,-24,-12,-37,8,-37,24,-24,26,-4,18,9,-20,9],shade(c,-36,9,'#b8703a','#874620','#4f2610'));
    for(const p of [[-21,-22,-17,-29],[-24,-13,-19,-15],[12,-33,9,-28],[21,-22,17,-20],[-24,-3,-18,-3]])line(c,'#ff5a2c',3,...p);
    poly(c,[-24,3,-10,1,-6,12,-14,18,-26,14],shade(c,1,18,'#a9632f','#5a2d16'));poly(c,[8,3,22,2,27,13,18,18,8,13],shade(c,1,18,'#a9632f','#5a2d16'));
    for(const x of [-24,-18,-12,12,18,24])poly(c,[x-2.6,14,x+2.6,14,x+1,22],'#f0cf86',1.2);
    screen(c,-15,-25,31,20,o.color,o.face,o.t);
  },
  donder(c,o){
    barrel(c,6,-10,o.aim,o.recoil,()=>{
      box(c,2,-4.5,28,9,2,shade(c,-5,5,'#a5643a','#4c2814'));for(const x of [9,15,21])line(c,'#2b160b',2,x,-4,x+2,4);
      if(!tint)glow(c,40,0,24,'#4fe6ff',.45+.2*Math.sin(o.t*5));
      poly(c,[29,-9,33,-17,48,-17,52,-9,52,9,48,17,33,17,29,9],shade(c,-17,17,'#a9b1c0','#5a6172','#2c303c'));
      poly(c,[33,-8,36,-12,45,-12,48,-8,48,8,45,12,36,12,33,8],shade(c,-12,12,'#4b5262','#1f232d'),1.4);
      line(c,'#f0b93a',1.8,31,-9,34,-15,47,-15,50,-9);line(c,'#f0b93a',1.8,31,9,34,15,47,15,50,9);
      poly(c,[40.5,-8,46,0,40.5,8,35,0],shade(c,-8,8,'#d8fdff','#29b6f0'),1.4);
      line(c,'#aef6ff',1.4,40,-8,38,-12);line(c,'#aef6ff',1.4,41,8,44,12);
    });
    // Zwevend plateau op bliksem.
    if(!tint){glow(c,0,24,38,'#36c8ff',.75);for(let i=0;i<4;i++)bolt(c,-26+i*13,17,-18+i*13+Math.sin(o.t*9+i)*5,30,i+Math.floor(o.t*14),1.1)}
    poly(c,[-34,9,-27,5,27,5,34,9,30,22,24,25,-24,25,-30,22],shade(c,5,25,'#8b93a4','#4a505f','#232731'));
    line(c,'#f0b93a',1.8,-27,9,27,9);line(c,'#f0b93a',1.8,-23,21.5,23,21.5);
    if(!tint){c.strokeStyle='#8defff';c.lineWidth=1.7;for(const x of [-13,0,13]){c.beginPath();for(let i=0;i<20;i++){const a=i*.55,r=i*.24;c.lineTo(x+Math.cos(a)*r,15.2+Math.sin(a)*r)}c.stroke()}}
    poly(c,[-23,-21,-15,-30,15,-30,23,-21,23,-4,15,5,-15,5,-23,-4],shade(c,-30,5,'#8d95a6','#555c6c','#2a2e39'));
    line(c,'#f0b93a',1.8,-20,-19.5,-13.5,-27.5,14,-27.5,20.5,-19.5,20.5,-5,14,2.5,-13.5,2.5,-20,-5,-20,-19.5);
    // Wolvenvacht over de romp.
    curve(c,[-34,-10,-38,-22,-30,-33,-17,-40,2,-40,14,-37,20,-29,8,-30,-4,-29,-14,-30,-22,-25,-26,-12],shade(c,-41,-10,'#ffffff','#c3d2ea','#7d90b6'));
    poly(c,[4,-38,6,-48,13,-39],'#dbe5f6',1.6);poly(c,[-3,-39,-3,-47,4,-39],'#a9bada',1.6);
    curve(c,[2,-40,14,-41,23,-36,31,-32,30,-28,20,-28,8,-29,1,-33],shade(c,-41,-28,'#fff','#b6c6e2'));
    if(!tint){c.fillStyle='#1a1d28';c.beginPath();c.ellipse(30,-31,2.3,1.8,0,0,TAU);c.fill()}
    eye(c,17,-35,'#4fdcff',1.5);line(c,'#e8433a',2.2,11,-40,15,-31);
    for(const p of [[-30,-17,-33,-24],[-25,-26,-29,-32],[-15,-33,-19,-37],[-5,-33,-8,-37]])line(c,'#8ea1c6',1.6,...p);
    screen(c,-15,-25,31,20,o.color,o.face,o.t);
  },
  sheriff(c,o){
    poly(c,[-22,-20,-33,-27,-41,-38,-34,-37,-24,-29,-16,-28],shade(c,-38,-20,'#c9ced9','#5b616f'));
    barrel(c,5,-12,o.aim,o.recoil,()=>{
      poly(c,[20,3,42,3,42,8,22,8],shade(c,3,8,'#7a8191','#2a2d37'),1.6);
      box(c,2,-8,48,13,3,shade(c,-8,5,'#aab1c0','#5f6675','#292d38'));poly(c,[41,-8,43,-14,48,-8],'#8b93a3',1.5);
      box(c,46,-9.5,6,16,2,shade(c,-9,6,'#c5cbd8','#3b404d'),1.6);
      line(c,'#e9b84a',1.5,24,-4,29,-6,33,-3,38,-6,43,-3);line(c,'#ffffff80',1.6,22,-6.3,44,-6.3);
      for(let i=0;i<4;i++)box(c,5+i*4,-10,4.6,17,2.2,shade(c,-10,7,'#d99a55','#8a5326'),1.4);
    });
    poly(c,[-4,8,8,8,6,18,0,20],'#4a4f5c',1.6);
    for(const x of [-18,18]){
      disc(c,x,15.5,12.5,shade(c,3,28,'#b8733c','#5c3014'));disc(c,x,15.5,8.6,'#241812',1.6);
      if(!tint)for(let i=0;i<8;i++){const a=o.turn+i*TAU/8;line(c,'#c98a4c',2.4,x,15.5,x+Math.cos(a)*8.5,15.5+Math.sin(a)*8.5)}
      if(!tint)for(let i=0;i<4;i++){const a=o.turn+i*TAU/4;c.strokeStyle='#9aa1b0';c.lineWidth=3.2;c.beginPath();c.arc(x,15.5,10.6,a,a+.6);c.stroke()}
      disc(c,x,15.5,4,'#8a5326',1.3);if(!tint){c.save();c.translate(x,15.5);c.rotate(-.3+o.turn);star(c,3.3,1.5,5,'#ffd75e');c.restore()}
    }
    poly(c,[-25,-18,-17,-30,14,-30,22,-23,22,1,16,7,-20,7,-27,-2],shade(c,-30,7,'#8a91a1','#4d5361','#23262f'));
    line(c,'#e9b84a',1.6,-22,-16,-15.5,-27.5,13,-27.5,19.5,-22,19.5,0,14.5,4.5,-18.5,4.5,-24,-3,-22,-16);
    line(c,'#e9b84a',1.4,-20,-3,-17,1,-12,-1,-7,2,-1,-1,5,2,11,-1,16,1);rivets(c,-21,-8,18,-12);
    // Hoed.
    curve(c,[-27,-33,-20,-30,0,-28,18,-31,26,-37,22,-28,4,-24,-18,-26],shade(c,-37,-25,'#ffffff','#bfc3cf'));
    curve(c,[-14,-29,-13,-42,-7,-47,0,-44,7,-47,13,-41,14,-29,0,-27],shade(c,-47,-28,'#ffffff','#d5d8e0'));
    poly(c,[-14,-33,14,-33.5,14.5,-29.5,-14,-29],'#a5602c',1.2);if(!tint){c.save();c.translate(1,-34);c.rotate(-.3);star(c,5.4,2.5,5,INK);star(c,4.2,1.9,5,'#ffd75e');c.restore()}
    screen(c,-15,-24,31,20,o.color,o.face,o.t);
  },
  schim(c,o){
    const wave=Math.sin(o.t*5)*4;
    // Sjaal en wapen op de rug.
    c.save();c.translate(-20,-24);c.rotate(-.7);box(c,-22,-2.5,24,5,2,'#30303a',1.6);c.beginPath();c.moveTo(-20,-3);c.quadraticCurveTo(-34,-8,-34,-22);c.quadraticCurveTo(-24,-14,-15,-3);c.closePath();finish(c,shade(c,-22,0,'#e8edf6','#7e889c'),1.6);c.restore();
    curve(c,[-16,-6,-32,-9,-44,-3+wave,-58,-9-wave,-52,3-wave,-40,8+wave,-26,3,-14,4],shade(c,-10,8,'#ee3b3b','#8c1420'));
    barrel(c,5,-11,o.aim,o.recoil,()=>{
      box(c,4,-6.5,32,13,2,shade(c,-7,7,'#4b4b58','#1d1d26','#0e0e14'));
      box(c,9,-8,9,16,2,shade(c,-8,8,'#ffe08a','#a97316'),1.6);line(c,'#e2ab3a',1.6,22,-5,26,0,22,5);line(c,'#e2ab3a',1.6,28,-5,32,0,28,5);
      poly(c,[35,-9,39,-11,46,-9,48,-4,48,4,46,9,39,11,35,9],shade(c,-11,11,'#c3cbdb','#626b7e'));poly(c,[39,-10,42,-16,45,-9],'#a9b3c6',1.3);
      if(!tint){c.fillStyle='#08080c';c.beginPath();c.ellipse(47,0,1.8,4.5,0,0,TAU);c.fill()}
    });
    for(const s of [-1,1]){
      poly(c,[s*8,4,s*22,2,s*28,11,s*24,20,s*18,18,s*18,12,s*9,13],shade(c,2,20,'#3b3b48','#14141b'));
      poly(c,[s*17,18,s*25,17,s*33,28,s*13,28],shade(c,17,28,'#7e889c','#2b303c'));
      for(const [x,y] of [[24,4],[28,11]])poly(c,[s*(x-3),y-1,s*(x+6),y-6,s*(x+1),y+4],'#c3cbdb',1.2);
      disc(c,s*18,13,3,'#c3cbdb',1.3);
    }
    poly(c,[-12,4,12,4,9,17,0,21,-9,17],shade(c,4,20,'#f0b53a','#8b5a12'));poly(c,[-6,7,6,7,4,16,-4,16],shade(c,7,16,'#98a2b6','#4b5364'),1.5);
    curve(c,[-24,-4,-25,-24,-14,-35,4,-37,18,-32,24,-20,23,-3,12,5,-14,5],shade(c,-36,5,'#4a4a58','#22222c','#101017'));
    curve(c,[-26,-4,-10,-3,8,-3,25,-6,24,3,8,7,-12,7,-25,3],shade(c,-5,7,'#f04444','#96182a'));line(c,'#7a1020',1.5,-18,2,-6,3,6,2.5,18,0);
    // Stalen kroon met hoorns.
    poly(c,[-24,-22,-26,-34,-18,-29,-14,-40,-7,-32,4,-47,9,-32,18,-38,19,-29,27,-32,23,-21,10,-26,-10,-26],shade(c,-47,-21,'#e3e9f4','#8892a7','#535c70'));
    screen(c,-15,-24,31,19,o.color,o.face,o.t);line(c,'#f0b53a',2,-15,-12,-15,-23,0,-20,16,-23,16,-12);
  },
  haai(c,o){
    const pulse=1+.25*Math.sin(o.t*24);
    if(!tint)for(const [x,y,a] of [[-17,18,2.1],[17,18,1.2],[-34,-9,Math.PI]]){c.save();c.translate(x,y);c.rotate(a);glow(c,8,0,13,'#43f5e0',.6);c.fillStyle='#43f5e0';c.beginPath();c.moveTo(2,-4);c.lineTo(14*pulse,0);c.lineTo(2,4);c.fill();c.fillStyle='#e6fffb';c.beginPath();c.moveTo(2,-2);c.lineTo(8*pulse,0);c.lineTo(2,2);c.fill();c.restore()}
    poly(c,[-22,-17,-42,-46,-34,-44,-14,-26],shade(c,-46,-17,'#4e97ea','#1c448f'));poly(c,[-42,-46,-34,-44,-31,-38,-37,-38],'#ff5a45',1.2);
    poly(c,[-20,-3,-41,8,-34,9,-14,4],shade(c,-3,9,'#3b7fd6','#173a7c'));
    box(c,-34,-15,14,12,3,shade(c,-15,-3,'#5a6274','#1f232e'));
    barrel(c,7,-12,o.aim,o.recoil,()=>{
      const jaw=o.recoil*6+(o.face==='angry'?2:0);
      poly(c,[2,2,16,3,24,9+jaw,40,6+jaw,38,13+jaw,26,17+jaw,10,12,0,8],shade(c,2,17+jaw,'#cfdcee','#7489ab'));
      for(let i=0;i<3;i++)poly(c,[25+i*5,9+jaw-i,29+i*5,8.4+jaw-i,28+i*5,2.6+jaw-i],'#fff',1);
      teeth(c,23,0,50,-4,6,6);
      poly(c,[0,-12,16,-15,34,-12,55,-6,50,-3,30,0,16,3,0,4],shade(c,-15,4,'#5aa6f5','#2a63ba','#b9cbe4'));
      line(c,'#43f5e0',2,6,-3,10,2);line(c,'#43f5e0',2,11,-3,15,1);
      if(!tint){c.fillStyle='#ff4a3a';c.beginPath();c.moveTo(26,-8);c.lineTo(35,-6);c.lineTo(28,-4.4);c.fill()}
      disc(c,14,5,5,shade(c,0,10,'#e2ebf7','#8195b5'),1.6);disc(c,14,5,2.4,'#43c8f5',0);
    });
    poly(c,[-14,-28,2,-49,9,-50,8,-28],shade(c,-50,-28,'#5aa6f5','#1c448f'));poly(c,[3,-42,8.5,-47,7,-30,3,-30],'#43f5e0',0);
    poly(c,[-6,8,12,8,-2,26,-14,27],shade(c,8,27,'#3b7fd6','#d5e1f1'));
    disc(c,-17,13,7,'#2b3040');disc(c,17,13,7,'#2b3040');disc(c,-17,13,3.4,'#43f5e0',1.2);disc(c,17,13,3.4,'#43f5e0',1.2);
    poly(c,[-25,-19,-15,-31,15,-31,24,-20,24,-3,15,8,-15,8,-25,-4],shade(c,-31,8,'#5aa6f5','#2a63ba','#173a7c'));
    line(c,'#d5e1f1',2.6,-20,-3,-12.5,5,13,5,20,-3);line(c,'#43f5e0',1.6,-20.5,-18,-13,-28,12,-28);rivets(c,-20,-10,20.5,-12);
    screen(c,-15,-25,31,21,o.color,o.face,o.t);
  },
  wachter(c,o){
    const step=Math.sin(o.turn)*3;
    line(c,INK,3.4,-17,-32,-25,-50);line(c,'#8b8f9a',1.4,-17,-32,-25,-50);if(!tint)disc(c,-25,-50,2,'#ff5a35',1);
    const leg=(x,knee,foot,dark)=>{
      const g=shade(c,2,28,dark?'#8f887a':'#d8d0bd',dark?'#4b463d':'#847b69');
      poly(c,[x-6,2,x+6,2,knee+5,15,knee-5,15],g);poly(c,[knee-4,13,knee+4,13,foot+3,25,foot-3,25],'#3a3d47',1.8);
      disc(c,knee,14,4.4,'#5c606c',1.6);disc(c,knee,14,1.7,'#c5cad6',0);poly(c,[foot-9,28,foot-7,22,foot+5,21,foot+12,28],g);
    };
    leg(-10,-20,-23+step,true);leg(11,20,22-step,false);
    barrel(c,8,-10,o.aim,o.recoil,()=>{
      poly(c,[4,9,26,12,34,9,14,5],shade(c,5,12,'#5c606c','#1f222b'),1.6);if(!tint)glow(c,26,11,13,'#5fe9ff',.6);
      box(c,2,-5,12,10,3,'#3a3d47');
      poly(c,[10,-8,15,-12,33,-12,36,-8,36,8,33,11,15,11,10,7],shade(c,-12,11,'#efe8d6','#b8af9b','#6d6656'));
      disc(c,22,-1,6.4,'#30333d',1.6);disc(c,22,-1,4,'#5fe9ff',0);if(!tint){glow(c,22,-1,12,'#5fe9ff',.6);disc(c,22,-1,1.8,'#fff',0)}
      box(c,35,-11,15,21,4,shade(c,-11,10,'#8a8779','#3b3a36'));line(c,'#5fe9ff',2.6,46.5,-9,46.5,8);line(c,'#ff5a35',2.4,13,-10,18,-10);
    });
    disc(c,-1,-12,25,shade(c,-37,13,'#f4eddc','#bfb6a2','#6d6656'));
    if(!tint){c.save();c.beginPath();c.arc(-1,-12,24,0,TAU);c.clip();c.strokeStyle='#e85a30';c.lineWidth=4;c.beginPath();c.arc(-1,-12,20.5,-2.7,-.5);c.stroke();c.strokeStyle='#4b463d';c.lineWidth=1.3;c.beginPath();c.moveTo(-10,-37);c.lineTo(-7,-29);c.moveTo(-25,-8);c.lineTo(-18,-7);c.moveTo(8,8);c.lineTo(5,2);c.stroke();c.restore()}
    poly(c,[-32,-25,-21,-29,-18,-6,-26,-1,-33,-6],shade(c,-29,-1,'#e3dbc8','#857c6a'));for(const y of [-20,-16,-12])line(c,'#3a3630',1.8,-29,y,-24,y-1);
    box(c,-34,-2,13,8,2,shade(c,-2,6,'#6b6e79','#25272f'),1.6);rivets(c,14,-28,19,-20);
    screen(c,-16,-24,32,21,o.color,o.face,o.t);
  },
  leeuw(c,o){
    const sway=Math.sin(o.t*3)*4;
    c.lineCap='round';for(const [col,l] of tint?[[tint,12]]:[[INK,8],['#3a3440',4.5]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(-22,-4);c.quadraticCurveTo(-42,2,-47,-18+sway);c.stroke()}
    for(let i=0;i<3;i++)line(c,'#e2ab3a',2.4,-31-i*5,-6-i*2,-31-i*5,1-i*3);
    curve(c,[-52,-16+sway,-55,-28+sway,-47,-41+sway,-46,-31+sway,-39,-34+sway,-41,-20+sway],shade(c,-41,-14,'#fff0a8','#d08a1c'));
    for(const s of [-1,1]){
      poly(c,[s*8,1,s*24,-2,s*27,11,s*21,21,s*13,19,s*15,11],shade(c,-2,21,'#4a4350','#1b1820'));
      line(c,'#e2ab3a',2,s*12,4,s*21,3,s*23,11,s*18,18);disc(c,s*20,11,3,'#2fe07a',1.4);
      poly(c,[s*12,19,s*23,18,s*32,28,s*10,28],shade(c,18,28,'#f0c25a','#8b5a16'));
      for(let i=0;i<3;i++)poly(c,[s*(15+i*6),25,s*(19+i*6),25,s*(20+i*6),30],'#fff3cf',1);
    }
    curve(c,[-27,-6,-26,-24,-12,-34,8,-34,23,-24,25,-6,14,7,-16,7],shade(c,-34,7,'#5a5262','#2e2935','#17141c'));
    for(const [x,y,a] of [[-22,-26,-.7],[-13,-33,-.3],[-3,-36,-.05]]){c.save();c.translate(x,y);c.rotate(a);curve(c,[-5,5,-6,-5,1,-12,3,-4,6,5],shade(c,-12,5,'#ffe28a','#b4751a'),1.6);c.restore()}
    if(!tint){c.strokeStyle='#e2ab3a';c.lineWidth=1.7;c.beginPath();c.arc(-19,-4,4,0,4.4);c.moveTo(-10,3);c.bezierCurveTo(-4,-3,4,8,14,1);c.stroke()}
    screen(c,-17,-25,30,20,o.color,o.face,o.t);
    barrel(c,16,-10,o.aim,o.recoil,()=>{
      const jaw=o.recoil*6+(o.face==='angry'?2:0);
      // Manen in twee lagen.
      for(const [r,n,col] of [[20,13,shade(c,-20,20,'#c98a24','#6d3f0c')],[16,11,shade(c,-16,16,'#ffe28a','#d0891f')]]){c.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n+.12,q=i%2?r*.68:r*(1+.06*Math.sin(i*5));c.lineTo(13+Math.cos(a)*q,Math.sin(a)*q)}c.closePath();finish(c,col,1.8)}
      curve(c,[14,5,24,6+jaw,38,5+jaw,36,12+jaw,26,16+jaw,15,12],shade(c,4,16+jaw,'#e9b452','#8a5414'));
      if(!tint){c.fillStyle='#3a0d10';c.beginPath();c.ellipse(28,4+jaw*.5,8,2+jaw*.5,0,0,TAU);c.fill()}
      teeth(c,25,1,38,0,3,5);
      curve(c,[8,-8,18,-13,28,-10,38,-7,43,-2,39,3,26,3,12,5],shade(c,-13,5,'#ffdc85','#c1801f'));
      poly(c,[38,-6,44,-4,41,0],'#2b1a10',1.2);poly(c,[8,-12,24,-13,30,-8,16,-6],shade(c,-13,-6,'#4a4350','#1b1820'),1.6);
      eye(c,25,-5.4,'#2fe07a',1.7);
    });
  },
  vlerk(c,o){
    const flap=Math.sin(o.t*4)*5;
    if(!tint){glow(c,0,22,40,'#2a1a2c',.7);for(let i=0;i<11;i++){const u=i/10;bat(c,-32+u*64+Math.sin(o.t*3+i)*3,17+(i*5%11)+Math.cos(o.t*4+i*2)*2,1.05,Math.sin(o.t*17+i*1.9),i%4?'#1b1826':'#33202c')}}
    // Vleugel.
    c.beginPath();c.moveTo(-10,-22);c.quadraticCurveTo(-26,-48-flap,-50,-44-flap);c.quadraticCurveTo(-60,-28-flap*.5,-57,-4);c.quadraticCurveTo(-50,-14,-44,-7);c.quadraticCurveTo(-39,-16,-32,-6);c.quadraticCurveTo(-26,-14,-16,-4);c.closePath();finish(c,shade(c,-48,-4,'#ff6a45','#c41f22','#5b0d17'));
    for(const [x,y] of [[-57,-5],[-44,-8],[-32,-7]])line(c,'#28313f',2.4,-14,-22,-50+(x+57)*.3,-43-flap+(x+57)*.35,x,y);
    barrel(c,8,-12,o.aim,o.recoil,()=>{
      const jaw=o.recoil*6+(o.face==='angry'?2:0);
      poly(c,[-3,-8,14,-9,19,-6,18,8,-3,9],shade(c,-9,9,'#3d4a5e','#151a24'));line(c,'#ff4a2c',2.4,3,-7,5,7);line(c,'#ff4a2c',2.4,10,-7,12,7);
      poly(c,[14,3,26,5+jaw,44,5+jaw,42,11+jaw,28,14+jaw,14,10],shade(c,3,14+jaw,'#4a5a72','#1a202c'));
      for(let i=0;i<4;i++)poly(c,[27+i*4.6,6+jaw,31+i*4.6,6+jaw,30+i*4.6,.6+jaw],'#ff4a38',1);
      teethRed(c);
      poly(c,[12,-9,22,-13,34,-10,48,-9,53,-3,50,1,30,2,14,5],shade(c,-13,5,'#5d7090','#232b3a'));
      poly(c,[14,-10,8,-25,23,-13],shade(c,-25,-10,'#4a5a72','#1a202c'),1.6);poly(c,[14.5,-12,11,-20,19,-13],'#e0302a',0);
      for(const x of [36,41,46])poly(c,[x-2,-9,x,-14,x+2.4,-9],'#ff4a38',1);
      eye(c,30,-5,'#ff5a35',1.8);
    });
    for(let i=0;i<7;i++){const a=-2.9+i*.42;c.save();c.translate(-1+Math.cos(a)*25,-11+Math.sin(a)*23);c.rotate(a+Math.PI/2);poly(c,[-4.5,4,0,-11,4.5,4],shade(c,-11,4,'#ff6a45','#8e1420'),1.6);c.restore()}
    curve(c,[-28,-4,-28,-24,-13,-36,10,-36,25,-24,25,-3,13,10,-15,10],shade(c,-36,10,'#5d7090','#2c3648','#131822'));
    for(const p of [[-23,-22,-17,-28],[17,-28,22,-21],[-24,-6,-20,0],[20,1,23,-6]])line(c,'#ff4a2c',2.4,...p);line(c,'#8ea3c4',1.6,-19,4,-8,7,8,7,17,3);
    screen(c,-16,-25,32,21,o.color,o.face,o.t);
    for(const x of [-10,-3,5,12])poly(c,[x-2.4,-26,x+2.4,-26,x,-19.5],'#e0302a',1.1);
    for(const x of [-16,16])poly(c,[x-4,8,x+4,8,x+(x<0?-3:3),19],shade(c,8,19,'#e0302a','#6b0f1a'),1.5);
  }
};
const teethRed=c=>{for(let i=0;i<5;i++){const x=27+i*4.8;poly(c,[x-2,1,x+2,1,x+.4,6.4],'#ff4a38',1)}};

export const MORE_SHOTS={
  rune(c,t){
    if(!tint)glow(c,0,0,22,'#39d0ff',.6+.2*Math.sin(t*12));poly(c,[-9,-7,-2,-12,8,-9,12,0,7,9,-3,12,-11,5],shade(c,-12,12,'#7a8294','#2c313d'));
    line(c,'#8df6ff',2.4,-3,7,-3,-7,4,-3,-3,1,5,6);
  },
  gas(c,t){
    if(!tint)glow(c,0,0,22,'#b14bff',.5+.2*Math.sin(t*10));disc(c,0,0,11,shade(c,-11,11,'#b872ff','#4a1583'));box(c,-6,-15,12,6,2,'#e2ab3a',1.6);
    if(!tint){c.fillStyle='#f3e2ff';c.beginPath();c.arc(0,-1,5,0,TAU);c.fill();c.fillRect(-3,2,6,4);c.fillStyle='#3a0d66';c.beginPath();c.arc(-2,-1,1.5,0,TAU);c.arc(2,-1,1.5,0,TAU);c.fill()}
  },
  bullet(c){
    if(!tint)glow(c,-6,0,14,'#ffb347',.6);c.beginPath();c.moveTo(-9,-4);c.lineTo(3,-4);c.quadraticCurveTo(10,-3,12,0);c.quadraticCurveTo(10,3,3,4);c.lineTo(-9,4);c.closePath();finish(c,shade(c,-4,4,'#ffe59a','#b8791c'),1.5);line(c,'#7a4a10',1.4,1,-3.6,1,3.6);
  },
  star(c){for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4);poly(c,[0,-13,4.5,-3.5,0,0,-3.5,-3],shade(c,-13,0,'#eef2fa','#7e889c'),1.4);c.restore()}disc(c,0,0,3,'#2b303c',1)},
  shark(c,t){
    flame(c,-13,9,t);if(!tint)glow(c,-14,0,16,'#43f5e0',.6);poly(c,[-16,-8,-8,-4,-8,4,-16,8],'#1c448f',1.4);poly(c,[-6,-4,-2,-13,4,-5],'#2a63ba',1.4);
    c.beginPath();c.moveTo(-12,0);c.quadraticCurveTo(-4,-8,16,-3);c.lineTo(9,0);c.lineTo(15,4);c.quadraticCurveTo(-2,8,-12,0);c.closePath();finish(c,shade(c,-7,7,'#5aa6f5','#d5e1f1'),1.6);if(!tint){c.fillStyle='#ff4a3a';c.fillRect(5,-3.4,3,1.8)}
  },
  lion(c,t){
    flame(c,-15,19,t);if(!tint)glow(c,-10,0,30,'#ffb52e',.6);rocket(c,34,17,['#4a4350','#17141c'],'#e2ab3a');
    c.beginPath();for(let i=0;i<20;i++){const a=i*Math.PI/10,q=i%2?9:14;c.lineTo(9+Math.cos(a)*q,Math.sin(a)*q)}c.closePath();finish(c,shade(c,-14,14,'#ffdc70','#b06a14'),1.6);
    disc(c,12,0,7.5,shade(c,-7,7,'#ffe7a0','#d0912c'),1.5);if(!tint){c.fillStyle='#2fe07a';c.fillRect(12,-4,4,2);c.fillStyle='#2b1a10';c.beginPath();c.arc(18.5,0,2,0,TAU);c.fill();c.fillStyle='#5b1014';c.fillRect(13,3,5,2.4)}
  },
  bat(c,t){if(tint)return;glow(c,0,0,22,'#ff3b2c',.75);bat(c,0,0,1.7,Math.sin(t*26))}
};

const leap=(c,color)=>{line(c,INK,7,-19,12,-15,-8,-2,-14);line(c,color,3.4,-19,12,-15,-8,-2,-14)};
export const MORE_ICONS={
  stomp(c){
    for(const [x,r] of [[-14,6],[14,6],[0,9]]){c.save();c.translate(x,14);star(c,r+2,r*.6,9,INK);star(c,r,r*.5,9,'#ff7b22');star(c,r*.55,r*.3,8,'#ffe98a');c.restore()}
    poly(c,[-8,-21,8,-21,9,2,-9,2],shade(c,-21,2,'#c07a40','#74391a'));line(c,'#ff5a2c',3,-6,-15,0,-12);line(c,'#ff5a2c',3,6,-9,0,-6);for(const x of [-10,0,10])poly(c,[x-5,1,x+5,1,x+3,12,x-3,12],shade(c,1,12,'#ffdf95','#c08a30'),1.6);
  },
  tail(c){c.save();c.globalAlpha=.4;c.strokeStyle='#ffd9a0';c.lineWidth=5;c.beginPath();c.arc(-2,8,20,-2.4,-.4);c.stroke();c.restore();curve(c,[-20,-6,-8,-14,4,-4,20,-8,12,4,-2,14,-16,12],shade(c,-14,14,'#c07a40','#5a2d16'),2.2);line(c,'#ff5a2c',3,-11,-6,-9,6);line(c,'#ff5a2c',3,-2,-3,0,7);line(c,'#ff5a2c',3,7,-2,8,3)},
  runes(c,t){for(const x of [-14,0,14]){bolt(c,x+3,-21,x,8,x+2,2.2);c.save();c.translate(x,x?11:14);c.scale(.62,.62);MORE_SHOTS.rune(c,t);c.restore()}},
  bolt(c){poly(c,[-21,3,-4,-10,-1,-2,21,-7,5,9,1,2],shade(c,-10,9,'#e6feff','#2fc3f5'),2.4)},
  revolver(c){for(const [x,y] of [[-6,-13],[7,-6],[-8,1],[6,8],[-5,14]]){line(c,'#ffffff70',2,x-16,y,x-9,y);c.save();c.translate(x,y);c.scale(.95,.95);MORE_SHOTS.bullet(c);c.restore()}},
  whip(c){c.lineCap='round';for(const [col,l] of [[INK,8],['#c98a4c',4.4]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.ellipse(4,-7,14,10,-.3,0,TAU);c.moveTo(-7,0);c.quadraticCurveTo(-16,8,-5,12);c.quadraticCurveTo(4,15,-2,20);c.stroke()}},
  blink(c,t){glow(c,0,0,24,'#ff3b4c',.45);c.save();c.rotate(.3);star(c,20,11,6,INK);star(c,17,9,6,'#d3202f');c.restore();c.save();c.scale(1.05,1.05);c.rotate(.4);MORE_SHOTS.star(c,t);c.restore()},
  gas(c,t){for(const [x,y,r] of [[-12,8,11],[12,9,11],[0,13,12],[-9,-7,8],[11,-6,8]])glow(c,x,y,r*1.5,'#a43bff',.7);c.scale(1.35,1.35);MORE_SHOTS.gas(c,t)},
  whirl(c){for(const [col,l] of [[INK,9],['#43f5e0',5],['#e8fffc',1.8]]){c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.beginPath();c.arc(0,0,17,-2.6,1.7);c.stroke();c.beginPath();c.arc(0,0,9,.4,4.4);c.stroke()}poly(c,[-19,2,-8,-7,-9,4],'#43f5e0',1.8)},
  sharks(c,t){for(const [x,y] of [[7,-12],[-5,1],[9,12]]){c.save();c.translate(x,y);c.rotate(-.25);c.scale(.95,.95);MORE_SHOTS.shark(c,t);c.restore()}},
  slam(c){leap(c,'#ffc62f');for(let i=0;i<10;i++){const a=i*TAU/10;poly(c,[5+Math.cos(a-.2)*13,5+Math.sin(a-.2)*13,5+Math.cos(a)*18.5,5+Math.sin(a)*18.5,5+Math.cos(a+.2)*13,5+Math.sin(a+.2)*13],'#d8783a',1.3)}disc(c,5,5,13.5,shade(c,-9,19,'#77716a','#2b2a2c'),2.2);disc(c,5,5,5,'#5fe9ff',1.6)},
  arc(c){for(const [y,col] of [[-9,'#ff8a3a'],[0,'#ffd75e'],[9,'#ff8a3a']]){line(c,INK,8,-8,y,19,y);line(c,col,4.4,-8,y,19,y)}poly(c,[-21,-15,-10,-15,-5,-8,-5,8,-10,15,-21,15],shade(c,-15,15,'#efe8d6','#6d6656'),2.2);line(c,'#5fe9ff',3,-9,-8,-9,8)},
  roar(c){for(let i=0;i<10;i++){const a=i*TAU/10;poly(c,[Math.cos(a-.12)*15,Math.sin(a-.12)*15,Math.cos(a)*22,Math.sin(a)*22,Math.cos(a+.12)*15,Math.sin(a+.12)*15],'#ffe28a',1.3)}c.save();c.translate(-9,0);c.scale(1.05,1.05);MORE_SHOTS.lion(c,0);c.restore()},
  lion(c,t){c.rotate(-.7);c.scale(1.15,1.15);MORE_SHOTS.lion(c,t)},
  bats(c,t){glow(c,0,0,24,'#ff3b2c',.5);for(const [x,y,s] of [[-10,-9,1.5],[9,-5,1.7],[-4,8,1.9],[13,12,1.2]])bat(c,x,y,s,Math.sin(t*9+x))},
  escape(c){glow(c,0,0,23,'#8a5cff',.5);curve(c,[-19,-14,0,-17,16,-8,20,8,10,6,6,14,0,6,-6,12,-9,2],shade(c,-17,14,'#6a3b52','#1b1424'),2.2);line(c,'#ff4a38',2,-15,-12,8,-3,16,5);line(c,'#ff4a38',2,-12,-9,3,3);for(const [x,y] of [[-14,12],[12,-17]])bat(c,x,y,1.2,.6,'#8c1420')}
};

// ---- Demo's in de uitlegpopup ----
export function demoExtra({c,weapon,color,T,clock,me,them,S,floor,follow,dots,boom,mix,foe,foeColor}){
  const gun=[me.x+26,me.y-12],body=[them.x-14,them.y-6],U=clock;
  if(['stomp','whirl','slam','escape'].includes(weapon)){
    const near=weapon==='escape'?168:196,path=[[me.x,me.y,near,me.y,54,1]];dots(path);
    const p=U>0?follow(path,U):me,after=U-1,air=U>0&&after<0;
    if(weapon==='escape'){
      const rocketX=mix(them.x-24,me.x-60,Math.max(0,U-.2)/1.5);if(U>.2&&U<1.7)drawShot(c,'missile',rocketX,me.y-6,Math.PI,T,.75);
      if(U>0&&U<2.2)drawSwarm(c,p.x,p.y,T);return{meAt:U>0&&U<2.2?{x:-200,y:0}:{x:U>0?near:me.x,y:me.y},angle:-.1};
    }
    if(after>0){
      if(weapon==='stomp'){boom(near,floor-8,34,after);for(const i of [-2,-1,1,2])boom(near+i*24,floor-6,18,after-Math.abs(i)*.09)}
      else if(weapon==='slam')boom(near+16,floor-10,40,after);
      else{boom(them.x,them.y,26,after-.08);if(after<.6){c.save();c.globalAlpha=1-after/.6;c.strokeStyle='#43f5e0';c.lineWidth=5;c.beginPath();c.arc(near,me.y,26+after*40,after*9,after*9+4.6);c.stroke();c.restore()}}
    }
    if(weapon==='slam'&&air){glow(c,p.x,p.y,40,'#5fb8ff',.6)}
    const fly=Math.max(0,Math.min(1,after/.5));
    return{meAt:p,angle:0,hurt:after>0&&after<.9,foeAt:{x:them.x+fly*14,y:them.y-Math.sin(fly*Math.PI)*22}};
  }
  if(weapon==='tail'||weapon==='whip'||weapon==='roar'){
    const close={x:weapon==='tail'?116:134,y:them.y},hit=U>.35,fly=Math.max(0,Math.min(1,(U-.35)/.6));
    if(weapon==='roar'&&U>0&&U<.7)rings(c,me.x+14,me.y-6,70,U/.7);
    if(weapon==='tail'&&U>0&&U<.6)swipe(c,me.x+22,me.y-4,0,52,U/.6);
    if(weapon==='tail')boom(close.x-14,close.y-6,32,U-.35);
    if(weapon==='whip'&&U>0&&U<.9)lash(c,me.x+22,me.y-10,close.x,close.y,Math.min(1,U/.35));
    const push=weapon==='whip'?0:weapon==='roar'?100:46;
    return{meAt:me,angle:U>0?-.05:-.2,hurt:hit&&U<1.5,foeAt:{x:close.x+push*fly,y:close.y-Math.sin(fly*Math.PI)*(push*.4)}};
  }
  if(weapon==='bolt'||weapon==='arc'){
    box(c,150,30,13,102,2,'#3c7df0',0);
    if(U>.3&&U<.75)beam(c,gun[0]+12,gun[1]+4,-.01,320,(weapon==='arc'?9:5)*(1-(U-.3)/.6),weapon==='arc'?'#ff9a3a':'#5fe9ff',T);
    return{angle:0,hurt:U>.35&&U<1.2};
  }
  if(weapon==='blink'){
    const to={x:178,y:me.y};c.save();c.translate(to.x,to.y);c.scale(.8,.8);if(U<.2)MORE_ICONS.blink(c,T);c.restore();
    if(U>.2&&U<.7)boomSmoke(c,me.x,me.y,(U-.2)/.5);
    if(U>.35&&U<1.1)for(let i=0;i<8;i++){const a=-Math.PI*i/7,r=(U-.35)*170;if(i||r<56)drawShot(c,'star',to.x+Math.cos(a)*r,to.y-6+Math.sin(a)*r,a,T,.6)}
    return{meAt:U>.2?to:me,angle:0,hurt:U>.6&&U<1.3};
  }
  const fan={runes:[[150,30],[196,40],[244,44]],sharks:[[210,30],[226,34],[body[0],38]]}[weapon];
  if(fan){
    let hurt=false;
    fan.forEach(([x,h],i)=>{
      const path=[[...gun,x,weapon==='runes'?floor-7:mix(floor-8,body[1],i/2),h,.85]];dots(path);
      const p=follow(path,U-(weapon==='sharks'?i*.12:0)),started=U>(weapon==='sharks'?i*.12:0);
      if(!started)return;if(!p.done)return drawShot(c,weapon==='runes'?'rune':'shark',p.x,p.y,p.a,T,.75);
      if(weapon==='runes'){if(p.after<.35)drawShot(c,'rune',p.x,p.y,0,0,.75);else if(p.after<.8)bolt(c,x,-6,x,floor-4,i+Math.floor(T*20),3.4);boom(x,floor-7,16,p.after);if(i===2)hurt=p.after>.3&&p.after<1.1}
      else{boom(p.x,p.y,22,p.after);hurt||=p.after<.7}
    });
    return{angle:-.4,hurt};
  }
  if(weapon==='lion'){const path=[[...gun,...body,42,1.05]];dots(path);if(U>0){const p=follow(path,U);if(!p.done)drawShot(c,'lion',p.x,p.y,p.a,T,.8);else boom(p.x,p.y,54,p.after);return{angle:-.5,hurt:p.done&&p.after<1}}return{angle:-.5}}
  if(weapon==='gas'){
    const path=[[...gun,196,floor-7,42,.85],[196,floor-7,222,floor-7,8,.3]];dots(path);
    if(U>0){const p=follow(path,U);if(!p.done)drawShot(c,'gas',p.x,p.y,p.a,T,.75);else{cloud(c,222,floor-16,52,p.after/1.9,T);return{angle:-.5,hurt:p.after>.2&&p.after<1.9}}}return{angle:-.5};
  }
  if(weapon==='revolver'||weapon==='bats'){
    const bats=weapon==='bats',n=bats?6:5,time=bats?.9:.4;let hurt=false;
    for(let i=0;i<n;i++){const u=(U-i*.13)/time;if(u>0&&u<1)drawShot(c,bats?'bat':'bullet',mix(gun[0]+10,body[0],u),gun[1]+(bats?Math.sin(u*9+i)*7:2),0,T,.7);if(u>=1&&u<1.6)hurt=true;if(u>=1)boom(body[0],body[1],9,(u-1)*.5)}
    if(bats&&hurt){c.fillStyle='#8dff8a';c.font='900 13px system-ui,sans-serif';c.textAlign='center';c.fillText('+ HP',me.x,me.y-34-((U*22)%12))}
    return{angle:-.03,hurt};
  }
  return null;
}
function boomSmoke(c,x,y,u){for(let i=0;i<7;i++){const a=i*TAU/7;glow(c,x+Math.cos(a)*18*u,y+Math.sin(a)*16*u,14+14*u,'#e6e9f2',.6*(1-u))}}

// ---- Effecten, gedeeld door het slagveld en de demo's ----
export function beam(c,x,y,a,length,wide,color,t){
  if(wide<=0)return;c.save();c.translate(x,y);c.rotate(a);c.globalCompositeOperation='lighter';
  const g=c.createLinearGradient(0,-wide*3,0,wide*3);g.addColorStop(0,color+'00');g.addColorStop(.5,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,-wide*3,length,wide*6);
  c.fillStyle='#ffffff';c.fillRect(0,-wide*.45,length,wide*.9);const n=Math.ceil(length/220);for(let i=0;i<n;i++)bolt(c,i*220,0,Math.min(length,(i+1)*220),0,i+Math.floor(t*30),wide*.35,color);
  glow(c,0,0,wide*6,color,.9);c.restore();
}
export function rings(c,x,y,r,u){
  c.save();c.globalAlpha=(1-u)*.95;for(const k of [0,.18,.36]){const q=Math.max(0,u-k)/(1-k);if(!q)continue;c.strokeStyle=k?'#ffcf5a':'#fff3c4';c.lineWidth=(k?5:8)*(1-q)+1;c.beginPath();c.arc(x,y,r*(1-(1-q)**2),0,TAU);c.stroke()}
  c.globalAlpha=(1-u)*.35;glow(c,x,y,r*Math.min(1,u*2),'#ffcf5a',.9);c.restore();
}
export function swipe(c,x,y,a,r,u){
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=Math.min(1,(1-u)*2);const from=-1.9,to=from+Math.min(1,u*1.8)*2.5;
  for(const [col,l] of [['#7a3d18',18],['#c07a40',11],['#ffd9a0',3]]){c.strokeStyle=col;c.lineWidth=l;c.lineCap='round';c.beginPath();c.arc(0,0,r*.85,Math.max(from,to-1.1),to);c.stroke()}c.restore();
}
export function lash(c,x,y,tx,ty,u){
  const ex=x+(tx-x)*u,ey=y+(ty-y)*u,dx=ex-x,dy=ey-y;c.save();c.lineCap='round';
  for(const [col,l] of [[INK,8],['#d99a55',4.6]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+dx*.3+dy*.25,y+dy*.3-34*(1-u*.4),x+dx*.7,y+dy*.7+22*(1-u),ex,ey);if(u>=1)c.ellipse(tx,ty,30,11,0,Math.PI,Math.PI*3);c.stroke()}c.restore();
}
export function cloud(c,x,y,r,u,t){
  if(u>=1)return;const a=Math.min(1,u*8)*Math.min(1,(1-u)*4);
  for(let i=0;i<16;i++){const v=i*2.4,q=Math.sqrt((i+.5)/16)*r*.8*Math.min(1,.3+u*5);glow(c,x+Math.cos(v+t*.35)*q,y+Math.sin(v+t*.35)*q*.75,r*(.42+.1*Math.sin(t*2+i)),i%3?'#9a35ff':'#d06bff',.42*a)}
}
