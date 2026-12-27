// Korte gesynthetiseerde geluiden; volgt de geluidsinstelling van Pluto.
export function createSounds(isMuted){
  let ctx=null,noise=null;
  const last={};
  function unlock(){
    if(isMuted())return null;
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;
    ctx||=new Audio();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    return ctx;
  }
  function envelope(volume,length,delay=0){
    const g=ctx.createGain(),t=ctx.currentTime+delay;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);g.connect(ctx.destination);return[g,t];
  }
  function tone(from,to,length,volume,type='sine',delay=0){
    const [g,t]=envelope(volume,length,delay),o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);o.connect(g);o.start(t);o.stop(t+length);
  }
  function hiss(from,to,length,volume,type='lowpass'){
    const [g,t]=envelope(volume,length),s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=noise;f.type=type;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length);s.connect(f).connect(g);s.start(t,Math.random()*.4,length);
  }
  const kinds={
    boom(){hiss(1400,70,.5,.22);tone(130,38,.4,.2)},
    bigboom(){hiss(1800,50,.9,.3);tone(105,28,.75,.28)},
    fire(){hiss(2600,300,.18,.12);tone(300,90,.14,.09,'square')},
    jump(){tone(210,560,.18,.07,'triangle')},
    bounce(){tone(260,120,.07,.045,'triangle')},
    bump(){tone(190,60,.16,.13,'square');hiss(900,200,.12,.1)},
    reflect(){tone(900,1700,.16,.05,'sine');tone(1350,2300,.18,.03,'sine',.03)},
    splash(){hiss(900,260,.45,.11,'bandpass')},
    tele(){tone(300,1500,.25,.05,'sine')},
    well(){tone(75,240,1.05,.12,'sawtooth')},
    pick(){tone(620,640,.08,.06,'triangle');tone(930,960,.12,.06,'triangle',.08)},
    alarm(){for(const d of [0,.24])tone(520,390,.2,.045,'square',d)},
    beam(){tone(1500,180,.5,.1,'sawtooth');hiss(5000,500,.4,.12)},
    charge(){tone(180,1200,.28,.05,'sawtooth')},
    thunder(){hiss(6000,90,.7,.26);tone(90,32,.6,.2)},
    roar(){tone(150,55,.75,.2,'sawtooth');tone(96,42,.8,.16,'square');hiss(900,150,.7,.16)},
    whip(){hiss(1200,7000,.16,.1,'bandpass');tone(1400,200,.09,.1,'square',.17)},
    swipe(){hiss(500,2600,.22,.16,'bandpass')},
    gas(){hiss(2600,700,1.1,.07,'bandpass')},
    blink(){tone(1300,240,.18,.07,'triangle');hiss(3500,900,.2,.08)},
    gun(){hiss(4200,300,.13,.2);tone(210,60,.1,.14,'square')},
    flap(){hiss(700,300,.09,.08,'bandpass');tone(1900,2500,.05,.018,'sine')},
    hit(){tone(420,130,.08,.09,'square')},
    heal(){tone(520,780,.12,.05,'sine')},
    turn(){tone(520,530,.07,.045,'triangle');tone(780,790,.1,.045,'triangle',.08)},
    lock(){tone(440,660,.09,.06,'square')},
    click(){tone(700,520,.035,.035,'triangle')},
    tick(){tone(980,960,.04,.035,'sine')}
  };
  return{unlock,play(kind){
    if(isMuted()||!kinds[kind])return;
    if(!ctx&&!navigator.userActivation?.hasBeenActive)return;
    if(!unlock())return;
    const now=ctx.currentTime;if(now-(last[kind]??-1)<.045)return;last[kind]=now;kinds[kind]();
  }};
}
