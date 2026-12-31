import {BANK,ICONS,dieFace} from './art.js';

const TARGETS=[[4000,'Kort'],[7000,'Normaal'],[10000,'Lang']];
const money=n=>(n<0?'−':'')+'$'+String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g,'.');
const LEVEL_NAMES=['Basishuur','Volledige groep','1 gebouw','2 gebouwen','3 gebouwen'];

// Lokale schermtoestand, los van de spelstand op de server.
let view=reset(null),clock,redrawTimer;
function reset(id){return {id,selected:null,draft:null,seen:null,moveId:0,moveAt:0,flashes:{}}}

export function onRoomReset(){clearInterval(clock);clearTimeout(redrawTimer);view=reset(null)}

export function renderLobbyOptions({room,container,E,socket,handleAck}){
  const target=room.gameOptions?.target||7000;
  const wrap=E('section','br-options');
  wrap.append(E('strong','','Vermogen om te winnen'));
  const row=E('div','br-options-row');
  for(const [value,label] of TARGETS){
    const button=E('button',value===target?'active':'');
    button.type='button';
    button.disabled=!room.isHost;
    button.setAttribute('aria-pressed',String(value===target));
    button.append(E('b','',money(value)),E('small','',label));
    button.onclick=()=>socket.emit('room:setOptions',{target:value},handleAck);
    row.append(button);
  }
  wrap.append(row);
  container.append(wrap);
}

// Rij en kolom van een vak; START staat linksonder en de route loopt met de klok mee.
function place(n){
  const side=Math.floor(n/7),k=n%7;
  return [[7-k,0],[0,k],[k,7],[7,7-k]][side];
}
const center=n=>{const [row,col]=place(n);return {left:(col+.5)*12.5+'%',top:(row+.5)*12.5+'%'}};

