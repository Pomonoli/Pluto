const test=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

function element(tag,classes='',text=''){
  const names=new Set(classes.split(' '));
  return{tag,text,children:[],attributes:{},
    classList:{add:name=>names.add(name),remove:name=>names.delete(name),contains:name=>names.has(name),toggle:(name,on)=>on?names.add(name):names.delete(name)},
    append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},
    setAttribute(name,value){this.attributes[name]=value}
  };
}

test('opt-in realtime renderers retain their stage until room reset or room change',async()=>{
  const {createGameUi}=await import(pathToFileURL(path.join(__dirname,'../public/js/game-ui.js')).href);
  const els={gameStage:element('div'),gameResult:element('div')},state={selection:null};
  const ui=createGameUi({state,els,E:element});
  let renders=0;
  ui.registerPlugin('live',{preserveStage:true,render(){renders++;if(!els.gameStage.children.length)els.gameStage.append(element('button'))}});
  const room={id:'a',gameState:{kind:'live',gameOver:false}};
  ui.renderGame(room);
  const button=els.gameStage.children[0];
  ui.renderGame(room);
  assert.equal(els.gameStage.children[0],button);
  assert.equal(renders,2);
  ui.resetRoom();ui.renderGame(room);
  assert.notEqual(els.gameStage.children[0],button);
  const resetButton=els.gameStage.children[0];
  ui.renderGame({...room,id:'b'});
  assert.notEqual(els.gameStage.children[0],resetButton);
});

test('resultaatscherm houdt hostacties intact en geeft niet-hosts Rematch en Verlaten',async()=>{
  const {createGameUi}=await import(pathToFileURL(path.join(__dirname,'../public/js/game-ui.js')).href);
  const calls=[],els={gameStage:element('div'),gameResult:element('div')},state={selection:null};
  const ui=createGameUi({state,els,E:element,requestRematch:()=>calls.push('rematch'),requestReturnToLobby:()=>calls.push('lobby'),requestLeaveFinishedRoom:()=>calls.push('leave')});
  ui.registerPlugin('fixture',{render(){}});
  const room={isHost:true,players:[],gameState:{kind:'fixture',gameOver:true,resultText:''}};
  ui.renderGame(room);
  const card=els.gameResult.children[0],actions=card.children.at(-1).children;
  assert.deepEqual(actions.map(button=>button.text),['Rematch','Naar lobby','Sluiten']);
  actions[0].onclick();actions[1].onclick();assert.deepEqual(calls,['rematch','lobby']);
  actions[2].onclick();assert.equal(els.gameResult.classList.contains('hidden'),true);
  assert.equal(els.gameResult.attributes['aria-hidden'],'true');
  ui.renderGame({...room,isHost:false});
  const guestActions=els.gameResult.children[0].children.at(-1).children;
  assert.deepEqual(guestActions.map(button=>button.text),['Rematch','Verlaten']);
  guestActions[0].onclick();assert.equal(els.gameResult.classList.contains('hidden'),true);
  guestActions[1].onclick();assert.deepEqual(calls,['rematch','lobby','leave']);
  assert.equal(guestActions[1].classList.contains('danger-button'),true);
  ui.renderGame({...room,gameState:{kind:'fixture',gameOver:false}});
  assert.equal(els.gameResult.children.length,0);assert.equal(els.gameResult.classList.contains('hidden'),true);
});

test('realtime rerender bewaart pagina- en interne scrollposities',async()=>{
  const {captureScrollState,restoreScrollState}=await import(pathToFileURL(path.join(__dirname,'../public/js/game-ui.js')).href);
  const node=(tag,classes='',children=[])=>({tag,children,scrollTop:0,scrollLeft:0,dataset:{},
    classList:new Set(classes.split(' ').filter(Boolean)),querySelectorAll(){return this.children.flatMap(child=>[child,...child.querySelectorAll()])}});
  const oldList=node('div','game-log');oldList.scrollTop=180;
  const oldBoard=node('div','board-scroll');oldBoard.scrollLeft=42;
  const root=node('main','game-stage',[oldList,oldBoard]);
  const viewport={scrollX:0,scrollY:320,scrollTo(left,top){this.scrollX=left;this.scrollY=top}};
  const saved=captureScrollState(root,viewport);

  const newList=node('div','game-log'),newBoard=node('div','board-scroll');
  root.children=[newList,newBoard];viewport.scrollY=0;
  restoreScrollState(root,saved,viewport);

  assert.equal(viewport.scrollY,320);
  assert.equal(newList.scrollTop,180);
  assert.equal(newBoard.scrollLeft,42);
});
test('uitslag wacht op de laatste animaties en vervalt bij een nieuwe partij of kamerreset',async()=>{
  const {createGameUi}=await import('../public/js/game-ui.js');
  const els={gameStage:element('div'),gameResult:element('div')};
  const ui=createGameUi({state:{selection:null},els,E:element});
  let playback;
  ui.registerPlugin('animated',{render(){playback??=Promise.withResolvers()},resultReady:()=>playback.promise});
  const room={gameState:{kind:'animated',gameOver:true}};
  for(const scenario of ['finish','rematch','reset']){
    playback=null;
    ui.renderGame(room);
    ui.renderGame(room);
    assert.ok(els.gameResult.classList.contains('hidden'));
    assert.equal(els.gameResult.children.length,0);
    if(scenario==='rematch')ui.renderGame({gameState:{kind:'animated',gameOver:false}});
    if(scenario==='reset')ui.resetRoom();
    playback.resolve();
    await playback.promise;
    assert.equal(els.gameResult.classList.contains('hidden'),scenario!=='finish');
    assert.equal(els.gameResult.children.length,scenario==='finish'?1:0);
  }
});
