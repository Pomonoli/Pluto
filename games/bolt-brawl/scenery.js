// Decor van Bolt Brawl: achtergrond, platformen, vloeistof en sfeerdeeltjes.
import {INK,glow,shade,box} from './art.js?v=2';

const TAU=Math.PI*2;
export const LIQUID={jungle:['#4fe0cf','#07465c'],ice:['#63b8f2','#0a2558'],lava:['#ffc23d','#b01c04'],neon:['#d45cff','#2c0a66']};
function randomizer(seed){return()=>((seed=Math.imul(seed^seed>>>15,seed|1)+0x6d2b79f5|0)>>>0)/4294967296}
function path(c,pts){c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[0],pts[1]);c.closePath()}
// Nevelband: geeft diepte tussen de lagen.
function haze(c,x0,w,y0,y1,color,alpha){
  const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,color+'00');g.addColorStop(1,color);
  c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x0,y0,w,y1-y0);c.fillRect(x0,y1-1,w,900);c.restore();
}

// ---- Achtergronden ----
function leaves(c,r,x,y,size,color,n){
  c.fillStyle=color;
  for(let i=0;i<n;i++){const a=r()*TAU,d=Math.sqrt(r())*size;c.beginPath();c.ellipse(x+Math.cos(a)*d*1.5,y+Math.sin(a)*d*.62,size*(.16+r()*.12),size*(.07+r()*.05),r()*TAU,0,TAU);c.fill()}
}
function jungle(c,r,x0,y0,x1,w){
  glow(c,820,150,760,'#fbffd2',.85);
  const layer=(n,dark,light,wide,canopy)=>{
    for(let i=0;i<n;i++){
      const x=x0+(i+.15+r()*.7)*w/n,t=wide*(.6+r()*.7),lean=(r()-.5)*60;
      const g=c.createLinearGradient(x-t,0,x+t,0);g.addColorStop(0,dark);g.addColorStop(.72,light);g.addColorStop(1,dark);c.fillStyle=g;
      c.beginPath();c.moveTo(x-t*1.7,760);c.quadraticCurveTo(x-t*.7,560,x-t*.6+lean,y0);c.lineTo(x+t*.6+lean,y0);c.quadraticCurveTo(x+t*.7,560,x+t*1.7,760);c.fill();
      leaves(c,r,x+lean*.6,canopy-r()*70,120+wide*2,dark,46);
      leaves(c,r,x+lean*.6+30,canopy-34-r()*70,100+wide,light,22);
    }
  };
  layer(16,'#6cc7ae','#8edcbd',13,70);haze(c,x0,w,200,640,'#a8eccb',.6);
  // Verre waterval tussen de bomen.
  const fall=c.createLinearGradient(0,150,0,620);fall.addColorStop(0,'#eafff600');fall.addColorStop(.15,'#eafff6d0');fall.addColorStop(1,'#eafff670');
  c.fillStyle=fall;path(c,[372,150,436,150,456,640,350,640]);c.fill();c.strokeStyle='#ffffff90';c.lineWidth=2;for(let i=0;i<9;i++){const x=378+i*6.5;c.beginPath();c.moveTo(x,170+r()*50);c.lineTo(x+(x-404)*.4,600-r()*160);c.stroke()}
  glow(c,404,630,130,'#f2fff8',.75);
  layer(11,'#33907f','#4fb497',19,40);haze(c,x0,w,260,690,'#6fd0ae',.55);
  layer(7,'#17605c','#26857a',27,0);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<9;i++){const x=420+i*95+r()*50,b=26+r()*56,k=(y0+80)/760,g=c.createLinearGradient(0,-260,0,640);g.addColorStop(0,'#f6ffc000');g.addColorStop(.45,'#f6ffc026');g.addColorStop(1,'#f6ffc000');c.fillStyle=g;path(c,[x-330*k,y0,x+b-330*k+b*k,y0,x+b*2-330,680,x-330-b,680]);c.fill()}
  c.restore();
  for(const [dark,light,base,size] of [['#1f7463','#319a78',650,60],['#10504c','#1d6e5d',705,70]])for(let x=x0;x<x1;x+=size*.75){
    leaves(c,r,x,base+r()*26,size*1.15,dark,30);leaves(c,r,x+8,base-12+r()*20,size*.8,light,10);
  }
  c.fillStyle='#0d4644';c.fillRect(x0,728,w,300);
  // Varens en lianen vooraan.
  for(let i=0;i<20;i++){
    const x=x0+r()*w,h=60+r()*60;c.strokeStyle='#0d4644';c.fillStyle='#0d4644';c.lineWidth=3;
    for(const d of [-1,-.45,.45,1]){c.beginPath();c.moveTo(x,745);c.quadraticCurveTo(x+d*h*.4,745-h*1.2,x+d*h,745-h*.55);c.stroke();for(let k=2;k<9;k++){const u=k/9,px=x+2*u*(1-u)*d*h*.4+u*u*d*h,py=745-2*u*(1-u)*h*1.2-u*u*h*.55;c.beginPath();c.ellipse(px,py+5,3,10*(1.1-u*.6),d*.5,0,TAU);c.fill()}}
  }
  for(let i=0;i<13;i++){
    const x=x0+r()*w,l=50+r()*150,s=30*(r()-.5);c.strokeStyle='#0f4a45';c.lineWidth=4;c.beginPath();c.moveTo(x,y0);c.lineTo(x,-40);c.quadraticCurveTo(x+s,l*.4,x+s*1.4,l);c.stroke();
    c.fillStyle='#15605a';for(let k=0;k<7;k++){c.beginPath();c.ellipse(x+s*k/6+(k%2?7:-7),l*k/7,8,4,k%2?.6:-.6,0,TAU);c.fill()}
  }
}
function mountain(c,r,x,base,h,wide,dark,light,snowDark,snowLight){
  const top=base-h,l=x-wide*(.85+r()*.3),R=x+wide*(.85+r()*.3);
  c.save();path(c,[l,base,x-wide*.42,base-h*.52,x-wide*.2,base-h*.72,x,top,x+wide*.17,base-h*.78,x+wide*.45,base-h*.45,R,base]);c.clip();
  c.fillStyle=shade(c,top,base,dark,light);c.fillRect(l,top,R-l,h);
  // Zonzijde, sneeuwkap en ribbels volgen dezelfde graat.
  const ridge=[x,top];for(let i=1;i<=6;i++)ridge.push(x+(i%2?1:-1)*wide*(.03+r()*.07)+wide*.04*i,top+h*i/6);
  c.fillStyle=light;path(c,[...ridge,l,base,l,top]);c.fill();
  const line=[];for(let i=0;i<=12;i++)line.push(l+(R-l)*i/12,top+h*(i%2?.46:.27)+r()*h*.07);
  c.save();path(c,[l,top-9,...line,R,top-9]);c.clip();c.fillStyle=snowDark;c.fillRect(l,top,R-l,h);c.fillStyle=snowLight;path(c,[...ridge,l,base,l,top]);c.fill();c.restore();
  c.restore();
}
function ice(c,r,x0,y0,x1,w){
  for(let i=0;i<260;i++){c.fillStyle=r()>.8?'#bfe2ff':'#fff';c.globalAlpha=.2+r()*.8;c.beginPath();c.arc(x0+r()*w,y0+r()*(430-y0),.6+r()*1.5,0,TAU);c.fill()}c.globalAlpha=1;
  c.save();c.globalCompositeOperation='lighter';
  for(const [col,y,h,f] of [['#2dffb0',150,210,150],['#2bc3ff',70,240,210],['#8d6bff',10,230,260]])for(let x=x0;x<x1;x+=5){
    const b=y+Math.sin(x/f)*44+Math.sin(x/61+y)*13,a=.1+.13*(.5+.5*Math.sin(x/37+Math.sin(x/90)*2))*(.5+.5*Math.sin(x/f*.7+y));
    const g=c.createLinearGradient(0,b-h,0,b+26);g.addColorStop(0,col+'00');g.addColorStop(.8,col);g.addColorStop(1,col+'00');c.globalAlpha=a;c.fillStyle=g;c.fillRect(x,b-h,5,h+26);
  }
  c.restore();
  glow(c,250,90,200,'#e9f6ff',.45);c.fillStyle='#f3faff';c.beginPath();c.arc(250,90,34,0,TAU);c.fill();c.fillStyle='#d3e6f5';for(const [a,b,q] of [[-10,-8,7],[9,5,9],[-6,14,4]]){c.beginPath();c.arc(250+a,90+b,q,0,TAU);c.fill()}
  for(let x=x0;x<x1+200;x+=210)mountain(c,r,x+r()*70,660,250+r()*150,190,'#4d7fb8','#7fb0dc','#a9cdea','#e2f3ff');
  haze(c,x0,w,360,650,'#a9d6f2',.75);
  for(let x=x0;x<x1+200;x+=250)mountain(c,r,x+r()*90,720,190+r()*130,200,'#234f8c','#3f78b8','#8bb9e2','#f6fcff');
  haze(c,x0,w,520,720,'#7db7e4',.6);
  for(const [col,snow,base,size,step] of [['#1d4a7c','#b9dcf4',712,64,34],['#0f2f5a','#e6f5ff',762,96,58]])for(let x=x0;x<x1;x+=step*(.6+r()*.9)){
    const h=size*(.7+r()*.6);
    for(let k=0;k<4;k++){const y=base-h*(k*.24),q=h*(.3-k*.055);c.fillStyle=col;path(c,[x-q,y,x,y-h*.42,x+q,y]);c.fill();c.fillStyle=snow;c.globalAlpha=.8;path(c,[x-q*.55,y-h*.19,x,y-h*.42,x+q*.3,y-h*.29,x,y-h*.25,x-q*.2,y-h*.2]);c.fill();c.globalAlpha=1}
  }
  c.fillStyle='#0f2f5a';c.fillRect(x0,756,w,300);
}
function lava(c,r,x0,y0,x1,w){
  // Rookwolken, van onderaf verlicht door de krater.
  for(let i=0;i<70;i++){const x=x0+r()*w,y=-120+r()*260,q=50+r()*110;glow(c,x,y,q,'#1a0709',.55);const near=Math.max(0,1-Math.abs(x-640)/620);glow(c,x,y+q*.35,q*.75,'#ff6a26',.05+.24*near)}
  for(let i=0;i<34;i++){const u=i/34,q=34+u*95;glow(c,640+Math.sin(i*1.7)*26*u+u*u*210,170-u*330,q,i%3?'#3a1518':'#7a2a1c',.75-.5*u)}
  glow(c,640,200,420,'#ff8a2b',.7);
  const cone=[60,760,300,560,420,410,530,220,556,196,600,206,640,199,684,207,722,194,750,222,862,420,990,570,1220,760];
  c.save();path(c,cone);c.clip();c.fillStyle=shade(c,190,740,'#6b2a26','#3b161b','#1f0c13');c.fillRect(0,150,1280,640);
  for(let i=0;i<60;i++){const s=r()<.5?-1:1,u=r(),x=640+s*(90+u*500),y=230+u*470+(r()-.5)*70;c.fillStyle=s<0?'#ff9a5a12':'#00000030';path(c,[x,y,x+s*(20+r()*50),y+50+r()*70,x-s*(10+r()*26),y+60+r()*60]);c.fill()}
  c.lineCap=c.lineJoin='round';
  for(const flow of [[600,202,588,280,604,350,566,440,590,560,540,760],[680,203,694,300,676,380,722,470,706,590,770,760],[640,198,645,260,636,330,650,390]])for(const [col,l,a] of [['#ff4a12',26,.25],['#ff6a1c',13,.8],['#ffd15a',5,1]]){
    c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(flow[0],flow[1]);for(let i=2;i<flow.length;i+=2){const px=flow[i-2],py=flow[i-1];c.quadraticCurveTo(px+(i%4?14:-14),(py+flow[i+1])/2,flow[i],flow[i+1])}c.stroke();
  }
  c.globalAlpha=1;c.restore();
  c.fillStyle='#ffd76a';c.beginPath();c.ellipse(640,203,84,9,0,0,TAU);c.fill();glow(c,640,196,190,'#ffc25a',.9);
  haze(c,x0,w,380,730,'#c43c14',.5);
  for(const [dark,edge,base,step,tall] of [['#3a1319','#ff7a35',690,120,190],['#1a090f','#ff5a1e',745,92,130]])for(let x=x0;x<x1;x+=step*(.7+r()*.6)){
    const h=tall*(.35+r()*.75),q=step*(.5+r()*.3),lean=(r()-.5)*30,a=[x-q,base+40,x-q*.55,base-h*.5,x-q*.2+lean,base-h,x+q*.12+lean,base-h*.93,x+q*.35,base-h*.45,x+q,base+40];
    path(c,a);c.fillStyle=shade(c,base-h,base+20,dark,dark,'#5e1c12');c.fill();
    const s=x<640?1:-1;c.strokeStyle=edge;c.globalAlpha=.5;c.lineWidth=2.5;c.beginPath();if(s>0){c.moveTo(a[6],a[7]);c.lineTo(a[8],a[9]);c.lineTo(a[10],a[11])}else{c.moveTo(a[4],a[5]);c.lineTo(a[2],a[3]);c.lineTo(a[0],a[1])}c.stroke();c.globalAlpha=1;
  }
  c.fillStyle='#1a090f';c.fillRect(x0,760,w,300);
}
function neon(c,r,x0,y0,x1,w){
  for(let i=0;i<220;i++){c.fillStyle=r()>.7?'#ffc9f2':'#fff';c.globalAlpha=.15+r()*.7;c.beginPath();c.arc(x0+r()*w,y0+r()*(420-y0),.6+r()*1.4,0,TAU);c.fill()}c.globalAlpha=1;
  glow(c,640,600,820,'#ff3fa4',.5);glow(c,930,120,330,'#ff8fe0',.6);
  c.save();c.beginPath();c.arc(930,120,92,0,TAU);c.clip();c.fillStyle=shade(c,28,212,'#fff0fb','#ffb4e6','#ff6fc4');c.fillRect(830,20,200,200);
  for(const [a,b,q] of [[-38,-30,20],[24,-46,13],[36,16,24],[-20,34,15],[-56,14,10],[4,-6,8]]){c.fillStyle='#d774be50';c.beginPath();c.arc(930+a,120+b,q,0,TAU);c.fill();c.fillStyle='#ffe6f840';c.beginPath();c.arc(932+a,122+b,q*.8,0,TAU);c.fill()}c.restore();
  const layer=(top,low,lit,base,min,span,wide,density,haze2)=>{
    for(let x=x0;x<x1;){
      const bw=wide*(.7+r()*.8),h=min+r()*span,y=base-h,signs=density>.3;
      c.fillStyle=shade(c,y,base+40,top,low);c.fillRect(x,y,bw,h+220);
      if(r()>.45)c.fillRect(x+bw*.2,y-16-r()*22,bw*.45,40);
      c.fillStyle='#ffffff12';c.fillRect(x,y,3,h+200);c.fillStyle='#00000038';c.fillRect(x+bw*.72,y,bw*.28,h+200);
      if(r()>.6){const ax=x+bw*(.3+r()*.4),ah=36+r()*50;c.fillStyle=top;c.fillRect(ax-1.5,y-ah,3,ah);glow(c,ax,y-ah,14,'#ff3b5c',.9)}
      const cols=Math.max(2,Math.floor((bw-14)/13)),gap=(bw-14)/cols,strip=r()>.75;
      for(let wy=y+14;wy<base+10;wy+=17)for(let i=0;i<cols;i++){
        const v=r();if(strip?i%2:v>density)continue;
        c.fillStyle=v<density*.18?'#5ff2ff':v<density*.3?'#ff7bd5':lit;c.globalAlpha=strip?.3:.35+r()*.55;c.fillRect(x+9+i*gap,wy,gap*.52,8);
      }
      c.globalAlpha=1;
      if(signs&&r()>.62){
        const col=['#38f3ff','#ff4fc0','#ffd34d','#8a6bff'][Math.floor(r()*4)],sh=70+r()*70,sx=x+bw*.5-9,sy=y+30;glow(c,sx+9,sy+sh/2,sh*.9,col,.45);
        c.fillStyle='#120a2c';c.fillRect(sx,sy,18,sh);c.strokeStyle=col;c.lineWidth=2.5;c.strokeRect(sx,sy,18,sh);c.fillStyle=col;for(let k=sy+8;k<sy+sh-9;k+=14)c.fillRect(sx+5,k,8,r()>.5?8:4);
      }
      x+=bw+3+r()*14;
    }
    if(haze2)haze(c,x0,w,base-300,base+20,...haze2);
  };
  layer('#4a2f8e','#a1479f','#ffc7ef',700,210,230,70,.28,['#e04fae',.45]);
  layer('#26185e','#54287c','#ffcf7a',730,130,210,96,.34,['#9a2f9a',.38]);
  layer('#0f0a2e','#241148','#ffd98a',775,70,150,128,.2);
}
const SKIES={jungle:['#12645f','#4db99c','#d6f7c4'],ice:['#050d2e','#17407f','#8cc7ee'],lava:['#0d0307','#4a1015','#e2601d'],neon:['#050413','#1c0f4c','#a8338f']};

