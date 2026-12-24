import {layout} from './layout.js';

const patterns=['','4','08','048','0268','02468','023568'];
let observer,previous,clock;

function face(E,tile,vertical=true){
  const stone=E('span','dm-stone'+(vertical?' vertical':''));
  for(const n of tile){
    const half=E('span','dm-half');
    for(const pos of patterns[n]){
      const dot=E('i');
      dot.style.gridArea=(1+Math.floor(pos/3))+' / '+(1+pos%3);
      half.append(dot);
    }
    stone.append(half);
  }
  return stone;
}

export function render({room,game:g,E,els,action}){
  observer?.disconnect();
  clearInterval(clock);
  const old=previous?.id===room.id?previous.game:null;
  previous={id:room.id,game:g};
  const fresh=!old||old.round!==g.round||old.turn>g.turn;
  const me=g.players.findIndex(p=>p.id===room.meId);
  const turn=g.players.find(p=>p.id===g.turnPlayerId);
  const mine=turn?.id===room.meId;
  const root=E('div','dm');
  const bar=E('div','dm-bar'),timer=E('b','dm-time');
  const stock=E('span','','Boneyard · '+g.stock);
  bar.append(E('strong','','Ronde '+g.round),timer,stock);
  root.append(bar);
  if(g.remainingMs){
    const until=Date.now()+g.remainingMs;
    timer.setAttribute('role','timer');
    function update(){
      const seconds=Math.max(0,Math.ceil((until-Date.now())/1000));
      timer.textContent=seconds+' s';
      timer.classList.toggle('low',seconds<=10);
      if(!root.isConnected||!seconds) clearInterval(clock);
    }
    clock=setInterval(update,250);
    timer.textContent=Math.ceil(g.remainingMs/1000)+' s';
  }
  const table=E('div','dm-table');
  const field=E('div','dm-field');
  table.append(field);
  const seats=[[],[],['top'],['west','east'],['west','top','east']][g.players.length];
  function seat(p,where){
    const box=E('div','dm-seat '+where+(p===turn?' active':''));
    box.append(E('strong','',(p.connected?'':'○ ')+p.name),E('span','',p.score+'/100 · '+p.count+'×'));
    if(where!=='south'){
      const backs=E('div','dm-backs');
      const before=fresh?0:old.players.find(q=>q.id===p.id)?.count;
      for(let j=0;j<p.count;j++){
        const back=E('i',j>=before?'dm-in':'');
        back.style.animationDelay=Math.max(0,j-before)*55+'ms';
        backs.append(back);
      }
      box.append(backs);
    }
    return box;
  }
  seats.forEach((s,i)=>table.append(seat(g.players[(me+i+1)%g.players.length],s)));
  if(!seats.includes('top')) table.classList.add('no-top');
  if(!seats.includes('west')) table.classList.add('duel');
  const controls=E('div','dm-controls');
  const status=E('strong','dm-status',g.paused||g.gameOver?g.resultText:
    mine?(g.chain.length?'Kies een steen':'Leg de openingssteen'):turn.name+' is aan de beurt');
  status.setAttribute('aria-live','polite');
  controls.append(status);
  const hand=E('div','dm-hand'+(g.hand.length>7?' many':''));
  root.append(table,controls,seat(g.players[me],'south'),hand);
  els.gameStage.append(root);
  let selected,targets=[];
  const play=(tile,side)=>action('play',{tile,side,turn:g.turn});
  function paint(animate=false){
    field.replaceChildren();
    targets=[];
    const boxes=layout(g.chain,field.clientWidth,field.clientHeight);
    boxes.forEach(({x,y,w,h,tile},i)=>{
      const node=face(E,tile,h>w);
      Object.assign(node.style,{left:x-w/2+'px',top:y-h/2+'px',width:w+'px',height:h+'px'});
      node.title=g.chain[i].split('').join('–');
      if(animate && !fresh && !old.chain.includes(g.chain[i])) node.classList.add('dm-in');
      field.append(node);
    });
    if(!boxes.length&&!selected) field.append(E('div','dm-empty','✦'));
    for(const side of g.choices[selected]||[]){
      const left=side==='left';
      const box=left?boxes[0]:boxes.at(-1);
      const target=E('button','dm-target',box?(left?g.chain[0][0]:g.chain.at(-1)[1]):'+');
      target.setAttribute('aria-label',left?'Begin':box?'Einde':'Openen');
      if(box){
        const offset=boxes.length===1?(left?-26:26):0;
        target.style.left=Math.max(22,Math.min(field.clientWidth-22,box.x+offset))+'px';
        target.style.top=Math.max(22,Math.min(field.clientHeight-22,box.y))+'px';
      }
      target.onclick=()=>play(selected,side);
      field.append(target);
      targets.push(target);
    }
  }
  paint(true);
  let size=field.clientWidth+"x"+field.clientHeight;
  observer=new ResizeObserver(()=>{
    const next=field.clientWidth+"x"+field.clientHeight;
    if(next!==size){size=next;paint()}
  });
  observer.observe(field);
  for(const [i,tile] of g.hand.entries()){
    const btn=E('button','dm-pick');
    btn.setAttribute('aria-label',tile.split('').join('–'));
    btn.disabled=!g.choices[tile]?.length;
    const stone=face(E,tile);
    if(fresh||!old.hand.includes(tile)){
      stone.classList.add('dm-in');
      stone.style.animationDelay=(fresh?i:i-old.hand.length)*55+'ms';
    }
    btn.append(stone);
    hand.append(btn);
    function select(){
      selected=tile;
      for(const b of hand.children) b.classList.toggle('chosen',b===btn);
      status.textContent='Tik op een lichtpunt';
      paint();
    }
    let dragged=false;
    btn.onclick=e=>{
      // Pointer capture can also generate a click after dropping the tile.
      if(dragged && e.detail) return;
      const sides=g.choices[tile];
      if(sides.length===1) play(tile,sides[0]);
      else select();
    };
    btn.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||btn.disabled) return;
      dragged=false;
      btn.setPointerCapture(e.pointerId);
      let ghost;
      btn.onpointermove=ev=>{
        if(!ghost && Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6) return;
        if(!ghost){
          dragged=true;
          select();
          ghost=face(E,tile);
          ghost.classList.add('dm-ghost');
          root.append(ghost);
        }
        ghost.style.left=ev.clientX+'px';
        ghost.style.top=ev.clientY+'px';
      };
      btn.onpointerup=btn.onpointercancel=ev=>{
        btn.onpointermove=null;
        if(!ghost) return;
        ghost.remove();

        let nearest,dist=42;
        for(const target of targets){
          const r=target.getBoundingClientRect();
          const d=Math.hypot(ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2);
          if(d<dist){dist=d;nearest=target}
        }
        if(nearest && ev.type!=='pointercancel') nearest.click();
        else {
          selected=null;
          btn.classList.remove('chosen');
          status.textContent=g.chain.length?'Kies een steen':'Leg de openingssteen';
          paint();
        }
      };
    };
  }
  if(mine&&(fresh||old.turn!==g.turn)){
    const popup=E('div','dm-popup','Jouw beurt!');
    table.append(popup);
    popup.onanimationend=()=>popup.remove();
  }
}

export function isWinner({game,myId}){
  return game.players.some(p=>p.id===myId&&p.score>=100);
}
export function presentResult({game}){
  return {title:game.players.find(p=>p.score>=100).name,copy:game.resultText};
}