export function render(api){
  const {room,game:g,els,E}=api;
  clearInterval(clock);
  clearTimeout(redrawTimer);
  if(view.id!==room.id||(view.seen&&view.seen.turn>g.turn)) view=reset(room.id);
  const old=view.seen;
  if(old) g.players.forEach((p,i)=>{
    const diff=p.cash-old.cash[i];
    if(diff) view.flashes[i]={diff,at:performance.now()};
  });
  view.fresh=!old;
  view.newTurn=Boolean(old&&old.turn!==g.turn);
  view.seen={turn:g.turn,cash:g.players.map(p=>p.cash)};
  if(g.move&&g.move.id!==view.moveId){
    view.moveId=g.move.id;
    // Na herladen niet opnieuw afspelen.
    view.moveAt=view.fresh?-1e6:performance.now();
  }
  const me=g.players.findIndex(p=>p.id===room.meId);
  const mine=g.actorId===room.meId;
  if(!mine||g.phase!=='roll') view.draft=null;
  if(view.selected!==null&&['auction','trade','card'].includes(g.phase)) view.selected=null;
  const until=Date.now()+g.remainingMs;
  const root=E('div','br');
  els.gameStage.append(root);
  draw();

  function draw(){
    root.replaceChildren();
    root.append(E('div','br-target'));
    root.firstChild.append(E('b','',money(g.target)),document.createTextNode(' vermogen om te winnen'));
    const order=g.players.map((_,k)=>(Math.max(0,me)+k)%g.players.length);
    const spots={2:['sw','ne'],3:['sw','nw','ne'],4:['sw','nw','ne','se']}[g.players.length];
    order.forEach((i,k)=>root.append(seat(i,spots[k])));
    root.append(board());
    clearInterval(clock);
    if(g.remainingMs) clock=setInterval(tickClock,200);
    tickClock();
  }
  function tickClock(){
    const bar=root.querySelector('.br-time');
    if(!root.isConnected){clearInterval(clock);return}
    if(!bar) return;
    const left=Math.max(0,until-Date.now());
    bar.firstChild.style.width=Math.min(100,left/g.limitMs*100)+'%';
    bar.classList.toggle('low',left<8000);
  }

  function token(i){
    const disc=E('span','br-token c'+i);
    disc.append(E('i'));
    return disc;
  }
  function seat(i,spot){
    const p=g.players[i];
    const box=E('div',`br-seat ${spot}${p.id===g.turnPlayerId?' active':''}${p.bankrupt?' out':''}`);
    const name=E('div','br-name');
    name.append(token(i),E('strong','',p.name+(i===me?' · jij':'')));
    if(!p.connected||p.jail) name.append(E('small','',p.connected?'cel':'offline'));
    box.append(name);
    if(p.bankrupt) box.append(E('div','br-broke','Failliet'));
    else{
      const cash=E('div','br-cash');
      cash.append(E('b','',money(p.cash)),E('span','',`(${money(p.worth)})`));
      cash.title='Cash en (totaal vermogen)';
      const flash=view.flashes[i],age=flash?performance.now()-flash.at:9999;
      if(age<1900){
        const delta=E('em',flash.diff>0?'up':'down',(flash.diff>0?'+':'')+money(flash.diff));
        delta.style.animationDelay=-age+'ms';
        cash.append(delta);
      }
      box.append(cash);
      const track=E('div','br-track');
      track.append(E('i','c'+i));
      track.firstChild.style.width=Math.min(100,p.worth/g.target*100)+'%';
      box.append(track);
    }
    return box;
  }

  function select(n){
    view.selected=view.selected===n?null:n;
    draw();
  }
  function board(){
    const node=E('div','br-board');
    g.board.forEach((space,n)=>node.append(cell(space,n)));
    const middle=E('div','br-middle');
    middle.innerHTML=BANK;
    middle.append(...content());
    node.append(middle);
    if(view.draft) node.append(tradeEditor());
    else tokens(node);
    return node;
  }
  function cell(space,n){
    const prop=g.props[n],[row,col]=place(n);
    const node=E(prop?'button':'div',`br-cell ${space.type}${space.group?' g-'+space.group:''}`);
    node.style.gridArea=`${row+1}/${col+1}`;
    if(!prop){
      node.innerHTML=ICONS[space.type];
      node.append(E('span','br-corner',space.name));
      return node;
    }
    node.type='button';
    const owned=prop.owner!==null;
    node.append(E('span',owned?'br-tag c'+prop.owner:'br-price',money(owned?prop.rent:space.price)));
    if(space.icon) node.insertAdjacentHTML('beforeend',ICONS[space.icon]);
    else node.append(E('span','br-city',space.name));
    if(prop.level){
      const houses=E('span','br-houses');
      for(let k=0;k<prop.level;k++) houses.append(E('i'));
      node.append(houses);
    }
    const who=owned?`van ${g.players[prop.owner].name}, huur ${money(prop.rent)}`:`vrij, ${money(space.price)}`;
    node.setAttribute('aria-label',`${space.name}, ${who}${prop.level?`, ${prop.level} gebouwen`:''}`);
    if(view.selected===n) node.classList.add('selected');
    if(g.phase==='pick'&&g.actorId===room.meId) node.classList.add(prop.canAuction?'choice':'dim');
    else if(prop.canBuild) node.classList.add('buildable');
    if(g.auction?.prop===n) node.classList.add('choice');
    node.onclick=()=>select(n);
    return node;
  }
  function tokens(node){
    g.players.forEach((p,i)=>{
      if(p.bankrupt) return;
      const disc=token(i);
      disc.setAttribute('role','img');
      disc.setAttribute('aria-label',`${p.name} op ${g.board[p.pos].name}`);
      const sharing=g.players.flatMap((q,k)=>!q.bankrupt&&q.pos===p.pos?[k]:[]);
      if(sharing.length>1){
        const k=sharing.indexOf(i);
        disc.style.translate=`calc(-50% + ${(k%2?1:-1)*22}%) calc(-50% + ${(k<2?-1:1)*(sharing.length>2?22:0)}%)`;
      }
      if(p.id===g.turnPlayerId) disc.classList.add('active');
      Object.assign(disc.style,center(p.pos));
      node.append(disc);
      const move=g.move;
      if(move?.player===i&&move.ms&&move.path.at(-1)===p.pos&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        const wait=move.die?450:0,elapsed=performance.now()-view.moveAt;
        if(elapsed<wait+move.ms){
          const frames=[];
          move.path.forEach((n,k)=>{
            frames.push({...center(n),scale:'1'});
            if(k<move.path.length-1){
              const a=center(n),b=center(move.path[k+1]);
              frames.push({left:(parseFloat(a.left)+parseFloat(b.left))/2+'%',top:(parseFloat(a.top)+parseFloat(b.top))/2+'%',scale:'1.25'});
            }
          });
          disc.animate(frames,{duration:move.ms,delay:wait,fill:'backwards'}).currentTime=elapsed;
        }
      }
    });
  }

  function names(text,cls){
    const node=E('div',cls);
    for(const part of text.split(/(\{\d\})/)){
      const match=/^\{(\d)\}$/.exec(part);
      node.append(match?E('b','c'+match[1],g.players[match[1]].name):document.createTextNode(part));
    }
    return node;
  }
  function button(label,onclick,cls='',disabled=false){
    const node=E('button','br-button '+cls,label);
    node.type='button';
    node.disabled=disabled;
    node.onclick=onclick;
    return node;
  }
  // Voorkomt dat een dubbele tik dezelfde actie twee keer stuurt.
  function send(name,data){
    for(const b of root.querySelectorAll('.br-actions button')) b.disabled=true;
    clearTimeout(redrawTimer);
    redrawTimer=setTimeout(()=>{if(root.isConnected) draw()},1500);
    api.action(name,data);
  }
  function actions(...buttons){
    const node=E('div','br-actions');
    node.append(...buttons);
    return node;
  }
  function timer(){
    const bar=E('div','br-time');
    bar.append(E('i'));
    return bar;
  }

  function content(){
    const bubble=E('div','br-bubble');
    bubble.setAttribute('aria-live','polite');
    bubble.append(names(g.message,'br-message'));
    if(g.remainingMs) bubble.append(timer());
    const out=[bubble];
    if(g.gameOver&&view.selected===null) return out;
    if(view.selected!==null) return [...out,deed(view.selected)];
    if(g.phase==='card'){
      const card=E('div','br-card br-chance');
      card.innerHTML=ICONS.card;
      card.append(E('p','',g.card));
      return [...out,card];
    }
    if(g.phase==='auction') return [...out,auction()];
    if(g.phase==='trade') return [...out,tradeOffer()];
    if(g.phase==='buy'&&mine) return [...out,deed(g.players[me].pos)];
    if(g.phase==='pick'&&mine){
      const box=E('div','br-card');
      box.append(E('p','','Tik op een vrij vak of op je eigen bezit om het te veilen.'),actions(button('Overslaan',()=>send('skip'),'plain')));
      return [...out,box];
    }
    if(g.phase==='debt'&&mine){
      const box=E('div','br-card');
      box.append(E('h3','',`Je moet ${money(g.debt.amount)} betalen`),
        E('p','',`Je komt ${money(g.debt.amount-g.players[me].cash)} tekort. Tik op je eigen vakken om te verkopen.`));
      return [...out,box];
    }
    out.push(die());
    if(g.phase==='roll'&&mine){
      const p=g.players[me],row=[];
      if(p.jail) row.push(button(`Borg ${money(g.bail)}`,()=>send('bail'),'plain',p.cash<g.bail));
      if(g.props.some(q=>q?.canTrade&&q.owner!==me)&&g.tradesLeft)
        row.push(button('Ruilen',()=>{openTrade();draw()},'plain'));
      row.push(button('Gooien',()=>send('roll'),'go'));
      if(view.newTurn) root.classList.add('my-turn');
      out.push(actions(...row));
    }
    return out;
  }
  function die(){
    const node=E('div','br-die');
    node.innerHTML=dieFace(g.die);
    node.setAttribute('role','img');
    node.setAttribute('aria-label','Laatste worp: '+g.die);
    const elapsed=performance.now()-view.moveAt;
    if(g.move?.die&&elapsed<450){
      node.classList.add('rolling');
      node.style.animationDelay=-elapsed+'ms';
    }
    return node;
  }

  function deed(n){
    const space=g.board[n],prop=g.props[n],box=E('div','br-card br-deed');
    const head=E('header',`g-${space.group}`);
    head.append(E('strong','',space.name));
    if(view.selected===n){
      const close=button('×',()=>select(n),'close');
      close.setAttribute('aria-label','Sluiten');
      head.append(close);
    }
    box.append(head);
    const owner=prop.owner===null?'Vrij':g.players[prop.owner].name;
    const info=E('p','br-info');
    info.append(E('b',prop.owner===null?'':'c'+prop.owner,owner),document.createTextNode(` · prijs ${money(space.price)}${space.upgrade?` · bouwen ${money(space.upgrade)}`:''}`));
    const table=E('dl','br-rents'),line=space.type==='line';
    const now=prop.owner===null?-1:g.rents[n].indexOf(prop.rent);
    g.rents[n].forEach((rent,k)=>{
      const row=E('div',k===now?'now':'');
      row.append(E('dt','',line?`${k+1} ${k?'lijnen':'lijn'}`:LEVEL_NAMES[k]),E('dd','',money(rent)));
      table.append(row);
    });
    box.append(info,table);
    const row=[];
    if(g.phase==='buy'&&mine&&n===g.players[me].pos){
      const cash=g.players[me].cash;
      if(cash<space.price) box.append(E('p','br-hint',`Je hebt ${money(space.price-cash)} te weinig. Je kunt eerst iets verkopen.`));
      row.push(button('Niet kopen',()=>send('pass'),'plain'),button(`Koop ${money(space.price)}`,()=>{view.selected=null;send('buy')},'go',cash<space.price));
    }
    if(prop.canAuction) row.push(button('Veil dit vak',()=>{view.selected=null;send('auction',{prop:n})},'go'));
    if(prop.canSell) row.push(button(`${prop.level?'Sloop':'Verkoop'} +${money(prop.sellValue)}`,()=>send('sell',{prop:n}),'sell'));
    if(prop.canBuild) row.push(button(`Bouw ${money(space.upgrade)}`,()=>send('build',{prop:n}),'go'));
    if(row.length) box.append(actions(...row));
    return box;
  }

  function auction(){
    const a=g.auction,space=g.board[a.prop],box=E('div','br-card br-auction');
    const head=E('header','g-'+space.group);
    head.append(E('strong','',space.name),E('span','',money(space.price)));
    box.append(head);
    const high=E('div','br-high');
    if(a.bidder===null) high.append(E('small','','Openingsbod'),E('b','',money(a.start)));
    else high.append(E('small','c'+a.bidder,g.players[a.bidder].name),E('b','',money(a.high)));
    box.append(high);
    if(a.bidder===me) box.append(E('p','','Jij hebt het hoogste bod.'));
    else if(a.seller===me) box.append(E('p','','De opbrengst is voor jou.'));
    else if(a.canBid) box.append(actions(...[0,40,90].map(extra=>{
      const amount=a.min+extra;
      return button(money(amount),()=>send('bid',{amount}),'go',amount>g.players[me].cash);
    })));
    else if(me>=0) box.append(E('p','',g.players[me].bankrupt?'Je kijkt mee.':'Je hebt te weinig cash om te bieden.'));
    return box;
  }

  function side(title,props,cash,cls){
    const box=E('div','br-side');
    box.append(E('strong',cls,title));
    for(const n of props) box.append(E('span','br-chip g-'+g.board[n].group,g.board[n].name));
    if(cash) box.append(E('span','br-chip cash',money(cash)));
    if(!props.length&&!cash) box.append(E('small','','niets'));
    return box;
  }
  function tradeOffer(){
    const t=g.trade,box=E('div','br-card br-offer'),sides=E('div','br-sides');
    sides.append(side(g.players[t.from].name+' geeft',t.give,t.giveCash,'c'+t.from),side(g.players[t.to].name+' geeft',t.get,t.getCash,'c'+t.to));
    box.append(sides);
    if(mine) box.append(actions(button('Weigeren',()=>send('decline'),'plain'),button('Aanvaarden',()=>send('accept'),'go')));
    return box;
  }

  function openTrade(){
    const partner=g.players.findIndex((p,i)=>i!==me&&!p.bankrupt&&g.props.some(q=>q?.owner===i&&q.canTrade));
    view.draft={to:partner,give:[],get:[],giveCash:0,getCash:0};
    view.selected=null;
  }
  function tradeEditor(){
    const d=view.draft,box=E('div','br-trade');
    const head=E('header'),close=button('×',()=>{view.draft=null;draw()},'close');
    close.setAttribute('aria-label','Sluiten');
    head.append(E('strong','','Ruilen met'));
    g.players.forEach((p,i)=>{
      if(i===me||p.bankrupt) return;
      const tab=button(p.name,()=>{view.draft={...d,to:i,get:[],getCash:0};draw()},'tab'+(i===d.to?' active':''));
      tab.setAttribute('aria-pressed',String(i===d.to));
      head.append(tab);
    });
    head.append(close);
    const columns=E('div','br-columns');
    columns.append(column('Jij geeft',me,'give','giveCash'),column(g.players[d.to].name+' geeft',d.to,'get','getCash'));
    const ready=d.give.length+d.get.length>0;
    box.append(head,columns,actions(button('Voorstel sturen',()=>{
      view.draft=null;
      send('trade',{...d,to:g.players[d.to].id});
    },'go',!ready)));
    return box;
  }
  function column(title,owner,list,cashKey){
    const d=view.draft,box=E('div','br-column'),max=g.players[owner].cash;
    box.append(E('strong','c'+owner,title));
    const cash=E('div','br-stepper');
    const step=by=>{d[cashKey]=Math.max(0,Math.min(max,d[cashKey]+by));draw()};
    const less=button('−',()=>step(-50),'',!d[cashKey]),more=button('+',()=>step(50),'',d[cashKey]>=max);
    less.setAttribute('aria-label',title+' $50 minder');
    more.setAttribute('aria-label',title+' $50 meer');
    cash.append(less,E('b','',money(d[cashKey])),more);
    box.append(cash);
    const props=g.props.flatMap((q,n)=>q?.owner===owner?[n]:[]),items=E('div','br-list');
    items.dataset.scrollKey='bankroll-'+list;
    for(const n of props){
      const on=d[list].includes(n);
      const chip=button(g.board[n].name,()=>{d[list]=on?d[list].filter(k=>k!==n):[...d[list],n];const top=items.scrollTop;draw();root.querySelector(`[data-scroll-key="bankroll-${list}"]`).scrollTop=top},
        `br-chip g-${g.board[n].group}${on?' on':''}`,!g.props[n].canTrade);
      chip.setAttribute('aria-pressed',String(on));
      items.append(chip);
    }
    if(!props.length) items.append(E('small','','Geen vakken'));
    box.append(items);
    return box;
  }
}

export function metric({player}){return {text:money(player.worth),score:player.worth}}
export function isWinner({game,myId}){return game.winnerId===myId}
export function presentResult({game}){
  return {title:game.players.find(p=>p.id===game.winnerId)?.name||'Bankroll',copy:game.resultText};
}
