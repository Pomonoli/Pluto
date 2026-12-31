// Eigen vectorillustraties. Isometrische hulp: (x, y) op de grond, z omhoog.
const iso=(x,y,z)=>[(200+(x-y)*.866).toFixed(1),(262+(x+y)*.5-z).toFixed(1)].join();
const poly=(fill,...pts)=>`<polygon fill="${fill}" points="${pts.map(p=>iso(...p)).join(' ')}"/>`;
const box=(x,y,w,d,z,h,[top,left,right])=>
  poly(left,[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h])+
  poly(right,[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h])+
  poly(top,[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]);

const STONE=['#f7f3e8','#e9e1cc','#cdbf9d'],EDGE=['#fffdf5','#ddd3ba','#b9aa86'];

function windows(){
  let out='';
  for(const z of [22,64]) for(const u of [-54,42]){
    out+=poly('#0d7f78',[u,70,z],[u+13,70,z],[u+13,70,z+24],[u,70,z+24])+poly('#35b7a5',[u+3,70,z+3],[u+9,70,z+3],[u+9,70,z+20],[u+3,70,z+20]);
    out+=poly('#086a66',[70,u,z],[70,u+13,z],[70,u+13,z+24],[70,u,z+24])+poly('#23988d',[70,u+3,z+3],[70,u+9,z+3],[70,u+9,z+20],[70,u+3,z+20]);
  }
  return out;
}
// Zuilengang aan de voorzijden; "swap" spiegelt van links naar rechts.
function portico(swap){
  const p=(a,b,z)=>swap?[b,a,z]:[a,b,z];
  const b=(a,c,w,d,z,h,colors)=>swap?box(c,a,d,w,z,h,colors):box(a,c,w,d,z,h,colors);
  let out=b(-38,70,76,34,0,5,EDGE)+b(-34,70,68,28,5,5,EDGE);
  for(const a of [-29,-10,9,27]) out+=b(a-3,88,7,7,10,44,['#fff','#fffdf6','#d3c7a8']);
  out+=b(-36,70,72,30,54,8,STONE);
  out+=poly(swap?'#fffdf5':'#efe8d6',p(-38,102,62),p(0,102,88),p(0,66,88),p(-38,66,62));
  out+=poly(swap?'#d8ccb0':'#fffdf5',p(38,102,62),p(0,102,88),p(0,66,88),p(38,66,62));
  out+=poly(swap?'#a99873':'#cbbd9b',p(-38,102,62),p(38,102,62),p(0,102,88));
  out+=poly(swap?'#5d5148':'#6d6055',p(-27,102.5,65),p(27,102.5,65),p(0,102.5,83));
  return out;
}
function tree(x,y){
  const [cx,cy]=iso(x,y,0).split(',').map(Number);
  return `<ellipse cx="${cx}" cy="${cy}" rx="13" ry="6" fill="#0003"/><path d="M${cx-2} ${cy}v-12h4v12z" fill="#7b5133"/><circle cx="${cx}" cy="${cy-20}" r="13" fill="#5f9f32"/><circle cx="${cx-3}" cy="${cy-24}" r="8" fill="#86c440"/>`;
}
const [dx,dy]=iso(0,0,112).split(',').map(Number);
export const BANK=`<svg viewBox="20 40 360 345" aria-hidden="true">`+
  box(-118,-118,236,236,-14,14,['#6c6572','#58515e','#454049'])+
  poly('#7d7683',[-104,-104,0],[104,-104,0],[104,104,0],[-104,104,0])+
  tree(-92,40)+tree(40,-92)+
  box(-70,-70,140,140,0,98,STONE)+windows()+box(-76,-76,152,152,98,9,EDGE)+box(-62,-62,124,124,107,5,STONE)+
  `<ellipse cx="${dx}" cy="${dy}" rx="64" ry="33" fill="#8d7c5b"/><path d="M${dx-60} ${dy-5}a60 66 0 0 1 120 0a60 31 0 0 1-120 0z" fill="#c4b184"/>`+
  `<path d="M${dx+6} ${dy-70}a60 66 0 0 1 54 65a60 31 0 0 1-42 25q6-54-12-90z" fill="#a08c61"/>`+
  `<ellipse cx="${dx}" cy="${dy-67}" rx="17" ry="8" fill="#e8ddbd"/><circle cx="${dx-32}" cy="${dy-36}" r="6" fill="#fff"/>`+
  portico(false)+portico(true)+tree(92,100)+tree(104,84)+`</svg>`;

