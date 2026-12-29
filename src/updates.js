'use strict';

const { version: APP_VERSION } = require('../package.json');
const authDb = require('./db');

const INITIAL_BASELINE_VERSION = '1.11.1';
const BASELINE_MIGRATION_KEY = 'v1.11.1-update-popup-baseline';

const RELEASES = [
  {
    version:'1.8.0',
    features:[
      'Thema’s en skins toegevoegd, inclusief de oranje Pluto-preview.'
    ]
  },
  {
    version:'1.8.1',
    features:[
      'Geluid en thema samengebracht in één instellingenpopup.'
    ]
  },
  {
    version:'1.8.2',
    improvements:[
      'Leaderboard en recente matchgeschiedenis overzichtelijker gemaakt.'
    ]
  },
  {
    version:'1.8.3',
    features:[
      'Games kunnen op aantal spelers gefilterd worden.'
    ],
    improvements:[
      'Games worden alfabetisch gesorteerd op hun zichtbare naam.'
    ]
  },
  {
    version:'1.9.0',
    games:[
      '7 Wonders Duel'
    ]
  },
  {
    version:'1.10.0',
    games:[
      'Kingdomino'
    ]
  },
  {
    version:'1.11.0',
    games:[
      'Cascadia'
    ]
  },
  {
    version:'1.11.1',
    features:[
      'Een compacte updatepopup toont voortaan alleen wat nieuw is sinds je vorige bezoek.'
    ]
  },
  {
    version:'1.11.2',
    improvements:[
      'De spelersfilter blokkeert Home, knoppen en mobiele layout niet langer.'
    ]
  },
  {
    version:'1.11.3',
    features:[
      'Het afgewerkte Light theme is voortaan standaard; Classic blijft beschikbaar via Instellingen.'
    ],
    improvements:[
      'Lobby\'s en games gebruiken een lichte, schermvullende layout met betere contrasten.',
      'De mobiele header, ondernavigatie en profieltabellen benutten kleine schermen beter.'
    ]
  },
  {
    version:'1.11.4',
    improvements:[
      'Carcassonne landbouwer-plaatsing verbeterd.'
    ]
  },
  {
    version:'1.11.9',
    features:[
      'Actieve games hebben op mobiel een compacte oranje gameheader en een visuele bevestiging bij het verlaten.',
      'Lopende games kunnen prominent via Doorgaan met spelen worden hervat.'
    ],
    improvements:[
      'Recent, profielen en leaderboards zijn compacter en beter bruikbaar op kleine schermen.',
      'De mobiele loginflow, safe areas en touch-targets zijn verbeterd.'
    ]
  },
  {
    version:'1.11.10',
    features:[
      'Carcassonne kan in de lobby met 72, 36 of 18 tegels worden gestart.',
      'Wachtende Carcassonne-spelers zien eerder hun verwachte volgende tegel en hoeveel spelers nog voor hen komen.'
    ],
    improvements:[
      'De oranje Home-banner heeft een subtiele planeet-, ringen- en sterrenachtergrond.'
    ]
  },
  {
    version:'1.11.11',
    features:[
      'De Carcassonne-host kan het aantal burgers per speler instellen van 1 tot 12, met 7 als standaard.'
    ],
    improvements:[
      'Game-lobby’s gebruiken dezelfde compacte oranje ruimtebanner als Home.'
    ]
  },
  {
    version:'1.11.12',
    improvements:[
      'De lobby gebruikt overal game en games in plaats van room en rooms.'
    ]
  },
  {
    version:'1.11.13',
    improvements:[
      'Games blijven in browser en tablet binnen een passende, gecentreerde breedte zonder de mobiele layout te wijzigen.'
    ]
  },
  {
    version:'1.11.14',
    features:[
      'Age of Civilization ondersteunt nu 2 tot 7 spelers, unieke leiders en gevechten in een kring.'
    ],
    improvements:[
      'Age of Civilization heeft vernieuwde vaste gebouwen, gebeurtenissen, upgradeprijzen, kaartinformatie en een lichtere spelweergave.'
    ]
  },
  {
    version:'1.12.0',
    games:['Isle of Skye','The Deep Bleu C','CycClub'],
    features:[
      'CycClub bewaart de wielerploeg van ingelogde spelers en heeft een eigen clubleaderboard.'
    ]
  },
  {
    version:'1.12.1',
    improvements:[
      'De mobiele gameheader is strakker uitgelijnd, spelersaantallen blijven op één regel en Instellingen toont de huidige versie.'
    ]
  },
  {
    version:'1.12.2',
    improvements:[
      'Age of Civilization past op één vast scherm en gebruikt verzorgde kaart- en upgradepopups met compacte statverschillen.'
    ]
  },
  {
    version:'1.12.3',
    features:[
      'Games kunnen alfabetisch of volgens je persoonlijke speelgeschiedenis worden gesorteerd.'
    ],
    improvements:[
      '7 Wonders Duel, Hartenjagen en Hofslag gebruiken compactere vaste spelweergaves met duidelijkere kaarten, spelers en scores.'
    ]
  },
  {
    version:'1.12.4',
    improvements:[
      'De gedeelde Light-header is compacter en de mobiele ondernavigatie is ruimer, scherper en beter leesbaar met een vernieuwde instellingenknop.'
    ]
  },
  {
    version:'1.12.5',
    features:[
      'Verlaten games blijven tijdelijk hervatbaar en kunnen via een kruisje op de kaart Doorgaan met spelen definitief worden gesloten.'
    ],
    improvements:[
      'De automatisch verversende lobby heeft geen overbodige knop Vernieuwen meer.'
    ]
  },
  {
    version:'1.13.0',
    features:[
      'Je kunt je echte, unieke accountnaam voortaan veilig wijzigen vanuit je profiel.',
      'De Minigolf Map editor staat voortaan in de spellobby.'
    ],
    improvements:[
      'Ingelogde spelers zien bij refresh geen login-scherm meer tijdens de sessiecheck.',
      'Tablet- en desktopweergaves zijn in Pluto en alle games compacter, evenwichtiger en beter gecentreerd.',
      'Presidenten verdeelt Jouw kaarten responsief over meerdere rijen zonder horizontale scroll.'
    ]
  },
  {
    version:'1.13.2',
    improvements:[
      'Age of Civilization wacht voortaan op jouw keuze: de verborgen timeout van 40 seconden is verwijderd.'
    ]
  },
  {
    version:'1.13.3',
    features:[
      'De host kan elke andere speler uit de lobby verwijderen, ook online en offline humans.',
      'Na afloop kun je met dezelfde spelers terug naar de lobby om instellingen aan te passen.',
      'Tijdens actieve games blijft je scherm wakker waar je toestel dit ondersteunt.'
    ],
    improvements:[
      'Andere beurten en NPC-acties gaan door wanneer een speler offline is; menselijke keuzes blijven wachten.',
      'Na 15 seconden offline neemt een verbonden speler het hostbeheer over.',
      'Het kruisje bij Doorgaan met spelen verwijdert jouw hervatkaart; de game sluit zodra de laatste human dit doet.'
    ]
  },
  {
    version:'1.14.0',
    features:[
      'De kaart van The Deep Bleu C is omgezet naar een hexagonaal tegelraster met meer rivieren, meren en een grotere binnenzee.',
      'Aquarium-Museum, Handelsmarkt en Hall of Fame zijn nu speelbaar met upgrades, sets-bonussen en een leaderboard.',
      'CycClub heeft een nieuw koersmodel: elke rit bestaat uit 8 segmenten met dobbelstenen plus ploegbonussen (net als bij D&D) — pech, een val, een opportuniteit of een topdag, met een segment-voor-segment logboek in het resultaatscherm.',
      'CycClub is herwerkt met de 10 grootste WorldTour-ploegen van het 2026-seizoen en hun actuele renners in plaats van willekeurig gegenereerde namen. De Koerskalender is beperkt tot monumenten, Vlaamse klassiekers, grote ritten en de 3 grote rondes.',
      'CycClub: Fietsen & Materiaal, Voeding & Supplementen, Trainers & Analyse en de Medische Staf hebben nu elk hun eigen concrete effect — snelheid en pechkans, duurvermogen en vermoeidheid, de 3 beste statistieken per renner, en blessuretijd en ziektekans.',
      'CycClub-ritten zijn nu zelf speelbaar: rol per segment de dobbelsteen en zie je ploeg vooruitgaan op een grafiek van het rittenprofiel. Kies elk segment om je verworven multiplier toe te passen of op te sparen voor het volgende segment (+12,5% per keer sparen), waarna de vertrouwde uitslag volgt. Alle ploegen rijden elk segment gelijktijdig en gaan pas samen naar het volgende segment zodra iedereen zijn worp heeft bevestigd.',
      'The Deep Bleu C heeft nu 80 vissoorten verdeeld over 8 sets van elk 10 vissen (2 per watersoort), elk met een eigen thema. Een set voltooien geeft naast de geldbonus en verkoopprijsbonus nu ook een gratis niveau voor hengel, aas of boot.',
      'Age of Civilization heeft een 8ste leider, King Harald Hardrada, die bij elke aanvalsgolf goud plundert van de speler die hij aanvalt.'
    ],
    improvements:[
      'Een minimap toont altijd je positie op de wereldkaart.',
      'Ingelogde spelers behouden voortaan hun geld, vangst en uitrusting tussen spelsessies.',
      'CycClub toont je ploeg nu als een overzichtstabel (naam, leeftijd, specialisme, eigenschappen, status, kostprijs, vermoeidheid en verkoopoptie) — je hele team in één oogopslag. Maximum 10 renners per ploeg.',
      'CycClub: de upgrade-status staat compact bovenaan, en Shop, Scoutingmarkt en Koerskalender openen voortaan als aparte tabs naast de Ploeg.',
      'CycClub: Shop & Upgrades staat in een 2×2-veld met een voortgangsbalk en de bonustekst per niveau, zodat het op één scherm past.',
      'CycClub: de Scoutingmarkt toont voortaan 10 renners tegelijk met filters op statistiek en kostprijs.',
      'CycClub: de Koerskalender onderscheidt nu monumenten, Vlaamse klassiekers, grote ritten en grote rondes, en het prijzengeld stijgt mee met de moeilijkheidsgraad van de rit.',
      'CycClub: je start voortaan met €100.000 budget en een lege ploeg — alle renners koop je zelf via de Scoutingmarkt.',
      'CycClub heeft nu een "Opnieuw beginnen"-knop waarmee je (na bevestiging) je volledige voortgang definitief kan wissen.',
      'CycClub: de 7 statistiekvakken bovenaan zijn samengevoegd tot één compacte, smalle balk, in één oogopslag.',
      'CycClub: de Scoutingmarkt staat nu ook in tabelvorm en vult zichzelf altijd meteen aan met een nieuwe renner.',
      'CycClub: de tabellen "Ploeg" en "Scoutingmarkt" zijn versmald (5 resp. 4 kolommen, 3 rijen per renner) zodat ze ook op mobiel goed passen, en de Scoutingmarkt heeft nu een ververs-knop.',
      'CycClub: rennerstatistieken zijn nu individueel afgestemd op hun echte specialiteiten (in lijn met ProCyclingStats), met een veel groter statistiek- en prijsbereik.',
      'The Deep Bleu C: het speelveld vult nu het volledige zichtbare veld zonder blauwe rand, met een reliëfachtige achtergrond van gebergte en bebossing die meer op Europa lijkt (ook op de minimap), naadloos aansluitende hexagontegels met een vagere omranding, en een speelfiguur dat nu een vis in vogelvluchtperspectief met hengellijn is.',
      'The Deep Bleu C: de kaart volgt nu een echte Europese kustlijn (Iberisch Schiereiland, Italië/Balkan, Oostzee, Zwarte Zee, Britse eilanden) met meer bos en deels onbegaanbare bergpieken, en alles past voortaan op één scherm — de 4 gebouwknoppen staan naast de kaart onder de minimap, vissen verschijnt als pop-up, en Vishandel/Aquarium/Handelsmarkt/Hall of Fame openen als apart scherm met een terugknop.',
      'De Vishandel toont nu de verkoopprijs per vis en laat je met selectievakjes precies kiezen welke vis(sen) je verkoopt — "Verkoop alles" blijft ook gewoon beschikbaar.',
      'Age of Civilization: het upgraden van een gebouw in je stad vermenigvuldigt de stat nu met x1.5 per niveau, waardoor upgraden duidelijk voordeliger is dan een nieuw gebouw kopen.',
      'Age of Civilization: Observatorium, Grote Tempel en Academie geven nu elk een gerichte bonus per gebeurtenis — Wetenschap → Attack, Cultuur → Goud, Religie → Defence — die met 10% per tijdperk groeit, tot +70% in tijdperk 7.',
      'Age of Civilization: de bevestigingspopup bij een vaste-gebouw-gebeurtenis toont voortaan het exacte bonuspercentage voor de betrokken stat.'
    ]
  },
  {
    version:'1.14.1',
    improvements:[
      'Age of Civilization: een gebouw in je stad upgraden geeft nu altijd minstens +2 op de stat per niveau, ook als x1.5 van een lage basiswaarde minder zou opleveren.',
      'Age of Civilization: de gebeurtenis van een vast gebouw (Observatorium, Grote Tempel, Academie) kan nog maar één keer per spel ontketend worden — daarna is dat gebouw volledig geüpgraded.'
    ]
  },
  {
    version:'1.14.2',
    improvements:[
      'The Deep Bleu C: de vangst-pop-up is groter en toont de vissoort nu als apart, groot symbool boven de tekst, zodat naam en gewicht niet meer over elkaar heen kunnen vallen.'
    ]
  },
  {
    version:'1.14.3',
    improvements:[
      'The Deep Bleu C: arctisch ijswater (de lichtblauwe tegels in het noorden) telde geen watersoort en was daardoor onbevisbaar — het hoort nu bij de Atlantische watersoort, zodat je in elke blauwe tegel kunt vissen.'
    ]
  },
  {
    version:'1.14.4',
    improvements:[
      'Age of Civilization: Observatorium, Grote Tempel en Academie geven hun bonus nu meteen zodra je ze aanduidt, in plaats van pas na een derde upgrade-stap. Elk vast gebouw kan nog steeds maar één keer per spel aangeduid worden.'
    ]
  },
  {
    version:'1.14.5',
    improvements:[
      'Age of Civilization: de bonus van een vast gebouw (Observatorium, Grote Tempel, Academie) is nu Tijdperk × 10% van je huidige stat, als eenmalige, permanente optelling — 10 Inkomen wordt bijvoorbeeld 14 Inkomen bij het ontketenen in Tijdperk 4, en latere uitbreidingen vermenigvuldigen die bonus niet opnieuw mee.',
      'Age of Civilization: Cleopatra duidt Religie en Cultuur voortaan gratis aan, in plaats van dat deze al bij spelstart nutteloos op 0 vuren.'
    ]
  },
  {
    version:'1.15.0',
    features:[
      'The Deep Bleu C is nu speelbaar met 1 tot 4 spelers in dezelfde wereld — nodig vrienden uit via de gamecode om samen te verkennen en te vissen.',
      'The Deep Bleu C: een nieuwe knop Ruilen laat je vis en geld ruilen met medespelers — kies wat jij aanbiedt en wat je vraagt, en de andere speler accepteert of weigert het voorstel.'
    ],
    improvements:[
      'The Deep Bleu C: andere spelers zijn zichtbaar op de kaart als gekleurde vis met naamlabel, met een hengelicoontje boven wie aan het vissen is.',
      'The Deep Bleu C: de spelerslijst bovenaan toont voortaan iedereen in de wereld met hun geld en aantal ontdekte soorten.'
    ]
  },
  {
    version:'1.15.2',
    improvements:[
      'The Deep Bleu C toont een groter zichtbaar speelveld zonder de hexagonen uit te rekken, en heeft een aparte knop voor een volledige wereldkaart.'
    ]
  },
  {
    version:'1.15.1',
    improvements:[
      'CycClub: het gelijktijdige segment-systeem tijdens een rit is gerepareerd — de segmentvoortgang werd voorheen onterecht per speler bijgehouden in plaats van gedeeld voor de hele rit, waardoor de rit niet correct verder ging zodra iedereen bevestigd had.'
    ]
  },
  {
    version:'1.16.0',
    features:[
      'CycClub: Tour de France, Giro d’Italia en Vuelta a España zijn nu volwaardige Grote Rondes van 21 ritten na elkaar, elk met de bestaande 8-segmenten dobbelstenenrit — ze vervangen de losse Tour-, Giro- en Vuelta-ritten op de koerskalender.'
    ],
    improvements:[
      'CycClub: na elke rit van een Grote Ronde toont het ritresultaat meteen de tussenstand van het eindklassement, met een knop om direct de volgende rit te starten.',
      'CycClub: de erelijst houdt Grote Ronde-eindzeges nu apart bij van individuele ritzeges.'
    ]
  },
  {
    version:'1.18.0',
    features:[
      'The Deep Bleu C: nieuwe Haven met bootjes in de Middellandse Zee — koop een boot om het water op te varen, en hak hout of delf steen naast bomen en bergpieken met bijl en houweel, net als vissen. Nieuwe Houthakkerij en Steengroeve naast het Aquarium-Museum, elk met vijf sets van 10 soorten.',
      'The Deep Bleu C: nieuwe vaardigheden-skilltree — Vissen, Houthakken, Delven, Verzamelen en Handelen gaan van niveau 1 tot 99. Je verdient xp bij elke vangst, kap, delving, nieuwe ontdekking en voltooide ruil.'
    ],
    improvements:[
      'The Deep Bleu C: de hex-tegels zijn twee keer zo groot, met kleur en reliëf (bomen, rotsen, heuvels, water) in Pokémon-achtige stijl.',
      'The Deep Bleu C: je speler is nu een 2D-chibi visser die alleen een hengel, bijl of houweel in de hand heeft tijdens de bijhorende actie.'
    ]
  },
  {
    version:'1.18.1',
    improvements:[
      'NPC\'s krijgen voortaan een willekeurige echte voornaam die gedurende de lobby en het spel behouden blijft.'
    ]
  },
  {
    version:'1.18.2',
    improvements:[
      'Niet-hosts kunnen na een multiplayerresultaat kiezen om in de game te blijven voor een rematch, of die meteen te verlaten.',
      'Leaderboards tonen voortaan ook het aantal gelijkspelen, zonder extra breedte op mobiel.'
    ]
  },
  {
    version:'1.18.3',
    improvements:[
      'Bestaande gelijkspelgeschiedenis wordt automatisch meegenomen in de draw-statistieken.'
    ]
  },
  {
    version:'1.18.4',
    improvements:[
      'Isle of Skye-tegels zijn veel groter en tonen weide, berg en water als duidelijke gekleurde vakken met een centraal symbool voor wegen, whisky, schapen, vee en schepen.',
      'Isle of Skye toont een vaste legenda van alle terrein- en tegelsymbolen, en je kasteel is meteen herkenbaar op elk eiland.'
    ]
  },
  {
    version:'1.18.5',
    improvements:[
      'Age of Civilization toont totale Attack en Defence weer permanent bij je andere statistieken.'
    ]
  },
  {
    version:'1.19.0',
    features:[
      'Age of Civilization heeft nu een Deathmatch-modus: speel na tijdperk 7 door met late-game content tot er maximaal één toren overblijft.',
      'Age of Civilization toont een volledig aanvalsoverzicht en duidelijkere statinformatie in kaart-, upgrade- en spelerpopups.'
    ]
  },
  {
    version:'1.18.6',
    games:['Ragnarok'],
    features:[
      'Ragnarok: verover in realtime een gedeelde hexkaart met je vikingclan, bouw je gebied uit en overleef het oordeel der goden.'
    ]
  },
  {
    version:'1.20.0',
    features:[
      'The Deep Bleu C heeft een nieuwe art direction: een "deep water, warm land"-kleurenpalet, een RPG-avonturier met kap en cape als speelfiguur, en een schermvullende kaart met zwevende actieknoppen in plaats van een vaste zijbalk.'
    ],
    improvements:[
      'The Deep Bleu C: een geopend paneel (Vishandel, Aquarium, Vaardigheden, ...) schuift nu als een sheet over de kaart heen in plaats van het scherm te vervangen.'
    ]
  },
  {
    version:'1.21.0',
    games:['Bakkermans Jones'],
    features:[
      'Bakkermans Jones: draai een vroege bakkersdienst — bak van 03:00 tot 07:00, bedien klanten en lever bestellingen en een dagelijks evenement tot de winkel om 12:00 sluit, en overleef willekeurige tegenslagen zoals een kapotte koeling of stroomstoring.'
    ]
  },
  {
    version:'1.21.1',
    features:[
      'Solitaire heeft nu een zichtbare knop om meteen met een vers spel opnieuw te beginnen.',
      'Het Solitaire-leaderboard toont voortaan de beste zetten en snelste voltooiing zonder overbodige gelijkspelkolom.'
    ],
    improvements:[
      'Hartenjagen spreidt resterende handkaarten steeds ruimer en houdt alle vier spelers zichtbaar.',
      'Age of Civilization houdt het actieve spel vast, maakt het eindscherm bereikbaar en toont daar goud, aanval, verdediging en inkomen.',
      'Ragnarok-rivieren worden correct als gelaagde lijnen getekend en de lichte UI is rustiger en consistenter.',
      'CycClub is leesbaar in het lichte thema; 7 Wonders Duel toont kaarteffecten mobiel en noemt ieder tijdperk consequent Tijdperk.'
    ]
  },
  {
    version:'1.21.2',
    improvements:[
      'Age of Civilization heeft een nieuwe alchemistenatelier-interface met walnoothout, perkament, messing accenten en consistente gegraveerde iconen, compact en schermvullend op ieder formaat.'
    ]
  },
  {
    version:'1.22.0',
    features:[
      'The Deep Bleu C: gezondheid, energie en pantser — jaag op wilde dieren en eet de buit op voor energie; een mislukte jacht kost gezondheid (verminderd door pantser).',
      'The Deep Bleu C: de Inventaris heeft een gear-screen en de Marktplaats verkoopt nu ook kleding, wapens en schilden.'
    ],
    improvements:[
      'The Deep Bleu C: de kaart is nu één eiland vol meren, volledig omringd door zee en oceaan, met een wereldrand-waterval die in het niets stort.'
    ]
  },
  {
    version:'1.22.1',
    improvements:[
      'De gamecontainer is op mobiel, tablet en desktop zelf de schermvullende, randloze ondergrond; terugknop, gametitel en spelmenu liggen voortaan in deze game-oppervlakte.',
      'Age of Civilization toont geen dubbele titel meer, houdt de tijdperk- en beurtstatus op één regel en maakt de spelerskaarten tijdens de leiderskeuze weer duidelijk leesbaar.'
    ]
  },
  {
    version:'1.22.2',
    improvements:[
      'The Deep Bleu C toont het hexraster niet langer zichtbaar op de kaart: elk tegeltype heeft één platte kleur zonder tegelrand, zodat aangrenzende tegels van hetzelfde type naadloos in elkaar overlopen tot doorlopend terrein.'
    ]
  },
  {
    version:'1.22.3',
    improvements:[
      'Alle games gebruiken nu een schermvullende gameshell met een transparante gedeelde header, een knopvormige titelbubbel, veilige ruimte voor spelinhoud en zonder dubbele interne gametitels.'
    ]
  },
  {
    version:'1.22.4',
    improvements:[
      'De buitenste fullscreen-gamesurface loopt nu zonder afgeronde hoeken door tot aan de schermranden.'
    ]
  },
  {
    version:"1.22.5",
    improvements:[
      "Age of Civilization toont heldenportretten en aanklikbare spelerskaarten; Pluto-releases kunnen voortaan lokaal veilig worden gepubliceerd."
    ]
  },
  {
    version:"1.22.6",
    improvements:[
      "Releases kunnen starten met niet-gecommitteerd werk"
    ]
  },
  {
    version:"1.22.7",
    improvements:[
      "Grotere gebouwiconen in Age of Civilization-pop-ups"
    ]
  },
  {
    version:"1.23.0",
    features:[
      "The Big Blue C (voorheen The Deep Bleu C): de jacht op wild gebruikt nu een dobbelsteen-gevecht (aanvallen, verdedigen, eten, vluchten) in plaats van een tijdvenster.",
      "The Big Blue C: nieuw kooksysteem — een Kampvuur roostert vlees gratis, een Kookvuur bereidt gerechten met een tijdelijke buff.",
      "The Big Blue C: combat-gear heeft nu slijtage en kan gerepareerd worden; je kunt een aanlegsteiger bouwen vanuit de Inventaris."
    ],
    improvements:[
      "The Big Blue C: volledig nieuwe visuele stijl met een licht, zongebleekt Noords palet — het water wordt donkerder naarmate de zone zwaarder is (Ondiep, Kelpwouden, Wadzee, Rifzee).",
      "The Big Blue C: een versnelde dag/nacht-cyclus ontgrendelt nachtsoorten bij het vissen en jagen."
    ]
  },
  {
    version:"1.23.1",
    improvements:[
      "Age of Civ icons gefixt"
    ]
  },
  {
    version:"1.23.2",
    improvements:[
      "The Big Blue C gebruikt nu een schermvullende kaart met de gamebanner als overlay en zonder dubbele statusregel."
    ]
  },
  {
    version:"1.23.3",
    features:[
      "The Big Blue C: de Winkel verkoopt nu een Energiedrank en een Gezondheidsdrank die je energie of gezondheid meteen aanvullen."
    ],
    improvements:[
      "The Big Blue C: gebouwen zijn nu echte kleine illustraties (muur, dak, deur, uithangbord) in plaats van een icoon in een kader; Hall of Fame is een obelisk, havens en aanlegsteigers zijn een dokplateau op palen.",
      "The Big Blue C: alle actieknoppen staan nu samen in één rail aan de rechterkant."
    ]
  },
  {
    version:"1.24.0",
    improvements:[
      "The Blue is een nieuwe game: spoel aan op een eigen eiland, vis met hengel en geluk, hak hout en delf erts, vecht in een dobbelgevecht tegen wild zwijn en wolf, kook je vangst voor energie en tijdelijke buffs, bouw en repareer gereedschap met slijtage, en vul een codex terwijl dag overgaat in nacht."
    ]
  },
  {
    version:"1.24.1",
    improvements:[
      "The Big Blue C: knoppenbalk toont enkel losse knoppen zonder kaderpaneel, kaart licht uitgezoomd voor meer overzicht."
    ]
  },
  {
    version:"1.24.2",
    improvements:[
      "Splits games"
    ]
  },
  {
    version:'1.25.0',
    features:[
      'CycClub: een nieuw tabblad Tactieken laat je permanente tactiekkaarten kopen (Treintje rijden, Kasseienspecialist, Hinderlaag in de klim, Aero-opstelling, Bewaakte sprint, Alles-of-niets). Voor elke rit kies je uit maximaal drie kaarten uit je bezit om eenmalig in te zetten — past de tactiek bij het terrein van de rit, dan krijgen je renners een multiplier op hun segmentbonus.'
    ]
  },
  {
    version:'1.25.1',
    improvements:[
      'CycClub: het ritprofiel tijdens het rijden is herwerkt in de stijl van een echt wielerprofiel, met een gekleurde vulling naar stijgingspercentage, een hoogte-as, kilometermarkeringen, een start- en finishvlag en gecategoriseerde beklimmingen.'
    ]
  },
  {
    version:'1.26.0',
    games:[
      'Elements Arena'
    ],
    features:[
      'Elements Arena: mik Fire, Water, Earth en Air de ronde arena in, counter vijandige stenen en scoor in twee ends door de waardevolste ringen en de Nexus te claimen.'
    ]
  },
  {
    version:"1.27.0",
    improvements:[
      "Add Elements and hide it"
    ]
  },
  {
    version:'1.28.0',
    games:['Lutro'],
    features:[
      'CycClub: elke renner in je opstelling kiest nu elk segment zelf een tactiek — Herstel, Volg, Kop, Val aan of Bidons — die een eigen effect heeft op zijn multiplier en vermoeidheid, plus een individuele vermoeidheidsmeter en twee energiegels per rit.',
      'CycClub: Grote Rondes bouwen nu vijf volwaardige klassementen op — Algemeen (tijd), Punten/Groen, Bergen/Bolletjes, Jongeren/Wit en Ploegen — elk met een eigen tabblad tijdens de rit en in de ritresultaten.',
      'Lutro: leid Rivendell, Erebor, Barad-dûr of Minas Tirith over een isometrische Midden-aarde-kaart in deze realtime mix van Mens-erger-je-niet, lane battler en tower defense — rol de dobbelsteen om troepen in te zetten en te verplaatsen, en beleger de kastelen van je rivalen tot de Belegeringsplaats.'
    ],
    improvements:[
      'CycClub: elk segment heeft nu een eigen terrein (vlak, heuvels, berg, kasseien of tijdrit) dat een rol-gebonden bonus of malus geeft aan klimmers, sprinters en allrounders; de permanente tactiekkaarten en het aparte tabblad Tactieken zijn hiermee vervangen.'
    ]
  },
  {
    version:"1.28.1",
    improvements:[
      "Cycclub dropdown fix"
    ]
  },
  {
    version:"1.28.2",
    improvements:[
      "Cycclub fix"
    ]
  },
  {
    version:"1.28.3",
    improvements:[
      "cycclub fix full"
    ]
  },
  {
    version:"1.28.4",
    improvements:[
      "cycclub seconden"
    ]
  },
  {
    version:'1.28.5',
    improvements:[
      'Leaderboards tonen nu relevante statistieken per game: CycClub zonder gelijkspel en met ruimere geldkolommen, en The Big Blue C gerangschikt op ontdekte soorten zonder die als algemene wins te tellen.'
    ]
  },
  {
    version:"1.28.6",
    improvements:[
      "cycclub redesign"
    ]
  },
  {
    version:"1.28.7",
    improvements:[
      "Age of Civilization: Napoleon vervangt Einstein met vanaf beurt 1 +10 procentpunten bonus op vaste gebouwen en de zeven tijdperken krijgen historische Nederlandse namen. Kaarten en gebouwen tonen grotere afbeeldingen en tekst; geldeenheden gebruiken een hoofdletter G."
    ]
  },
  {
    version:"1.28.8",
    improvements:[
      "cycclub banner weg"
    ]
  },
  {
    version:"1.28.9",
    improvements:[
      "cycclub npc riders en prijzen"
    ]
  },
  {
    version:"1.28.10",
    improvements:[
      "cycclub npc riders en prijzen"
    ]
  },
  {
    version:"1.28.11",
    games:[
      "The Big Blue C heeft nu een volledige Catch → Cook → Create-speellus met een bestuurbare kano, persoonlijke grondstoffen, een uitbreidbare bootbasis, Bijl II-progressie en het nieuwe Kelp-eiland Wierlicht."
    ],
    improvements:[
      "Bootstations, tooltier, vaardigheden, persoonlijke nodes, materialen en ontdekkingen blijven bewaard tussen speelsessies."
    ]
  },
  {
    version:"1.28.12",
    improvements:[
      "golf fullscreen"
    ]
  },
  {
    version:"1.28.13",
    improvements:[
      "golf fix"
    ]
  },
  {
    version:"1.28.14",
    improvements:[
      "error fix"
    ]
  },
  {
    version:"1.28.15",
    improvements:[
      "update lutro"
    ]
  },
  {
    version:"1.28.16",
    improvements:[
      "golf update"
    ]
  },
  {
    version:"1.28.17",
    improvements:[
      "De acht Lutro-aanvalsvakken staan nu op de twee routevakken direct langs ieder kasteel."
    ]
  },
  {
    version:"1.28.18",
    improvements:[
      "Lutro-troepen bewegen niet langer automatisch: alleen de gekozen troep gebruikt de worp plus zijn eigen bewegingsbonus, terwijl de coinbeloning gelijk blijft."
    ]
  },
  {
    version:"1.28.19",
    improvements:[
      "update lutro"
    ]
  },
  {
    version:"1.28.20",
    improvements:[
      "update visuals"
    ]
  },
  {
    version:"1.28.21",
    improvements:[
      "Civilization-iconen opgeschoond"
    ]
  },
  {
    version:"1.28.22",
    improvements:[
      "The Big Blue C Hall of Fame toont nu Total level in een volledig responsieve tabel."
    ]
  },
  {
    version:"1.28.23",
    improvements:[
      "deep c leaderboards"
    ]
  },
  {
    version:"1.28.24",
    improvements:[
      "civ bouwvelden grootte gefixt"
    ]
  },
  {
    version:"1.28.25",
    improvements:[
      "bakkermans leaderboard gefixt"
    ]
  },
  {
    version:"1.28.26",
    improvements:[
      "iets minder witruimte"
    ]
  },
  {
    version:"1.29.0",
    features:[
      "The Big Blue C: acht koopbare skins (€200) veranderen het uiterlijk van je personage. Kopen bij Inventaris > Uitrusting > Te koop, dragen bij Hero.",
      "The Big Blue C: tien dorpsbewoners lopen rond het dorp. Tik ze aan om te praten.",
      "The Big Blue C: elke dorpsbewoner geeft een opdracht met eigen doelen. Je voortgang loopt vanzelf mee en blijft bewaard; inleveren levert geld en xp op."
    ],
    improvements:[
      "The Big Blue C: Inventaris en Marktplaats zijn één scherm geworden — verkopen zit nu bij Bezittingen, kopen bij Uitrusting > Te koop, en ruilen bij Bouwen & Handelen.",
      "The Big Blue C: Hall of Fame heet nu Hero en toont je avatar, je stats, een vaardighedentabel en de ranglijst. Het aparte Vaardigheden-scherm is daarin opgegaan.",
      "The Big Blue C: de kaart heeft echt hoogteverschil tussen water, land, heuvels en bergpieken, en een grotere boot.",
      "The Big Blue C: scrollen in een paneel springt niet meer terug naar boven."
    ]
  },
  {
    version:"1.30.0",
    features:[
      "CycClub: tien nieuwe rittenkoersen van 5 tot 8 ritten — Parijs-Nice, Tirreno-Adriatico, Ronde van Catalonië, Ronde van het Baskenland, Ronde van Romandië, Critérium du Dauphiné, Ronde van Zwitserland, Ronde van Polen, Renewi Tour en Ronde van Groot-Brittannië.",
      "CycClub: rittenkoersen rijden met dezelfde vijf klassementen als een Grote Ronde en tellen apart mee op je erelijst."
    ],
    improvements:[
      "CycClub: nieuw rittype Kasseirit, onder meer in de Renewi Tour.",
      "CycClub: elke rittenkoers heeft een eigen deelnemersveld dat past bij het parcours.",
      "Lutro: twee eigen troepen kunnen niet meer op hetzelfde vak staan; je startvak moet vrij zijn om een troep in te zetten. Alleen in het midden komen je eigen troepen samen.",
      "The Big Blue C: de dorpsbewoners staan nu op post bij hun eigen gebouw in plaats van rond te lopen — dat maakt de kaart een stuk rustiger."
    ]
  },
  {
    version:"1.30.1",
    improvements:[
      "update deep blue - lutro - cycclub"
    ]
  },
  {
    version:"1.30.2",
    improvements:[
      "update deep blue - lutro - cycclub"
    ]
  },
  {
    version:"1.31.0",
    features:[
      "CycClub: nieuw tabblad Erelijst vergelijkt alle spelers op koerszeges en verdiende truien.",
      "CycClub: per koers zie je wie hem hoe vaak won; bij meerdaagse koersen telt de winnaar van het eindklassement.",
      "CycClub: wie een klassement wint op het eind van een Rittenkoers of Grote Ronde, verdient de bijhorende trui (Geel, Groen, Bolletjes, Wit of Ploegen)."
    ]
  },
  {
    version:"1.31.1",
    improvements:[
      "cycclub leaderboard"
    ]
  },
  {
    version:"1.31.2",
    improvements:[
      "kleine leaderboard fixes"
    ]
  },
  {
    version:"1.31.3",
    improvements:[
      "deep c: klikken op een boom/berg/dier laat je nu er naartoe lopen in plaats van erop. Dit gebeurt niet bij lege hexes of water."
    ]
  },
  {
    version:"1.31.4",
    improvements:[
      "lutro update"
    ]
  },
  {
    version:"1.32.0",
    games:[
      "De Slag om Waas"
    ],
    features:[
      "De Slag om Waas: interactief bord met 45 provincies, vier facties rond het neutrale Sint-Niklaas, hoofdwegen, de Moervaart en de Schelde."
    ]
  },
  {
    version:"1.33.0",
    games:[
      "Kasteel Strijd"
    ],
    features:[
      "Kasteel Strijd: solo castle-defense door zeven tijdperken, met upgrades, vier vaardigheden en een eigen leaderboard voor overlevingstijd en hoogste tijdperk."
    ]
  },
  {
    version:"1.34.0",
    games:[
      "Gravity"
    ],
    features:[
      "Kasteel Strijd is nu 1-tegen-1: speel tegen een andere speler of een NPC op een gedeeld slagveld.",
      "De Slag om Waas heet voortaan Total Waas en kreeg een volwaardige bordspelkaart met biomes, gloeiende grenzen, de Schelde en vector-iconen."
    ]
  },
  {
    version:"1.35.0",
    features:[
      "Kasteel Strijd heet nu Castle Defense: koop en train infanterie, schutters en zware eenheden (steen-papier-schaar), bouw torens en evolueer met XP uit gevechten.",
      "Castle Defense: zeven getekende tijdperken van Prehistorie tot Huidige Tijd, elk met een eigen landschap, basis, toren, troepen en ultieme aanval."
    ],
    improvements:[
      "Castle Defense: held, werkers aan een mijn in het veld, drie torentypes (nabij, ver, banier), zichtbare muren en grachten, en schutters die achteraan blijven schieten.",
      "Castle Defense: de NPC spaart voor torens en economie, zet werkers en een held in en countert jouw troepensamenstelling.",
      "Castle Defense op mobiel: inklapbare secties, compactere knoppen en een groter, horizontaal scrollbaar slagveld (liggend spelen aanbevolen)."
    ]
  },
  {
    version:"1.35.1",
    improvements:[
      "Total Waas - Castle Def"
    ]
  },
  {
    version:"1.35.2",
    improvements:[
      "Total Waas - Castle Def"
    ]
  },
  {
    version:"1.35.3",
    improvements:[
      "Total Waas - Castle Def"
    ]
  },
  {
    version:"1.36.0",
    improvements:[
      "Total Waas: compacte actietabs, legerfiguren op het bord, zichtbare gebouwen met hoofdstadsgebonden upgrades en een privé-economie."
    ]
  },
  {
    version:"1.37.0",
    improvements:[
      "Iedere speler kiest in de Total Waas-lobby zelf een unieke factie; NPC's en spelers zonder keuze krijgen automatisch een vrije factie.",
      "Total Waas gebruikt Risk-dobbelgevechten met kasteelbonussen, inzetbare overwinningskaarten en duidelijke hoofdstadsevolutie."
    ]
  },
  {
    version:"1.37.1",
    improvements:[
      "Lokereeeeuuh"
    ]
  },
  {
    version:"1.37.2",
    improvements:[
      "Castle Defense: levendigere troepen met natuurlijke stappen, ademhaling, werkbewegingen en extra kleding- en voertuigdetails.",
      "Castle Defense: mooiere nabijtorens, zware artillerie en bonusvaandels in alle tijdperken.",
      "Castle Defense: natuurlijkere basissen met gebogen daken, materiaallicht, metselwerk en grondschaduwen.",
      "Castle Defense vult het scherm en toont details bij lang indrukken."
    ]
  },
  {
    version:"1.38.0",
    features:[
      "Castle Defense krijgt Trough the Ages en een nieuwe Franchise-spelversie.",
      "Speel Star Wars, Lord of the Rings of Harry Potter met twee tegengestelde kampen en vijf eigen upgrades."
    ],
    improvements:[
      "Franchiselegers tonen eigen eenheden, helden, basissen, acties, kampkleuren en visuele effecten."
    ]
  },
  {
    version:"1.38.1",
    improvements:[
      "Total Waas krijgt diepere streekkleuren en rijkere illustraties voor bos, duin, polder, water en stad.",
      "Een warme kaartpatina, duidelijke labels, diepere oevers en een sierlijk afgewerkte houten speeltafel brengen het bord dichter bij de visuele referentie."
    ]
  },
  {
    version:"1.38.2",
    improvements:[
      "Franchise integration"
    ]
  },
  {
    version:"1.39.0",
    features:[
      "CycClub: twee energiebalken per renner — groen (uithouding) en rood (explosiviteit) — met Hongerklop als de groene balk leeg raakt.",
      "CycClub: nieuwe ploegacties Bescherm en Lead-out, en een inzet (Licht / Vol / Alles) bij Val aan met kans om te ontploffen.",
      "CycClub: koersradio kondigt aanvallers aan die je met \"Volg <naam>\" kunt markeren; je positie in de groep (Kop / Buik / Staart) telt mee.",
      "CycClub: gebeurtenissen onderweg (zijwind, lekke band, valpartij, bevoorrading, rugwind) pauzeren het segment met een keuze.",
      "CycClub: Team-Tactics — tien tactiekkaarten die je in de shop activeert, upgradet en koopt en in koers per segment speelt; top 3 of een leiderstrui geeft je kaarten terug."
    ],
    improvements:[
      "CycClub: spelregels en koersscherm bijgewerkt; NPC-ploegen gebruiken de nieuwe acties ook.",
      "CycClub: klassementen tonen de leider met een echte totaaltijd en de rest met +achterstand; het ploegenklassement telt per echte ploeg.",
      "CycClub: het leaderboard toont nu ook de gewonnen truien (Geel, Groen, Bolletjes, Wit, Ploegen)."
    ]
  },
  {
    version:"1.39.1",
    improvements:[
      "Cycclupgrade"
    ]
  },
  {
    version:"1.39.2",
    improvements:[
      "Cycclupgrade"
    ]
  },
  {
    version:'1.40.0',
    games:['Prism Beasts'],
    features:['Prism Beasts biedt vijf arena’s. Kies zelf of speel in een willekeurige arena. Via de drie puntjes kun je animaties beperken.']
  },
  {
    version:'1.40.1',
    improvements:[
      'In Prism Beasts blijft elke wissel tussen buren staan en kost die één zet. Ook zonder directe match blijft het bord behouden.',
      'Volle mana activeert direct een aanval. Het overschot vervalt en volgende cascades laden de balk opnieuw op.',
      'De animaties duren langer en tijdens de beurt van je tegenstander dimt en vergrendelt het bord.'
    ]
  },
  {
    version:'1.40.2',
    improvements:['In Prism Beasts zie je bij elke bonuszet EXTRA MOVE! en een oplichtende gele diamant. Met geluid aan hoor je ook een korte toon.']
  },
  {
    version:'1.40.3',
    improvements:['Een T, L of kruis van minstens vijf tegels levert in Prism Beasts één bonuszet op. Afzonderlijke combinaties en cascades kunnen elk extra zetten opleveren.',
      'In Prism Beasts dimt het bord pas als je laatste zet volledig is afgespeeld en de tegenstander aan de beurt komt.']
  },
  {
    version:'1.41.0',
    features:['Prism Beasts heeft elf nieuwe monsterfamilies met elk twee vormen. Probeer hun aanvallen ook tegen bots.',
      'Filter de zestien families op element en vergelijk beide vormen. Kies twee verschillende elementen. Je tegenstander mag hetzelfde element kiezen met een andere familie.'],
    improvements:['Tik op de statusicoontjes in Prism Beasts voor de resterende duur. Tijdelijke manakosten staan in de manabalk.']
  },
  {
    version:'1.42.0',
    features:['In Prism Beasts kan de host een timer per zet instellen. Na de animaties krijg je de volledige tijd. De laatste vijf seconden krijg je een waarschuwing. Bij nul vervalt één zet.'],
    improvements:['Elk element in Prism Beasts heeft eigen aanvalsgeluiden en effecten. Tegels veren licht terug bij het landen en bij cascades zie en hoor je de combo groeien.']
  },
  {
    version:'1.43.0',
    features:['Speel Prism Beasts met twee, drie of vier spelers. Je valt met de klok mee de volgende actieve speler aan. Wie uitvalt kan blijven kijken tot de laatste speler wint.'],
    improvements:['In de arena zie je alle teams, wie aan de beurt is en wie het doelwit is.']
  },
  {
    version:'1.43.1',
    improvements:[
      'In Prism Beasts kondigt “Your Turn!” je beurt aan met een kort geluid. Daarna volgen de arena-effecten en kettingreacties. Pas dan kun je spelen en begint de eventuele timer.',
      'In Emerald Grove bewaar je maximaal drie berries. Evolueren en Berry Boost kosten er drie. De boost geeft drie mana.'
    ]
  },
  {
    version:"1.44.0",
    improvements:[
      "Prism Beasts heeft nu 58 monsterfamilies met eigen aanvallen, animaties en geluiden. Bekijk de 119 vormen in de selectie en kies tijdens het gevecht hoe Kiemschim evolueert. Nieuwe schilden, statussen en gemarkeerde vakken veranderen je tactiek. De zettimer wacht op aanvallen en kettingreacties."
    ]
  },
  {
    version:"1.44.1",
    improvements:[
      "In Prism Beasts staan de monsters bij de teamkeuze van laag naar hoog op manakost, ook binnen elke kleurfilter."
    ]
  },
  {
    version:"1.44.2",
    improvements:[
      "In Prism Beasts krijgt de volgende actieve speler schade (rood) en de vorige actieve speler negatieve effecten (paars). Met één tegenstander komen beide bij die speler terecht."
    ]
  },
  {
    version:"1.44.3",
    improvements:["In Prism Beasts verschijnt de uitslag pas nadat de laatste aanvallen en cascades volledig zijn afgespeeld."]
  },
  {
    version:"1.45.0",
    games:["Dominoes"],
    features:["Speel Dominoes met twee tot vier spelers of computertegenstanders. Leg je stenen aan de keten door te tikken of te slepen. Wie als eerste 100 punten haalt, wint."]
  },
  {
    version:"1.45.1",
    improvements:["In Dominoes trek en pas je automatisch als je geen steen kunt leggen. Tik op een steen om hem meteen te spelen. Alleen als hij aan beide kanten past, kies je het uiteinde."]
  },
  {
    version:"1.46.0",
    games:[
      "Bolt Brawl"
    ],
    features:[
      "In Bolt Brawl kies je in het geheim een robot en plan je elke beurt een sprong en een schot. Alle zetten worden tegelijk uitgevoerd."
    ]
  },
  {
    version:'1.47.0',
    features:['Stem in Prism Beasts op een van tien arena’s. Bekijk alle teams tijdens de draft, inspecteer grijze monsters en kies direct met Random per element of uit de minst gekozen kleuren.'],
    improvements:['De arenakaart toont de resterende ijsbescherming en de beschikbaarheid van de gratis wissel.']
  },
  {
    version:"1.47.1",
    improvements:[
      "Bolt Brawl ziet er mooier uit en alles heeft meer weerstand: bots en projectielen remmen in de lucht, landen zonder na te stuiteren en vliegen minder ver weg na een ontploffing."
    ]
  },
  {
    version:"1.48.0",
    features:[
      "Acht nieuwe bots in Bolt Brawl: Tyran, Donder, Sheriff, Schim, Haai, Wachter, Leeuw en Vlerk, elk met twee eigen speciale wapens."
    ]
  },
  {
    version:"1.49.0",
    games:[
      "Bankroll"
    ],
    features:[
      "In Bankroll koop je wereldsteden, bouw je op volledige kleurgroepen, ruil je met andere spelers en bied je live mee op veilingen."
    ]
  }
];

