'use strict';

// Vakken met de klok mee vanaf START (linksonder, eerst omhoog).
const city=(name,group,price,rent)=>({type:'city',name,group,price,rent,upgrade:Math.round(price/20)*10});
const line=(name,icon)=>({type:'line',name,icon,group:'line',price:150});
const corner=(type,name)=>({type,name});

const BOARD=[
  corner('start','Start'),
  city('Rio','lime',100,10),city('Delhi','lime',100,10),city('Bangkok','sky',140,14),
  line('Rederij','boat'),city('Caïro','sky',160,16),city('Madrid','sky',160,16),
  corner('card','Kans'),
  city('Jakarta','plum',180,18),city('Berlijn','plum',190,20),city('Moskou','amber',200,22),
  line('Spoorweg','train'),city('Toronto','amber',200,22),city('Seoul','amber',200,22),
  corner('jail','Cel'),
  city('Zürich','teal',260,30),city('Riyad','teal',260,30),city('Sydney','brown',300,40),
  line('Energie','bulb'),city('Beijing','brown',300,40),city('Dubai','brown',300,40),
  corner('auction','Veiling'),
  city('Parijs','violet',350,50),city('Hongkong','violet',370,55),city('Londen','red',420,60),
  line('Luchtvaart','plane'),city('Tokio','red',420,70),city('New York','red',450,80)
];
const MAX_LEVEL=3;
const LEVEL_FACTOR=[0,.5,1.1,1.8];
const LINE_RENT=[35,70,140,280];
const GROUPS={};
BOARD.forEach((space,i)=>{if(space.group)(GROUPS[space.group]||=[]).push(i)});

const round5=n=>Math.round(n/5)*5;
// Huur per situatie: los, volledige groep, daarna elk bouwniveau.
function rentTable(space){
  if(space.type==='line') return LINE_RENT;
  return [space.rent,...LEVEL_FACTOR.map(f=>round5(space.rent*2+space.price*f))];
}

const CARDS=[
  {text:'Je aandelen keren dividend uit.',cash:100},
  {text:'Je wint een architectuurprijs.',cash:150},
  {text:'De belastingdienst betaalt terug.',cash:50},
  {text:'Een investeerder gelooft in je.',cash:200},
  {text:'Notariskosten.',cash:-50},
  {text:'Je jacht moet naar de werf.',cash:-100},
  {text:'Boete voor een vergeten vergunning.',cash:-150},
  {text:'Je bent jarig! Iedereen geeft je $25.',each:25},
  {text:'Onderhoud: $40 per bouwniveau.',repair:40},
  {text:'Neem een taxi naar Start.',to:0},
  {text:'Fraude ontdekt. Ga naar de cel.',to:14,jail:true},
  {text:'Meewind: ga drie vakken vooruit.',step:3},
  {text:'Iets vergeten: ga twee vakken terug.',step:-2}
];

module.exports={BOARD,GROUPS,CARDS,MAX_LEVEL,rentTable};