const icon=(body,box='0 0 48 48')=>`<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
export const ICONS={
  start:icon('<path d="M24 4 40 21H31V41H17V21H8z" fill="#9db1ba"/>'),
  card:icon('<rect x="13" y="3" width="28" height="37" rx="4" fill="#c9d7de" transform="rotate(7 27 21)"/><rect x="7" y="6" width="29" height="38" rx="4" fill="#e8f0f3" stroke="#b9cad2"/><path d="M15 20q0-7 7-7t7 6q0 4-4 6-3 2-3 5" fill="none" stroke="#66757d" stroke-width="4.5"/><circle cx="22" cy="36" r="3" fill="#66757d"/>'),
  jail:icon('<path d="M6 12 24 3l18 9v4H6z" fill="#7f939d"/><rect x="8" y="16" width="32" height="27" fill="#d5e0e5"/><path d="M13 16v27M20 16v27M28 16v27M35 16v27" stroke="#536670" stroke-width="3"/><rect x="5" y="41" width="38" height="5" rx="1" fill="#7f939d"/>'),
  auction:icon('<rect x="5" y="37" width="25" height="7" rx="2" fill="#70391d"/><rect x="9" y="32" width="17" height="6" rx="2" fill="#a15a2d"/><path d="m24 20 19 15-4 5-19-15z" fill="#c98243"/><g transform="rotate(38 20 16)"><rect x="8" y="8" width="25" height="16" rx="2" fill="#8d4a24"/><rect x="5" y="6" width="6" height="20" rx="2" fill="#b96b35"/><rect x="30" y="6" width="6" height="20" rx="2" fill="#b96b35"/></g>'),
  boat:icon('<path d="M23 4v30H8Q20 22 23 4z" fill="#38a4ee"/><path d="M26 10q12 10 13 23H26z" fill="#87cdf8"/><path d="M4 35h40q-4 9-12 9H14q-8 0-10-9z" fill="#ef5a3c"/><path d="M4 35h40l-1 3H5z" fill="#8a4e2f"/>'),
  train:icon('<rect x="9" y="6" width="30" height="33" rx="7" fill="#e23c37"/><path d="M9 26h30v5H9z" fill="#fff"/><rect x="13" y="11" width="22" height="12" rx="2" fill="#29465a"/><path d="M15 21 22 11h5l-7 10z" fill="#5d8298"/><circle cx="15" cy="34" r="2.5" fill="#ffe27a"/><circle cx="33" cy="34" r="2.5" fill="#ffe27a"/><path d="m14 39-6 7M34 39l6 7M11 43h26" stroke="#657780" stroke-width="3"/><path d="M19 6V2h10v4" fill="none" stroke="#657780" stroke-width="2"/>'),
  bulb:icon('<path d="M24 3a15 15 0 0 1 8 28q-2 2-2 5H18q0-3-2-5a15 15 0 0 1 8-28z" fill="#ffc526"/><path d="M19 34V23l-3-4q4-3 8 1 4-4 8-1l-3 4v11" fill="none" stroke="#e8860c" stroke-width="2.5"/><circle cx="17" cy="12" r="3.5" fill="#fff"/><path d="M18 37h12v4l-3 4h-6l-3-4z" fill="#6d8089"/>'),
  plane:icon('<path d="M44 5q-6-3-12 3l-6 6L8 9l-4 4 14 9-8 9-6-1-2 3 8 5 5 8 3-2-1-6 9-8 9 14 4-4-5-18 6-6q6-6 4-11z" fill="#f49a35"/><path d="M44 5q-6-3-12 3L17 24l-7 7 4 3 26-23q4-4 4-6z" fill="#ffd9a5"/><path d="m35 9 4 4" stroke="#2f8ed8" stroke-width="3"/>')
};
const DOTS=['','4','08','048','0268','02468','023568'];
export const dieFace=n=>icon([...DOTS[n]].map(d=>`<circle cx="${12+12*(d%3)}" cy="${12+12*Math.floor(d/3)}" r="4.6" fill="#38b51e"/>`).join(''));