const CATEGORIES = ['games','features','improvements'];

function parseVersion(value) {
  const match = String(value || '').trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  return match ? match.slice(1).map(Number) : null;
}

function compareVersions(a, b) {
  const left=parseVersion(a), right=parseVersion(b);
  if (!left && !right) return 0;
  if (!left) return -1;
  if (!right) return 1;
  for (let i=0;i<3;i+=1) {
    if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1;
  }
  return 0;
}

function emptyChanges() {
  return { games:[], features:[], improvements:[] };
}

function changesSince(lastSeenVersion) {
  const changes=emptyChanges();
  if (!parseVersion(lastSeenVersion)) return changes;

  for (const release of RELEASES) {
    if (compareVersions(release.version,lastSeenVersion) <= 0) continue;
    if (compareVersions(release.version,APP_VERSION) > 0) continue;
    for (const category of CATEGORIES) {
      for (const item of release[category] || []) {
        if (!changes[category].includes(item)) changes[category].push(item);
      }
    }
  }
  return changes;
}

function hasChanges(changes) {
  return CATEGORIES.some((category) => changes[category]?.length);
}

authDb.db.exec(`
  CREATE TABLE IF NOT EXISTS user_update_state (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    last_seen_version TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

function applyInitialBaseline() {
  const alreadyApplied=authDb.db.prepare(
    'SELECT migration_key FROM app_migrations WHERE migration_key = ?'
  ).get(BASELINE_MIGRATION_KEY);
  if (alreadyApplied) return;

  authDb.db.exec('BEGIN IMMEDIATE');
  try {
    const now=Date.now();
    authDb.db.prepare(`
      INSERT OR IGNORE INTO user_update_state(user_id,last_seen_version,updated_at)
      SELECT id, ?, ? FROM users
    `).run(INITIAL_BASELINE_VERSION,now);
    authDb.db.prepare(
      'INSERT INTO app_migrations(migration_key,applied_at) VALUES(?,?)'
    ).run(BASELINE_MIGRATION_KEY,now);
    authDb.db.exec('COMMIT');
  } catch (error) {
    authDb.db.exec('ROLLBACK');
    throw error;
  }
}

applyInitialBaseline();

function getLastSeenVersion(userId) {
  return authDb.db.prepare(
    'SELECT last_seen_version AS lastSeenVersion FROM user_update_state WHERE user_id = ?'
  ).get(Number(userId))?.lastSeenVersion || null;
}

function markSeen(userId, version = APP_VERSION) {
  authDb.db.prepare(`
    INSERT INTO user_update_state(user_id,last_seen_version,updated_at)
    VALUES(?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET
      last_seen_version=excluded.last_seen_version,
      updated_at=excluded.updated_at
  `).run(Number(userId), version, Date.now());
}

function payloadFor({ user = null, since = null } = {}) {
  let lastSeenVersion = user ? getLastSeenVersion(user.id) : String(since || '').trim() || null;

  // New accounts and first-time guest devices start silently at the current
  // release. Existing accounts were already pinned to the 1.11.1 baseline by
  // the one-time migration above.
  if (!lastSeenVersion || !parseVersion(lastSeenVersion)) {
    if (user) markSeen(user.id);
    return {
      ok:true,
      authenticated:Boolean(user),
      currentVersion:APP_VERSION,
      lastSeenVersion:APP_VERSION,
      changes:emptyChanges()
    };
  }

  const changes=changesSince(lastSeenVersion);

  // A version can contain no user-facing announcement. Advance the account
  // silently so the client never shows an empty popup or repeats this check.
  if (!hasChanges(changes) && compareVersions(lastSeenVersion,APP_VERSION) !== 0) {
    if (user) markSeen(user.id);
    lastSeenVersion=APP_VERSION;
  }

  return {
    ok:true,
    authenticated:Boolean(user),
    currentVersion:APP_VERSION,
    lastSeenVersion,
    changes
  };
}

module.exports = {
  APP_VERSION,
  INITIAL_BASELINE_VERSION,
  RELEASES,
  compareVersions,
  changesSince,
  hasChanges,
  payloadFor,
  markSeen
};
