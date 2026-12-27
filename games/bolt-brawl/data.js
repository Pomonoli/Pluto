'use strict';

// Wereldeenheden: 1280×720, y wijst naar beneden. De client krijgt deze catalogus via serialize().
const W=1280,H=720,GRAVITY=1050,BOT_RADIUS=28,WATER=672;

// Luchtweerstand per seconde. De client gebruikt dezelfde waarden voor de richtlijn.
const DRAG={bot:.55,shot:.22};

// kind bepaalt het gedrag in sim.js; speed is de afvuursnelheid bij volle kracht.
const WEAPONS={
  jump:{name:'Sprong',kind:'jump',cooldown:0,text:'Spring naar een betere plek. Rijd je onderweg over een power-up, dan pak je hem op.'},
  missile:{name:'Raket',kind:'missile',cooldown:0,speed:1170,damage:25,range:95,text:'Een middelgrote raket. Ontploft zodra hij een bot of platform raakt.'},
  pointer:{name:'Bakengranaat',kind:'pointer',cooldown:3,speed:1080,damage:25,range:95,text:'Rolt uit en zendt dan een baken uit. Daarna vallen er drie raketten rond die plek.'},
  bouncer:{name:'Stuiterbom',kind:'bouncer',cooldown:2,speed:1170,damage:35,range:130,fuse:[3,8],text:'Stuitert tegen alles behalve bots. Stel de timer in van 3 tot 8 seconden: dan ontploft hij sowieso.'},
  bouncejump:{name:'Stuitersprong',kind:'bouncejump',cooldown:2,damage:28,text:'Je bot wordt vier seconden lang een stuiterbal en beschadigt elke tegenstander die hij raakt.'},
  cluster:{name:'Clusterraket',kind:'cluster',cooldown:4,speed:1170,damage:18,range:85,text:'Splitst op het hoogste punt in vijf raketten die over een breed gebied neerkomen.'},
  shield:{name:'Schild',kind:'shield',cooldown:2,text:'Een schild aan één kant dat projectielen, ontploffingen en bots de hele beurt terugkaatst.'},
  grenade:{name:'Granaat',kind:'grenade',cooldown:3,speed:1080,damage:45,range:155,text:'Stuitert, rolt uit en ontploft als hij stilligt. Grote straal en veel schade.'},
  well:{name:'Zwart gat',kind:'well',cooldown:3,speed:1120,damage:25,range:120,pull:300,text:'Opent waar het landt een zwart gat dat alle bots naar zich toe trekt en daarna ontploft.'},
  drill:{name:'Boorraket',kind:'drill',cooldown:2,speed:1170,damage:35,range:80,text:'Boort dwars door platforms heen en ontploft alleen tegen een bot. Schuilen helpt niet.'}
};

// Balken op het keuzescherm gaan van 1 tot 5.
const BOTS={
  bunker:{name:'Bunker',hp:140,mass:1.4,jump:670,accuracy:3,bars:{hp:5,weight:5,accuracy:3},weapons:['pointer','bouncer'],
    text:'Zwaar en taai. Moeilijk weg te duwen, maar springt niet ver.'},
  pixel:{name:'Pixel',hp:115,mass:1,jump:765,accuracy:5,bars:{hp:2,weight:3,accuracy:5},weapons:['bouncejump','cluster'],
    text:'Lichtvoetige scherpschutter met de langste richtlijn. Springt het gevecht in en uit.'},
  rakker:{name:'Rakker',hp:130,mass:1.05,jump:745,accuracy:3,bars:{hp:4,weight:3,accuracy:3},weapons:['shield','grenade'],
    text:'Allrounder met een schild voor de verdediging en een zware granaat voor de aanval.'},
  schaar:{name:'Schaar',hp:115,mass:.8,jump:820,accuracy:4,bars:{hp:2,weight:1,accuracy:4},weapons:['well','drill'],
    text:'Snelle krab die ver springt en je uit elke schuilplaats haalt. Vliegt zelf ook ver weg.'}
};

const PICKUPS={
  health:{name:'Reparatiekit',text:'Herstelt 40 HP.'},
  cooldown:{name:'Koelcel',text:'Je speciale wapens zijn meteen weer klaar.'},
  damage:{name:'Schadeboost',text:'Je doet twee beurten lang 50% meer schade.'},
  armor:{name:'Pantser',text:'Je krijgt twee beurten lang 50% minder schade.'},
  poison:{name:'Gifbuis',text:'Raak een bot aan: die verliest drie beurten lang 10 HP.'},
  ice:{name:'IJsbuis',text:'Raak een bot aan: die kan de volgende beurt niet springen.'}
};

// Platformen zijn [x,y,breedte,hoogte]; spawns zijn [x, bovenkant van het platform].
const MAPS=[
  {name:'Jungle 1',theme:'jungle',platforms:[[50,590,470,130],[760,590,470,130],[190,420,220,26],[870,420,220,26],[510,290,260,26]],
    spawns:[[130,590],[1150,590],[300,420],[980,420]]},
  {name:'Jungle 5',theme:'jungle',platforms:[[0,600,1280,120],[0,110,26,490],[1254,110,26,490],[165,290,190,26],[545,250,190,26],[925,290,190,26],[250,445,270,26],[760,445,270,26]],
    spawns:[[110,600],[1170,600],[385,445],[895,445]]},
  {name:'Gletsjer 2',theme:'ice',teleport:true,platforms:[[70,540,240,40],[360,430,210,32],[710,430,210,32],[970,540,240,40],[525,590,230,40],[540,250,200,30]],
    spawns:[[180,540],[1100,540],[450,430],[830,430]]},
  {name:'Vulkaan 3',theme:'lava',platforms:[[0,440,270,280],[1010,440,270,280],[410,570,460,46],[560,390,160,28],[330,280,140,26],[810,280,140,26]],
    spawns:[[120,440],[1160,440],[480,570],[800,570]]},
  {name:'Neon 4',theme:'neon',teleport:true,platforms:[[0,580,410,140],[870,580,410,140],[490,490,300,28],[130,390,230,26],[920,390,230,26],[540,230,200,26]],
    spawns:[[230,580],[1050,580],[200,390],[1080,390]]},
  {name:'Neon 7',theme:'neon',platforms:[[90,500,170,220],[370,400,160,320],[750,400,160,320],[1020,500,170,220],[555,560,170,30],[555,250,170,26]],
    spawns:[[175,500],[1105,500],[450,400],[830,400]]}
];
const FRICTION={ice:2.4,jungle:12,lava:12,neon:10};

module.exports={W,H,GRAVITY,DRAG,BOT_RADIUS,WATER,WEAPONS,BOTS,PICKUPS,MAPS,FRICTION};
