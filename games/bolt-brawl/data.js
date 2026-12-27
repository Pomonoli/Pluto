'use strict';

// Wereldeenheden: 1280×720, y wijst naar beneden. De client krijgt deze catalogus via serialize().
const W=1280,H=720,GRAVITY=1050,BOT_RADIUS=28,WATER=672;

// Luchtweerstand per seconde. De client gebruikt dezelfde waarden voor de richtlijn.
const DRAG={bot:.55,shot:.22};

// kind bepaalt het gedrag in sim.js; speed is de afvuursnelheid bij volle kracht.
// leap: de bot springt er zelf mee (kan niet als hij bevroren of vastgezet is). verb: tekst op de vuurknop.
const WEAPONS={
  jump:{name:'Sprong',kind:'jump',leap:true,verb:'Spring',cooldown:0,text:'Spring naar een betere plek. Rijd je onderweg over een power-up, dan pak je hem op.'},
  missile:{name:'Raket',kind:'missile',cooldown:0,speed:1170,damage:25,range:95,text:'Een middelgrote raket. Ontploft zodra hij een bot of platform raakt.'},
  pointer:{name:'Bakengranaat',kind:'pointer',cooldown:3,speed:1080,damage:25,range:95,text:'Rolt uit en zendt dan een baken uit. Daarna vallen er drie raketten rond die plek.'},
  bouncer:{name:'Stuiterbom',kind:'bouncer',cooldown:2,speed:1170,damage:35,range:130,fuse:[3,8],text:'Stuitert tegen alles behalve bots. Stel de timer in van 3 tot 8 seconden: dan ontploft hij sowieso.'},
  bouncejump:{name:'Stuitersprong',kind:'bouncejump',leap:true,verb:'Spring',cooldown:2,damage:28,text:'Je bot wordt vier seconden lang een stuiterbal en beschadigt elke tegenstander die hij raakt.'},
  cluster:{name:'Clusterraket',kind:'cluster',cooldown:4,speed:1170,damage:18,range:85,text:'Splitst op het hoogste punt in vijf raketten die over een breed gebied neerkomen.'},
  shield:{name:'Schild',kind:'shield',verb:'Plaats',cooldown:2,text:'Een schild aan één kant dat projectielen, ontploffingen en bots de hele beurt terugkaatst.'},
  grenade:{name:'Granaat',kind:'grenade',cooldown:3,speed:1080,damage:45,range:155,text:'Stuitert, rolt uit en ontploft als hij stilligt. Grote straal en veel schade.'},
  well:{name:'Zwart gat',kind:'well',cooldown:3,speed:1120,damage:25,range:120,pull:300,text:'Opent waar het landt een zwart gat dat alle bots naar zich toe trekt en daarna ontploft.'},
  drill:{name:'Boorraket',kind:'drill',cooldown:2,speed:1170,damage:35,range:80,text:'Boort dwars door platforms heen en ontploft alleen tegen een bot. Schuilen helpt niet.'},
  stomp:{name:'Oerstamp',kind:'stomp',leap:true,verb:'Stamp',cooldown:3,damage:26,range:95,text:'Springt en stampt bij de landing een rij ontploffingen uit de grond. Zelf blijf je ongedeerd.'},
  tail:{name:'Staartzwiep',kind:'tail',verb:'Zwiep',cooldown:2,damage:34,range:85,text:'Zwiept met zijn staart naar de kant waar je mikt. Harde klap, maar alleen van dichtbij.'},
  runes:{name:'Bliksemrunen',kind:'rune',cooldown:3,speed:1000,damage:9,range:60,bolt:21,text:'Werpt drie runen. Elke rune ontploft als hij stilligt en roept daar een bliksem uit de lucht op.'},
  bolt:{name:'Bliksemstraal',kind:'beam',cooldown:4,damage:28,width:4,text:'Een rechte straal die door muren, bots en schilden gaat en iedereen op zijn pad raakt.'},
  revolver:{name:'Revolver',kind:'bullet',cooldown:0,speed:1700,damage:10,ammo:6,text:'Vuurt alle kogels in het magazijn achter elkaar af. Elke beurt komt er één kogel bij, tot zes.'},
  whip:{name:'Lasso',kind:'whip',verb:'Zwiep',cooldown:3,damage:18,range:170,text:'Raakt bots vlak bij je en zet ze vast: ze kunnen de volgende beurt niet springen.'},
  blink:{name:'Flitssterren',kind:'blink',verb:'Flits',cooldown:3,damage:16,reach:430,text:'Verdwijnt en duikt op waar je mikt. Daar vliegen werpsterren alle kanten op.'},
  gas:{name:'Gifgas',kind:'gas',cooldown:3,speed:1080,damage:5,range:115,text:'Een granaat die een gifwolk achterlaat. Wie erin blijft staan, verliest steeds 5 HP. Jij ook.'},
  whirl:{name:'Draaikolk',kind:'whirl',leap:true,verb:'Spring',cooldown:3,damage:30,range:180,text:'Springt en slaat bij de landing toe: elke bot in de buurt krijgt een eigen ontploffing.'},
  sharks:{name:'Haaientrio',kind:'shark',cooldown:2,speed:1200,damage:15,range:65,text:'Drie lichte raketten in een waaier, vlak na elkaar.'},
  slam:{name:'Stormbal',kind:'slam',leap:true,verb:'Spring',cooldown:3,damage:24,range:115,text:'Rolt zich op tot een zware bal. Neemt onderweg halve schade, beukt alles opzij en blijft na de landing staan.'},
  arc:{name:'Boogkanon',kind:'beam',cooldown:4,damage:23,width:14,text:'Een brede straal die door muren, bots en schilden gaat en iedereen op zijn pad raakt.'},
  roar:{name:'Koningsbrul',kind:'roar',verb:'Brul',cooldown:2,damage:12,range:230,text:'Een schokgolf rondom je bot die iedereen hard wegduwt. Weinig schade, wel gevaarlijk bij een rand.'},
  lion:{name:'Leeuwenkop',kind:'lion',cooldown:4,speed:1120,damage:45,range:110,text:'Een zware raket met een leeuwenkop. Eén rake klap doet enorme schade.'},
  bats:{name:'Bloedzoekers',kind:'bat',cooldown:3,speed:560,damage:6,text:'Een zwerm vleermuizen vliegt rechtdoor en zoekt de dichtste vijand. De helft van de schade krijg jij als HP.'},
  escape:{name:'Schemervlucht',kind:'ghost',leap:true,verb:'Vlucht',cooldown:3,text:'Springt weg als zwerm vleermuizen. Vier seconden lang kan niets je raken, behalve het water.'}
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
    text:'Snelle krab die ver springt en je uit elke schuilplaats haalt. Vliegt zelf ook ver weg.'},
  tyran:{name:'Tyran',hp:130,mass:1.35,jump:700,accuracy:2,bars:{hp:4,weight:5,accuracy:2},weapons:['stomp','tail'],
    text:'Zware dinobot. Mikt matig, maar is met zijn poten en staart van dichtbij levensgevaarlijk.'},
  donder:{name:'Donder',hp:125,mass:1,jump:750,accuracy:4,bars:{hp:3,weight:3,accuracy:4},weapons:['runes','bolt'],
    text:'Zwevende dondergod met een hamer. Roept bliksem op waar je maar wilt.'},
  sheriff:{name:'Sheriff',hp:130,mass:1.05,jump:740,accuracy:4,bars:{hp:4,weight:3,accuracy:4},weapons:['revolver','whip'],
    text:'Rijdende revolver. Spaar je kogels op en zet je prooi vast met de lasso.'},
  schim:{name:'Schim',hp:125,mass:.8,jump:810,accuracy:4,bars:{hp:3,weight:1,accuracy:4},weapons:['blink','gas'],
    text:'Snelle ninja die opduikt waar niemand hem verwacht.'},
  haai:{name:'Haai',hp:115,mass:.9,jump:810,accuracy:4,bars:{hp:2,weight:2,accuracy:4},weapons:['whirl','sharks'],
    text:'Bijt snel en gemeen. Duikt midden in een groep en slaat dan toe.'},
  wachter:{name:'Wachter',hp:135,mass:1.4,jump:680,accuracy:3,bars:{hp:5,weight:5,accuracy:3},weapons:['slam','arc'],
    text:'Loodzware looprobot. Beukt zich een weg en schiet dwars door alles heen.'},
  leeuw:{name:'Leeuw',hp:130,mass:1.15,jump:735,accuracy:3,bars:{hp:4,weight:4,accuracy:3},weapons:['roar','lion'],
    text:'Brult iedereen van zich af en maakt het dan af met één zware raket.'},
  vlerk:{name:'Vlerk',hp:120,mass:1,jump:750,accuracy:3,bars:{hp:3,weight:3,accuracy:3},weapons:['bats','escape'],
    text:'Vampierdraak die zichzelf geneest en op het juiste moment onraakbaar wordt.'}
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