// Tekent in wereldcoördinaten, ruim buiten het veld zodat elk schermformaat gevuld is.
export function drawBackdrop(c,theme,x0,y0,x1,y1){
  const r=randomizer(theme.length*977+13),g=c.createLinearGradient(0,-260,0,700);
  SKIES[theme].forEach((s,i)=>g.addColorStop(i/2,s));c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);
  c.save();({jungle,ice,lava,neon})[theme](c,r,x0,y0,x1,x1-x0);c.restore();
}

// ---- Platformen ----
function ground(c,theme,x,y,w,h){
  const r=randomizer(x*7+y*3+w),deep=Math.min(h,150);
  if(theme==='jungle'){
    c.fillStyle=shade(c,y,y+deep,'#9c6b3f','#6b4229','#3f2519');c.fillRect(x,y,w,h);
    for(let i=0;i<w*h/950;i++){
      const px=x+r()*w,py=y+22+r()*Math.max(4,h-24),q=5+r()*11;c.fillStyle='#2b181055';c.beginPath();c.ellipse(px+1.5,py+2.5,q,q*.62,0,0,TAU);c.fill();
      c.fillStyle=r()>.5?'#a87c55':'#7f5639';c.globalAlpha=.75;c.beginPath();c.ellipse(px,py,q,q*.6,0,0,TAU);c.fill();c.fillStyle='#ffffff2e';c.beginPath();c.ellipse(px-q*.25,py-q*.22,q*.45,q*.17,0,0,TAU);c.fill();c.globalAlpha=1;
    }
  }else if(theme==='ice'){
    c.fillStyle=shade(c,y,y+h,'#d6f3ff','#7cc3ee','#2f74bb');c.fillRect(x,y,w,h);
    for(let px=x-20;px<x+w;px+=22+r()*26){const q=14+r()*26;c.fillStyle=r()>.5?'#ffffff3d':'#1c62a834';path(c,[px,y+h,px+q*.6,y+8,px+q*1.5,y+h*.5,px+q,y+h]);c.fill()}
    c.strokeStyle='#ffffffa0';c.lineWidth=1.6;for(let px=x+16;px<x+w-14;px+=48+r()*30){c.beginPath();c.moveTo(px,y+h-6);c.lineTo(px+7,y+h*.55);c.lineTo(px+20,y+12);c.stroke()}
  }else if(theme==='lava'){
    c.fillStyle=shade(c,y,y+deep,'#6d5860','#3c2c35','#1c1218');c.fillRect(x,y,w,h);
    for(let py=y+10;py<y+h;py+=26)for(let px=x-14+(Math.round((py-y)/26)%2)*22;px<x+w;px+=44){c.fillStyle=r()>.5?'#ffffff0f':'#0000002c';path(c,[px+2,py+13,px+12,py+1,px+32,py+1,px+42,py+13,px+32,py+25,px+12,py+25]);c.fill()}
    c.lineCap=c.lineJoin='round';
    for(let px=x+18+r()*20;px<x+w;px+=52+r()*36){
      const p=[px,y+10];while(p.at(-1)<y+Math.min(h,170)&&p.length<14)p.push(p.at(-2)+(r()-.5)*36,p.at(-1)+9+r()*16);
      for(const [col,l] of [['#ff4a1040',11],['#ff6a1c',4],['#ffd46a',1.5]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
    }
  }else{
    c.fillStyle=shade(c,y,y+deep,'#5a5f9a','#2f3165','#15163a');c.fillRect(x,y,w,h);
    for(let px=x,i=0;px<x+w;px+=46,i++){
      if(i%2){c.fillStyle='#ffffff0b';c.fillRect(px,y,46,h)}
      c.fillStyle='#090a20';c.fillRect(px-1,y+8,2,h);c.fillStyle='#ffffff24';c.fillRect(px+1,y+8,1.2,h);
      for(const py of [y+15,y+h-8])if(h>36||py<y+16){c.fillStyle='#b9bff0';c.beginPath();c.arc(px+8,py,1.8,0,TAU);c.fill()}
      if(h>90)for(let k=0;k<3;k++){c.fillStyle='#0a0b22';c.fillRect(px+12,y+36+k*8,22,3.4)}
    }
    if(h>90){c.fillStyle='#ff4fc0';c.globalAlpha=.85;c.fillRect(x+6,y+72,w-12,2.5);c.globalAlpha=1}
  }
}
function drawPlatform(c,theme,[x,y,w,h]){
  const thin=h<60,r=randomizer(x+y*5+w),pillar=h>w*1.2;
  if(thin){
    if(theme==='neon')glow(c,x+w/2,y+h+6,w*.5,'#26d8ff',.2);
    // Onderkant met wortels, ijspegels, rotspunten of stuwers.
    if(theme==='jungle'){c.lineCap='round';for(let px=x+10;px<x+w-8;px+=13+r()*12){const l=8+r()*24;c.strokeStyle=r()>.4?'#5d3b25':'#3f8a3a';c.lineWidth=2+r()*2;c.beginPath();c.moveTo(px,y+h-3);c.quadraticCurveTo(px+(r()-.5)*14,y+h+l*.5,px+(r()-.5)*12,y+h+l);c.stroke()}}
    else if(theme==='ice')for(let px=x+10;px<x+w-8;px+=11+r()*10){const l=9+r()*24,q=4+r()*3;c.fillStyle=shade(c,y+h,y+h+l,'#8fd0f5','#eefaff');path(c,[px-q,y+h-3,px+q,y+h-3,px,y+h+l]);c.fill();c.strokeStyle='#2c6aa680';c.lineWidth=1.2;c.stroke()}
    else if(theme==='lava')for(let px=x+12;px<x+w-14;px+=20+r()*12){const l=8+r()*16;c.fillStyle='#241820';path(c,[px-12,y+h-3,px+13,y+h-3,px+(r()-.5)*8,y+h+l]);c.fill();c.strokeStyle='#ff6a2480';c.lineWidth=1.4;c.stroke()}
    else for(const px of [x+w*.22,x+w*.78]){box(c,px-14,y+h-3,28,8,2,'#23254e',1.6);const g=c.createLinearGradient(0,y+h+4,0,y+h+34);g.addColorStop(0,'#5ff6ffcc');g.addColorStop(1,'#5ff6ff00');c.fillStyle=g;path(c,[px-9,y+h+5,px+9,y+h+5,px+3,y+h+34,px-3,y+h+34]);c.fill()}
  }
  const round=theme==='neon'?4:8;
  c.save();c.beginPath();c.roundRect(x,y,w,h,round);c.clip();ground(c,theme,x,y,w,h);
  // Lichtval: helder langs de linkerrand, donker rechts en onderaan.
  let g=c.createLinearGradient(x,0,x+Math.min(26,w*.3),0);g.addColorStop(0,'#ffffff38');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x,y,w,h);
  g=c.createLinearGradient(x+w,0,x+w-Math.min(40,w*.35),0);g.addColorStop(0,'#05061570');g.addColorStop(1,'#05061500');c.fillStyle=g;c.fillRect(x,y,w,h);
  g=c.createLinearGradient(0,y+h-Math.min(h*.5,70),0,y+h);g.addColorStop(0,'#05061500');g.addColorStop(1,'#05061580');c.fillStyle=g;c.fillRect(x,y,w,h);
  g=c.createLinearGradient(0,y+8,0,y+26);g.addColorStop(0,'#05061566');g.addColorStop(1,'#05061500');c.fillStyle=g;c.fillRect(x,y,w,30);
  c.restore();
  c.beginPath();c.roundRect(x,y,w,h,round);c.strokeStyle=INK;c.lineWidth=2.5;c.stroke();
  if(theme==='jungle'&&!pillar){
    c.beginPath();c.moveTo(x-4,y+6);for(let px=x-4;px<x+w+4;px+=13)c.quadraticCurveTo(px+6.5,y+13+r()*13,Math.min(x+w+4,px+13),y+8);
    c.lineTo(x+w+4,y+1);c.quadraticCurveTo(x+w+3,y-3,x+w-3,y-3);c.lineTo(x+3,y-3);c.quadraticCurveTo(x-4,y-3,x-4,y+3);c.closePath();
    c.fillStyle=shade(c,y-3,y+22,'#c6f25c','#62bd3f','#2b7f36');c.fill();c.strokeStyle='#1c5230';c.lineWidth=2;c.stroke();
    c.lineCap='round';for(let px=x+4;px<x+w-3;px+=5){c.strokeStyle=['#8ad63f','#c6f25c','#4da637'][Math.floor(r()*3)];c.lineWidth=2;c.beginPath();c.moveTo(px,y);c.quadraticCurveTo(px+(r()-.5)*4,y-4,px+(r()-.5)*9,y-5-r()*7);c.stroke()}
    for(let px=x+20+r()*40;px<x+w-16;px+=54+r()*80){const col=['#ff7fae','#ffe45c','#ffffff'][Math.floor(r()*3)];c.strokeStyle='#3c8f33';c.lineWidth=2;c.beginPath();c.moveTo(px,y);c.lineTo(px,y-10);c.stroke();c.fillStyle=col;for(let k=0;k<5;k++){c.beginPath();c.arc(px+Math.cos(k*TAU/5)*3,y-12+Math.sin(k*TAU/5)*3,2.3,0,TAU);c.fill()}c.fillStyle='#ffb02e';c.beginPath();c.arc(px,y-12,1.7,0,TAU);c.fill()}
  }else if(theme==='ice'){
    c.beginPath();c.moveTo(x-5,y+5);for(let px=x-5;px<x+w+5;px+=17)c.quadraticCurveTo(px+8.5,y+9+r()*11,Math.min(x+w+5,px+17),y+7);
    c.lineTo(x+w+5,y+1);c.quadraticCurveTo(x+w+3,y-4,x+w-5,y-4);c.lineTo(x+5,y-4);c.quadraticCurveTo(x-5,y-4,x-5,y+3);c.closePath();
    c.fillStyle=shade(c,y-4,y+18,'#ffffff','#f3fbff','#a8d4f0');c.fill();c.strokeStyle='#1d3f6e';c.lineWidth=2;c.stroke();
    c.fillStyle='#fff';for(let px=x+10;px<x+w-10;px+=19+r()*28){c.beginPath();c.arc(px,y+2+r()*3,1.3,0,TAU);c.fill()}
  }else if(theme==='lava'){
    box(c,x-3,y-3,w+6,10,4,shade(c,y-3,y+7,'#c0a7a6','#7b636b'),2);c.fillStyle='#ffffff50';c.fillRect(x+3,y-1.5,w-6,1.8);
    for(let px=x+14;px<x+w-12;px+=26+r()*40){c.fillStyle='#4c3a42';path(c,[px,y-2,px+4,y-7-r()*3,px+10,y-6,px+13,y-2]);c.fill()}
  }else if(theme==='neon'){
    glow(c,x+w/2,y,Math.min(w*.6,150),'#35f0ff',.22);c.save();c.shadowColor='#35f0ff';c.shadowBlur=16;c.fillStyle='#4beeff';c.fillRect(x+3,y,w-6,5);c.restore();c.fillStyle='#e8feff';c.fillRect(x+6,y+1.2,w-12,1.8);
  }
}
export function drawArena(c,map){for(const p of map.platforms)drawPlatform(c,map.theme,p)}

export function drawTeleporters(c,water,t){
  for(const x of [0,1280]){
    const g=c.createLinearGradient(x-46,0,x+46,0);g.addColorStop(0,'#3dff9a00');g.addColorStop(.42,'#3dff9a90');g.addColorStop(.5,'#eafff4');g.addColorStop(.58,'#3dff9a90');g.addColorStop(1,'#3dff9a00');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.55+.15*Math.sin(t*3);c.fillStyle=g;c.fillRect(x-46,-900,92,water+900);
    c.fillStyle='#b9ffdc';for(let i=0;i<22;i++){const u=(i*.618+t*(.1+i%5*.03))%1;c.globalAlpha=.7*Math.sin(u*Math.PI);c.beginPath();c.arc(x+Math.sin(i*4+t*2)*20,water-u*(water+60),1.6+i%3,0,TAU);c.fill()}
    c.restore();
  }
}

// ---- Vloeistof ----
export function drawLiquid(c,theme,level,x0,x1,bottom,t){
  const [top,deep]=LIQUID[theme],hot=theme==='lava',bright=hot||theme==='neon';
  const wave=(x,k)=>Math.sin(x/58+t*1.5+k)*3.4+Math.sin(x/23-t*2.1+k*2)*1.5;
  const surface=(shift,k)=>{for(let x=x0;x<=x1+12;x+=12)c.lineTo(x,level+shift+wave(x,k))};
  c.save();
  if(bright){const g=c.createLinearGradient(0,level-150,0,level);g.addColorStop(0,top+'00');g.addColorStop(1,top+'70');c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(x0,level-150,x1-x0,150);c.globalCompositeOperation='source-over'}
  c.beginPath();c.moveTo(x0,bottom);surface(-8,2);c.lineTo(x1+12,bottom);c.closePath();c.globalAlpha=.5;c.fillStyle=top;c.fill();
  c.globalAlpha=hot?.97:.86;c.beginPath();c.moveTo(x0,bottom);surface(0,0);c.lineTo(x1+12,bottom);c.closePath();c.fillStyle=shade(c,level-6,level+70,top,deep);c.fill();
  c.clip();
  for(let i=0;i<46;i++){
    // Lichtstrepen of stollende korst die langzaam meedrijven.
    const span=x1-x0+160,x=x0-80+((i*.6180339*span+t*(9+i%5*4)*(i%2?1:-1))%span+span)%span,y=level+9+(i*37%62),l=16+i*13%46;
    c.globalAlpha=hot?.5:.32*(1-(y-level)/84)+.06;c.fillStyle=hot?(i%3?'#7a1604':'#ffe27a'):'#ffffff';c.beginPath();c.ellipse(x,y,l*(.8+.2*Math.sin(t+i)),hot?3.4:1.5,0,0,TAU);c.fill();
  }
  c.restore();
  c.save();c.lineJoin='round';c.beginPath();surface(0,0);c.strokeStyle=hot?'#fff0a0':'#ffffffd0';c.lineWidth=3;c.stroke();c.beginPath();surface(7,.4);c.strokeStyle='#ffffff40';c.lineWidth=2;c.stroke();
  if(hot)for(let i=0;i<9;i++){const u=(t*.45+i*.37)%1,x=x0+((i*.7548+Math.floor(t*.45+i*.37)*.31)%1)*(x1-x0);c.globalAlpha=1-u;c.fillStyle='#ffdc6a';c.beginPath();c.arc(x,level+2,3+u*8,Math.PI,TAU);c.fill()}
  c.restore();
}

// ---- Sfeerdeeltjes: vuurvliegjes, sneeuw, vonken en stof ----
const AIR={jungle:[34,'#f4ffa0',-9,14],ice:[90,'#ffffff',52,-26],lava:[60,'#ffa23d',-62,18],neon:[34,'#ff9be6',-13,10]};
export function drawAir(c,theme,x0,y0,x1,y1,t){
  const [n,color,fall,drift]=AIR[theme],w=x1-x0,h=y1-y0,wrap=(v,m)=>((v%m)+m)%m;
  c.save();c.fillStyle=color;
  for(let i=0;i<n;i++){
    const k=.5+(i*.377)%1,x=x0+wrap(i*.6180339*w+t*drift*k+Math.sin(t*.8+i)*22,w),y=y0+wrap(i*.7548776*h+t*fall*k,h),q=1+k*1.5;
    c.globalAlpha=theme==='ice'?.35+.4*(k-.5):.25+.6*Math.max(0,Math.sin(t*(1+k)+i*2));
    c.beginPath();c.arc(x,y,q,0,TAU);c.fill();
    if(theme!=='ice'){c.globalAlpha*=.22;c.beginPath();c.arc(x,y,q*3.6,0,TAU);c.fill()}
  }
  c.restore();
}
