import { gameAudio } from './audio.js?v=10';
import { animateTurn } from './motion.js?v=11';
export const roomOptions = { bodyClass: 'prism-active' };
export const customTurnSound = (game) => game.turnPhase === 'intro';
export const isWinner = ({ game, myId }) => game.winnerId === myId;
export const metric = ({ player }) => ({ text: player.hp + ' HP', score: player.hp });
const assets = '/game-plugins/prism-beasts/assets/';
const colors = ['#ff4534', '#42e542', '#18baff', '#ffed17', '#be5bff', '#ff365b', '#65ffff'];
export function renderLobbyOptions({ room, container, E, socket, handleAck }) {
  const seats = E('label', 'pb-lobby', 'Spelers');
  const count = E('select');
  for (const n of room.gameOptions.counts) {
    const option = new Option(n, n);
    option.disabled = n < room.players.length;
    count.append(option);
  }
  count.value = room.gameOptions.playerCount;
  count.disabled = !room.isHost;
  count.onchange = () => socket.emit('room:setOptions', { playerCount: Number(count.value) }, handleAck);
  seats.append(count);
  const timer = E('label', 'pb-lobby', 'Tijd per zet');
  const duration = E('select');
  for (const seconds of room.gameOptions.durations)
    duration.append(new Option(seconds ? seconds + ' seconden' : 'Uit', seconds));
  duration.value = room.gameOptions.moveSeconds;
  duration.disabled = !room.isHost;
  duration.onchange = () =>
    socket.emit('room:setOptions', { moveSeconds: Number(duration.value) }, handleAck);
  timer.append(duration);
  container.append(seats, timer, E('small', '', 'Na de start stemt iedereen op een arena.'));
}
function describe(skill, multiplayer = false) {
  return skill
    .map(
      ({ type, amount, width, height, moves, turns, targets, chance, threshold }) =>
        ({
          burn: amount + ' brandschade aan het einde van ' + turns + ' vijandelijke beurten',
          brand: amount + ' kerven voor 3 schade per gematcht vak',
          frost: amount + ' sneeuwvlokken voor 2 schade per gematcht vak',
          shuffleElement: 'Herschikt vuurtegels',
          absorb: 'Steelt tot ' + amount + ' mana en doet 4 extra schade bij een vijandelijke status',
          shield: 'Blokkeert ' + amount + ' aanvalsschade tot je tweede volgende beurt',
          moon: 'Nog ' + amount + ' schade als de vijand na de klap op halve HP of lager staat',
          sweep: amount === 1 ? 'Wist een rij' : 'Wist een rij en kolom',
          tide:
            'Oogst ' +
            (amount === 35 ? 'alle' : 'tot 3') +
            ' watertegels (max. 2 mana) of maakt er 2 als er geen zijn',
          growth: '+' + amount + ' schade per eerdere aanval (max. 4)',
          follow: 'Opvolgaanvallen doen +' + amount + ' schade in deze en de volgende beurt',
          rage: '+' + amount + ' schade bij halve HP of minder',
          shift: 'Afwisselend +' + amount + ' schade en +2 mana',
          trap: amount + ' schade per vijandelijke zet gedurende ' + turns + ' beurt(en)',
          flow: '+' + amount + ' mana per eigen gematcht element per golf, deze en volgende beurt',
          ammo: '+' + amount + ' schade per groene tegel op het bord (max. 6)',
          convertBerry: amount + ' tegels worden berries',
          luck: 'Bij achterstand na herstel +' + amount + ' berry(s)',
          offer: 'Offert alle berries voor ' + amount + ' schade per stuk',
          rob: 'Steelt tot ' + amount + ' berry(s)',
          reflect: 'Kaatst tot ' + amount + ' aanvalsschade terug tot je tweede volgende beurt',
          harvest: 'Oogst alle berries' + (amount ? ' en geneest ' + amount + ' HP per overschot' : ''),
          resonance:
            'Oogst echovakken en plaatst er ' + amount + ' (2 schade per match of oogst, max. 6 bij oogst)',
          slime:
            'Oogst slijm en plaatst ' +
            amount +
            ' vakken (groeit tot 7, 2 schade per match of oogst, max. 6 bij oogst)',
          switchMode:
            'Afwisselend een extra zet in ' + amount + ' volgende beurt(en) en +' + 6 * amount + ' schade',
          web: 'Zet ' + amount + ' vakken vast voor ' + turns + ' vijandelijke beurt(en)',
          dodge: 'Ontwijkt ' + amount + ' aanval(len) tot je tweede volgende beurt',
          fury: '+' + amount + ' aanvalsschade gedurende ' + turns + ' eigen beurten vanaf nu',
          prism:
            'Middenvak geeft ' +
            amount * 2 +
            ' schade, groen evenveel HP, blauw 2 mana, geel een extra zet volgende beurt of berry +1',
          dream: amount === 5 ? '+5 HP' : 'Afwisselend +25 HP en 20 schade',
          confuse: '−5 vijandelijke aanvalsschade gedurende ' + turns + ' beurt(en)',
          leak: '−' + amount + ' vijandelijke mana aan het einde van 2 beurten',
          charge: 'Kringloop van 1–3 ladingen, elk +' + amount + ' schade en HP en 1 mana',
          illusion:
            'Afwisselend ' + amount + ' manavakken plaatsen (+1 bij match) en ' + amount + ' mana wegnemen',
          expose: 'Vijand ontvangt +' + amount + ' aanvalsschade gedurende ' + turns + ' beurt(en)',
          seal: '−2 mana en 2 zetten manablokkade voor ' + amount + ' vijand(en)',
          fountain:
            '+1 mana bij de volgende 2 beurtstarts voor ' + (amount === 1 ? 'dit monster' : 'beide monsters'),
          damage: amount + ' schade',
          heal: '+' + amount + ' HP',
          removeTiles:
            height === 5
              ? width + ' kolom' + (width === 1 ? '' : 'men') + ' wissen'
              : width + ' × ' + height + ' tegels wissen',
          convertTiles: amount + ' tegels naar Water',
          tempo:
            amount < 0 && multiplayer
              ? 'Vorige speler verliest één zet in ' + turns + ' volgende beurt(en)'
              : (amount > 0 ? '+1' : '−1') +
                ' zet in ' +
                (turns === 1 ? 'je volgende beurt' : 'je volgende ' + turns + ' beurten'),
          block: 'Blokkeert mana voor één willekeurige vijand gedurende ' + moves + ' zetten',
          steal:
            'Steelt tot ' +
            amount +
            ' ' +
            (amount === 1 ? 'berry' : 'berries') +
            ' en ' +
            amount +
            ' mana van de vijand met de meeste mana',
          berries: '+' + amount + (amount === 1 ? ' berry' : ' berries'),
          regen: '+' + amount + ' HP aan het einde van ' + turns + ' eigen beurten, vanaf nu',
          partner: '+' + amount + ' mana voor je andere monster',
          slow: 'Tegenstander verliest één zet in ' + turns + ' volgende beurt(en)',
          gather: 'Verzamelt ' + amount + ' willekeurige tegels',
          tax:
            '+' +
            amount +
            ' manakost voor ' +
            (targets === 1 ? 'één willekeurige vijand' : 'beide vijanden') +
            ' gedurende ' +
            turns +
            ' beurten',
          curse: 'Tegenstander verliest ' + amount + ' HP per eigen aanval gedurende ' + turns + ' beurten',
          echo:
            chance * 100 +
            '% kans op gratis herhaling bij je volgende beurtstart (100% bij ' +
            threshold +
            ' HP of minder)',
          drainMana: amount + ' mana wegnemen',
        })[type],
    )
    .join(' · ');
}
// A second online move may arrive while the first is still animating.
export const preserveStage = true;
let playback;
export function resultReady() {
  return playback?.pending;
}
export function onRoomReset() {
  playback = null;
}
export function render(api) {
  const { room, game, els } = api;
  if (
    playback?.room !== room.id ||
    !els.gameStage.contains(playback.root) ||
    game.revision < playback.game.revision
  ) {
    playback = { room: room.id, bonuses: [] };
  }
  const session = playback;
  session.endsAt = game.remainingMs == null ? null : performance.now() + game.remainingMs;
  if (session.game?.revision === game.revision) return;
  const previous = session.game?.revision + 1 === game.revision ? session.game : null;
  session.game = game;
  function show() {
    if (playback !== session) return;
    els.gameStage.replaceChildren();
    const animation = draw(api, previous, session);
    session.root = els.gameStage.firstChild;
    return animation;
  }
  session.pending = session.pending ? session.pending.then(show) : show();
}
function draw({ room, game: g, els, E, action, state, sound, socket, handleAck }, previous, session) {
  const me = g.players.findIndex((p) => p.id === room.meId),
    totalPicks = 2 * g.players.length;
  const reduced = () =>
    localStorage.getItem('pb-motion') === 'off' ||
    (localStorage.getItem('pb-motion') === null && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const audio = gameAudio(state);
  const root = E('div', 'pb-root');
  root.classList.toggle('pb-still', reduced());
  root.style.setProperty('--scene', 'url(' + assets + 'a' + (g.arena ?? 4) + '.webp?v=2)');
  const shell = E('div', 'pb-shell');
  root.append(shell);
  els.gameStage.append(root);
  function button(label, fn, cls = '') {
    const el = E('button', cls, label);
    el.type = 'button';
    el.onclick = fn;
    return el;
  }
  function image(file, alt = '') {
    const img = E('img');
    img.src = assets + file + '.webp' + (file.startsWith('t') ? '?v=2' : '');
    img.alt = alt;
    img.draggable = false;
    return img;
  }
  function popup(title, ...items) {
    const dialog = E('dialog', 'pb-dialog');
    dialog.append(
      E('strong', '', title),
      ...items,
      button('Sluiten', () => dialog.close()),
    );
    dialog.onclose = () => dialog.remove();
    dialog.onclick = (e) => {
      if (e.target === dialog) dialog.close();
    };
    root.append(dialog);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function settings() {
    const audio = button('', () => {
      els.mobileGameSoundButton.click();
      refresh();
    });
    const motion = button('', () => {
      localStorage.setItem('pb-motion', reduced() ? 'on' : 'off');
      root.classList.toggle('pb-still', reduced());
      refresh();
    });
    function refresh() {
      audio.textContent = 'Geluid ' + (state.soundMuted ? 'uit' : 'aan');
      motion.textContent = 'Beperkte animaties ' + (reduced() ? 'aan' : 'uit');
    }
    refresh();
    popup(
      'Instellingen',
      audio,
      motion,
      button('Spelregels', () => {
        root.querySelector('dialog').close();
        els.mobileGameRulesButton.click();
      }),
    );
  }
  const nav = E('div', 'pb-nav');
  const back = button('←', () => els.mobileGameLeaveButton.click()),
    menu = button('•••', settings);
  back.ariaLabel = 'Terug';
  menu.ariaLabel = 'Instellingen';
  nav.append(back, E('strong', '', g.location?.name ?? 'Stem op een arena'), menu);
  shell.append(nav);
  const turn = g.players[g.turnIndex];
  let busy = false;

  if (g.voting) {
    shell.classList.add('pb-vote');
    const voters = E('div', 'pb-roster');
    g.players.forEach((p, i) => {
      const badge = E('b', g.voted[i] ? 'pb-voted' : '', (g.voted[i] ? '✓ ' : '○ ') + p.name);
      badge.title = p.name;
      voters.append(badge);
    });
    const timer = E('div', 'pb-order');
    const ends = performance.now() + g.voteMs;
    const hint =
      g.myVote == null ? 'Automatische stem over ' : 'Je stem · ' + g.arenas[g.myVote].name + ' · ';
    function countdown() {
      const seconds = Math.max(0, Math.ceil((ends - performance.now()) / 1000));
      timer.textContent = hint + seconds + ' s';
      if (root.isConnected && seconds) setTimeout(countdown, 250);
    }
    countdown();
    const list = E('div', 'pb-ballots');
    shell.append(voters, timer, list);
    function ballot(id, name, description) {
      const btn = button('', () => action('vote', { arena: id }), 'pb-ballot');
      btn.disabled = g.myVote != null;
      btn.setAttribute('aria-pressed', g.myVote === id);
      const copy = E('div');
      copy.append(E('b', '', name), E('span', '', description));
      btn.append(id === 'random' ? E('div', 'pb-die', '⚄') : image('a' + id), copy);
      list.append(btn);
    }
    ballot('random', 'Random', 'Stem willekeurig. Eén van alle stemmen wordt geloot.');
    g.arenas.forEach(({ name, info }, i) => ballot(i, name, info));
    list.onscroll = () => {
      session.voteScroll = list.scrollTop;
    };
    list.scrollTop = session.voteScroll ?? 0;
    return;
  }
  if (g.revealing) {
    shell.classList.add('pb-reveal');
    const card = E('div', 'pb-award');
    card.append(
      E('small', '', 'Gekozen arena'),
      E('strong', '', g.location.name),
      E('p', '', g.location.info),
    );
    shell.append(card);
    return;
  }
  let revealDone;
  if (g.randomMonster != null && previous && previous.picks < g.picks) {
    const id = g.randomMonster;
    const toast = E('div', 'pb-award pb-roll');
    toast.setAttribute('role', 'status');
    toast.append(image('m' + id + '0'), E('b', '', g.families[id].names[0]));
    root.append(toast);
    revealDone = new Promise((resolve) =>
      setTimeout(() => {
        toast.remove();
        resolve();
      }, 850),
    );
  }
  const baseCost = (cost) => Math.max(3, cost - (g.location.discount ?? 0));
  function manaCost(p, id) {
    const m = p?.team.find((m) => m.id === id);
    return (
      baseCost(g.families[id].branches?.[m?.branch]?.cost ?? g.families[id].cost) +
      (p?.effects.find((e) => e.type === 'tax' && e.target === id)?.amount ?? 0)
    );
  }
  function blocked(p, id) {
    return p.effects.some((e) => e.type === 'block' && e.target === id);
  }
  function info(id, owner) {
    const f = g.families[id],
      m = owner?.team.find((m) => m.id === id);
    const items = [
      E(
        'b',
        '',
        (g.elements[f.branches?.[m?.branch]?.tile] ?? f.element) + ' · ' + manaCost(owner, id) + ' mana',
      ),
    ];
    f.names.forEach((name, i) => {
      const stage = E('div', 'pb-stage');
      const details = E('div');
      details.append(
        E('b', '', name),
        E('div', 'pb-sign', f.attack + (i ? '+' : '')),
        E(
          'p',
          '',
          (f.branches?.[i]
            ? g.elements[f.branches[i].tile] + ' · ' + baseCost(f.branches[i].cost) + ' mana · '
            : '') + describe(f.skills[i], g.players.length > 2),
        ),
      );
      stage.append(image('m' + id + i), details);
      items.push(stage);
      if (f.branches?.[i] && owner?.hp && owner === g.players[me] && !m.evolved && g.picks === totalPicks) {
        const clash = owner.team.some(
          (other) => other !== m && g.families[other.id].tile === f.branches[i].tile,
        );
        const choice = button(
          clash
            ? 'Zelfde element als je partner'
            : 'Kies ' + name + ' · ' + g.location.berryLimit + ' berries · 1 zet',
          () => action('power', { id, branch: i, revision: g.revision }),
          'pb-primary',
        );
        choice.disabled = clash || busy || !g.canAct || owner.berries < g.location.berryLimit;
        items.push(choice);
      }
    });
    if (g.picks < totalPicks && !g.available.includes(id))
      items.unshift(
        E('small', '', owner ? 'Gekozen door ' + owner.name : 'Dit element zit al in het actieve team.'),
      );
    if (!owner && g.canAct && g.available.includes(id))
      items.push(button('Kies ' + f.names[0], () => action('pick', { id }), 'pb-primary'));
    if ((!f.branches || m?.evolved) && g.picks === totalPicks && owner?.hp && owner === g.players[me]) {
      const cost = g.location.berryLimit;
      const power = button(
        (m.evolved ? 'Berry Boost +' + cost + ' mana' : 'Evolueer') + ' · ' + cost + ' berries · 1 zet',
        () => action('power', { id, revision: g.revision }),
        'pb-primary',
      );
      power.disabled = !g.canAct || owner.berries < cost || busy || (m.evolved && blocked(owner, id));
      items.push(power);
    }
    popup(f.names[m?.branch ?? Number(!!m?.evolved)], ...items);
  }
  if (g.picks < totalPicks) {
    shell.classList.add('pb-draft');
    const roster = E('div', 'pb-roster');
    for (const p of g.players) {
      const seat = E('div', p === turn ? 'pb-current' : '');
      seat.append(E('b', '', p.name));
      seat.title = p.name;
      for (let i = 0; i < 2; i++) {
        const m = p.team[i];
        if (!m) seat.append(E('span', '', '·'));
        else {
          const slot = button('', () => info(m.id, p));
          slot.append(image('m' + m.id + '0', g.families[m.id].names[0]));
          seat.append(slot);
        }
      }
      roster.append(seat);
    }
    shell.append(
      roster,
      E('p', 'pb-description', g.location.info),
      E(
        'strong',
        'pb-order',
        (g.canAct ? 'Kies je monster' : turn.name + ' kiest') + ' · ' + (g.picks + 1) + '/' + totalPicks,
      ),
    );

    const filters = E('div', 'pb-filters'),
      catalog = E('div', 'pb-catalog');
    shell.append(filters, catalog);
    const byMana = [...g.families].sort((a, b) => a.cost - b.cost);
    function filter(tile) {
      for (const btn of filters.children) btn.setAttribute('aria-pressed', Number(btn.dataset.tile) === tile);
      catalog.replaceChildren();
      const roll = button(
        '',
        () => {
          session.rollUntil = performance.now() + 600;
          roll.disabled = true;
          action('randomPick', { tile, revision: g.revision });
          setTimeout(() => {
            roll.disabled = false;
          }, 600);
        },
        'pb-choice',
      );
      roll.style.setProperty('--color', colors[tile] ?? '#ffda89');
      roll.disabled = !g.canAct || !g.available.some((id) => tile === -1 || g.families[id].tile === tile);
      if (!roll.disabled && session.rollUntil > performance.now()) {
        roll.disabled = true;
        setTimeout(() => {
          roll.disabled = false;
        }, session.rollUntil - performance.now());
      }
      roll.append(
        E('div', 'pb-die', '⚄'),
        E('b', '', 'Random'),
        E('span', '', g.elements[tile] ?? 'Minst gekozen'),
        E('small', '', 'Direct kiezen'),
      );
      catalog.append(roll);
      for (const f of byMana) {
        if (tile !== -1 && f.tile !== tile) continue;
        const { id } = f;
        const owner = g.players.find((p) => p.team.some((m) => m.id === id));
        const card = button('', () => info(id, owner), 'pb-choice');
        card.style.setProperty('--color', colors[f.tile]);
        const symbol = image('t' + f.tile, f.element);
        symbol.className = 'pb-symbol';
        card.append(
          symbol,
          Object.assign(image('m' + id + '0'), { loading: 'lazy' }),
          E('b', '', f.names[0]),
          E('span', '', baseCost(f.cost) + ' mana'),
          E(
            'small',
            '',
            owner
              ? owner.id === room.meId
                ? 'Jouw team'
                : owner.name
              : !g.available.includes(id)
                ? 'Zelfde element'
                : f.attack,
          ),
        );
        card.classList.toggle('pb-taken', !g.available.includes(id));
        catalog.append(card);
      }
      catalog.scrollTop = 0;
    }
    ['Alle', ...g.elements].forEach((name, i) => {
      const btn = button(i ? '' : 'Alle', () => filter(i - 1));
      btn.dataset.tile = i - 1;
      btn.ariaLabel = name;
      if (i) btn.append(image('t' + (i - 1)));
      filters.append(btn);
    });
    filter(-1);
    return;
  }
  let selected = null;
  const hp = [],
    teams = [],
    tiles = [];
  function bar(cls, color) {
    const el = E('div', 'pb-bar ' + cls);
    const fill = E('i');
    fill.style.backgroundColor = color;
    el.append(fill, E('b'));
    return el;
  }
  shell.classList.add('pb-battle');
  const opponents = E('div', 'pb-opponents');
  const seats = [];
  shell.append(opponents);
  function team(index) {
    const p = g.players[index],
      row = E('div', 'pb-team');
    teams[index] = row;
    p.team.forEach(({ id }) => {
      const monster = button(
        '',
        () => {
          if (!busy) info(id, p);
        },
        'pb-monster',
      );
      monster.ariaLabel = g.families[id].element;
      monster.dataset.id = id;
      monster.append(image('m' + id + '0'), bar('pb-mana', colors[g.families[id].tile]));
      row.append(monster);
    });
    const life = E('div', 'pb-life');
    hp[index] = life;
    life.append(bar('pb-health', index === me ? '#14cd43' : '#fa354a'), image('t5'), E('b'));
    const seat = E('section', 'pb-seat');
    const name = E('b', 'pb-name', index === me ? 'Jij' : p.name);
    name.title = p.name;
    const role = E('span', 'pb-role');
    const header = E('div', 'pb-seat-header');
    header.append(name, role);
    seats[index] = { seat, role };
    if (index === me) {
      seat.classList.add('pb-own');
      seat.append(row, life, header);
      shell.append(seat);
    } else {
      seat.append(header, life, row);
      opponents.append(seat);
    }
  }
  // From the local seat at the bottom, clockwise runs left to right across the top.
  for (let step = 1; step < g.players.length; step++) team((me + step) % g.players.length);
  const strip = E('div', 'pb-turn'),
    diamonds = E('div', 'pb-gems'),
    status = E('b');
  const turnText = E('span', 'pb-turn-text');
  status.append(turnText);
  const map = button('', () => {
    const notes = [E('p', '', g.location.info)];
    if (g.location.frost)
      notes.push(
        E(
          'p',
          '',
          'Beschermd · ' +
            (g.players
              .filter((p) => p.frost && p.hp)
              .map((p) => p.name)
              .join(', ') || 'niemand'),
        ),
      );
    if (g.location.freeSwap)
      notes.push(
        E(
          'p',
          '',
          turn.name + (g.freeSwap ? ' kan nog gratis wisselen.' : ' heeft de gratis wissel gebruikt.'),
        ),
      );
    popup(g.location.name, ...notes);
  });
  map.ariaLabel = 'Arenakaart';
  map.innerHTML =
    '<svg width="28" height="24" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2 5 10 2 18 5 26 2V19L18 22 10 19 2 22ZM10 2V19M18 5V22"/></svg>';
  status.setAttribute('role', 'status');
  const clock = E('span', 'pb-clock');
  clock.setAttribute('role', 'timer');
  strip.append(diamonds, status);
  if (g.remainingMs != null) {
    clock.textContent = 'Ⅱ';
    strip.append(clock);
  }
  strip.append(map);
  async function finishPlayback() {
    if (session !== playback || session.game !== g || !root.isConnected) return;
    if (g.turnPhase) {
      setTurn(g, true);
      paint(g);
      turnText.textContent = g.turnPhase === 'intro' ? turn.name + ' begint' : 'Beurtstart…';
      if (turn.id !== room.meId) return;
      if (g.turnPhase === 'intro') {
        if (revealDone) await revealDone;
        if (session !== playback || session.game !== g || !root.isConnected) return;
        const banner = E('div', 'pb-intro', 'Your Turn!');
        banner.setAttribute('role', 'status');
        shell.append(banner);
        audio.yourTurn();
        const frames = reduced()
          ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }]
          : [
              { opacity: 0, transform: 'translateY(16px) scale(.8)' },
              { opacity: 1, transform: 'translateY(0) scale(1.05)', offset: 0.25 },
              { transform: 'scale(1)', offset: 0.4 },
              { opacity: 1, transform: 'scale(1)', offset: 0.76 },
              { opacity: 0, transform: 'translateY(-12px) scale(1.08)' },
            ];
        await banner.animate(frames, { duration: 1250, easing: 'ease-in-out' }).finished.catch(() => {});
        banner.remove();
      }
      function ready() {
        if (session === playback && session.game === g && root.isConnected)
          action('ready', { revision: g.revision });
      }
      // A reconnect can restore the same revision without rendering it again.
      if (socket?.connected === false) {
        socket.once('room:state', (joined) => {
          if (joined.id === room.id && joined.gameState?.revision === g.revision) ready();
        });
      } else ready();
      return;
    }
    setTurn(g, false);
    paint(g);
    startClock();
  }
  function startClock() {
    if (g.remainingMs == null || session.game !== g || !root.isConnected) return;
    if (g.canAct && g.awaitingPlayback) action('ready', { revision: g.revision });
    let last;
    function update() {
      if (session.game !== g || session !== playback || !root.isConnected) return;
      const remaining = session.endsAt - performance.now();
      const left = Math.max(0, Math.min(g.moveSeconds, Math.ceil(remaining / 1000)));
      if (last !== left) {
        last = left;
        clock.textContent = left + 's';
        clock.classList.toggle('pb-low', left <= 5);
        board.classList.toggle('pb-urgent', g.canAct && left <= 5 && left > 0);
        if (g.canAct && left <= 5 && left > 0) audio.warning(left);
      }
      if (left > 0) setTimeout(update, 100);
      else if (g.canAct) setTurn(g, true);
    }
    update();
  }
  session.status = status;
  session.diamonds = diamonds;

  // Bonus messages run alongside the cascades and can outlast the final frame.
  async function showBonuses() {
    while (session === playback && session.status.isConnected && session.bonuses.length) {
      const index = session.bonuses[0];
      const gem = session.diamonds.children[index] ?? session.diamonds.lastChild;
      gem?.classList.add('pb-earned');
      const label = E('span', 'pb-extra', 'EXTRA MOVE!');
      session.status.append(label);
      session.label = label;
      if (!state.soundMuted) sound('bonus');
      await new Promise((resolve) => setTimeout(resolve, 560));
      label.remove();
      gem?.classList.remove('pb-earned');
      session.label = null;
      session.bonuses.shift();
    }
  }
  function queueBonuses(event) {
    if (!event.bonusMoves) return;
    const idle = !session.bonuses.length;
    for (let i = event.moves - event.bonusMoves; i < event.moves; i++) session.bonuses.push(i);
    if (idle) session.bonusesDone = showBonuses();
  }
  if (session.label) status.append(session.label);
  const board = E('div', 'pb-board');
  shell.append(strip, board);
  team(me);
  function select(i) {
    tiles[selected]?.classList.remove('pb-selected');
    selected = i;
    tiles[i]?.classList.add('pb-selected');
  }
  function attempt(a, b) {
    if ([a, b].some((i) => tiles[i]?.dataset.mark === '▦')) {
      select(null);
      return;
    }
    if (busy || !g.canAct) return;
    if (Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) !== 1) {
      select(a === b ? null : b);
      return;
    }
    select(null);
    if (!socket.connected) return;
    busy = true;
    socket
      .timeout(4000)
      .emit('game:action', { action: 'swap', data: { a, b, revision: g.revision } }, (err, result) => {
        if (!root.isConnected) return;
        busy = false;
        if (err || !result?.ok) handleAck(result || { ok: false, error: 'Verbinding onderbroken.' });
      });
  }
  for (let i = 0; i < 35; i++) {
    const tile = button(
      '',
      (e) => {
        if (!e.detail && g.canAct && !busy) selected === null ? select(i) : attempt(selected, i);
      },
      'pb-tile',
    );
    tile.onpointerdown = (e) => {
      if (!g.canAct || busy || !e.isPrimary) return;
      tile.setPointerCapture(e.pointerId);
      tile.onpointerup = (end) => {
        if (busy || !g.canAct || end.pointerId !== e.pointerId) return;
        const x = end.clientX - e.clientX,
          y = end.clientY - e.clientY;
        if (Math.max(Math.abs(x), Math.abs(y)) > tile.clientWidth * 0.3) {
          const j = i + (Math.abs(x) > Math.abs(y) ? Math.sign(x) : 7 * Math.sign(y));
          if (tiles[j] && (Math.abs(j - i) === 7 || Math.floor(j / 7) === Math.floor(i / 7))) attempt(i, j);
        } else if (selected === null) select(i);
        else attempt(selected, i);
      };
    };
    board.append(tile);
    tiles.push(tile);
  }
  function setTurn(view, animating) {
    busy = animating;
    board.classList.toggle('pb-waiting', !view.gameOver && !view.canAct);
    for (const tile of tiles) tile.disabled = busy || !g.canAct;
  }

  function paintEffects(p, row) {
    row.querySelectorAll('.pb-effects').forEach((el) => el.remove());
    const icons = {
      burn: ['♨', 'Brandschade'],
      shield: ['⬡', 'Schild'],
      dodge: ['➳', 'Ontwijking'],
      reflect: ['◇', 'Reflectie'],
      trap: ['◎', 'Kolk'],
      flow: ['≋', 'Stroom'],
      follow: ['◈', 'Opvolging'],
      fury: ['ϟ', 'Lading'],
      web: ['▦', 'Spanningsnet'],
      leak: ['−', 'Manaverlies'],
      expose: ['◉', 'Kwetsbaar'],
      confuse: ['?', 'Verward'],
      fountain: ['✦', 'Sterrenbron'],
      block: ['🔒', 'Mana geblokkeerd'],
      tax: ['↑', 'Hogere manakost'],
      regen: ['✚', 'Herstel'],
      curse: ['☠', 'Vloek'],
      echo: ['↻', 'Herhaling'],
      tempo: ['◆', 'Zetten'],
      slow: ['−', 'Zetten'],
    };
    const groups = new Map();
    for (const e of p.effects) {
      const key = e.type + '-' + e.target;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    const stacks = new Map();
    for (const group of groups.values()) {
      const { type, target, amount } = group[0];
      const pos = p.team.findIndex((m) => m.id === target);
      if (!stacks.has(pos)) {
        const stack = E('div', 'pb-effects ' + ['pb-center', 'pb-left', 'pb-right'][pos + 1]);
        stacks.set(pos, stack);
        row.append(stack);
      }
      const [icon, title] = icons[type];
      const badge = button(
        type === 'tempo' && amount < 0 ? '−' : icon,
        () => {
          const lines = group.map((e) => {
            const duration = e.moves
              ? e.moves + (e.moves === 1 ? ' zet' : ' zetten')
              : e.turns + (e.turns === 1 ? ' beurt' : ' beurten');
            const detail =
              {
                block: 'Geen mana-inname',
                tax: 'Manakost +' + e.amount,
                regen: '+' + e.amount + ' HP aan het einde van de beurt',
                curse: '−' + e.amount + ' HP per eigen aanval',
                echo: describe([e]),
                tempo: (e.amount > 0 ? '+1' : '−1') + ' zet per beurt',
                slow: '−1 zet per beurt',
              }[type] ?? describe([e]);
            return E('p', '', detail + ' · nog ' + duration);
          });
          popup(
            title,
            E(
              'b',
              '',
              pos < 0 ? p.name : g.families[target].names[p.team[pos].branch ?? Number(p.team[pos].evolved)],
            ),
            ...lines,
          );
        },
        'pb-effect',
      );
      badge.ariaLabel = title;
      badge.style.color =
        amount < 0 ||
        ['curse', 'block', 'tax', 'burn', 'trap', 'leak', 'web', 'expose', 'confuse'].includes(type)
          ? '#ffa795'
          : '#92ffcc';
      stacks.get(pos).append(badge);
    }
  }
  function paint(s) {
    s.players.forEach((p, index) => {
      function update(el, value, max, label) {
        el.firstChild.style.width = Math.min(100, (value / max) * 100) + '%';
        el.children[1].textContent = label;
      }
      const { seat, role } = seats[index];
      const active = !s.gameOver && (s.actor ?? s.turnIndex) === index;
      const target = s.targetIndex === index;
      const split = s.statusIndex !== s.targetIndex;
      const debuff = split && s.statusIndex === index;
      seat.classList.toggle('pb-active', active);
      seat.classList.toggle('pb-target', target);
      seat.classList.toggle('pb-debuff', debuff);
      seat.classList.toggle('pb-out', !p.hp);
      role.textContent = !p.hp
        ? index === me && !s.gameOver
          ? 'Toeschouwer'
          : 'Uit'
        : s.gameOver
          ? 'Winst'
          : active
            ? '▶ Beurt'
            : target
              ? split
                ? '◎ Schade'
                : '◎ Doel'
              : debuff
                ? '✦ Status'
                : '';
      paintEffects(p, teams[index]);
      update(hp[index].firstChild, p.hp, p.maxHp, p.hp + ' HP');
      hp[index].lastChild.textContent = p.berries + '/' + g.location.berryLimit;
      p.team.forEach((m, k) => {
        const el = teams[index].children[k],
          cost = manaCost(p, m.id);
        const tile = g.families[m.id].branches?.[m.branch]?.tile ?? g.families[m.id].tile;
        el.lastChild.firstChild.style.backgroundColor = colors[tile];
        el.ariaLabel = g.families[m.id].names[m.branch ?? Number(m.evolved)] + ' · ' + g.elements[tile];
        const src = assets + 'm' + m.id + (m.branch ?? Number(m.evolved)) + '.webp';
        if (el.firstChild.getAttribute('src') !== src) el.firstChild.src = src;
        update(el.lastChild, m.mana, cost, m.mana + '/' + cost);
        el.classList.toggle(
          'pb-ready',
          index === me &&
            !busy &&
            g.canAct &&
            !(m.evolved && blocked(p, m.id)) &&
            p.berries >= g.location.berryLimit,
        );
      });
    });
    s.board.forEach((id, i) => {
      const el = tiles[i];
      const mark = s.marks?.[i];
      const web = s.players[s.actor ?? s.turnIndex].effects.find((e) => e.type === 'web')?.cells.includes(i);
      el.dataset.mark = web
        ? '▦'
        : ({ brand: '✘', frost: '❄', slime: '●', resonance: '♫', illusion: '✦' }[mark?.kind] ?? '');
      el.title = web
        ? 'Vastgezet'
        : mark
          ? mark.kind === 'illusion'
            ? '+1 mana bij match'
            : mark.amount + ' schade bij match'
          : '';
      if (el.dataset.type === String(id)) return;
      el.dataset.type = id;
      el.style.setProperty('--color', colors[id]);
      el.ariaLabel = g.elements[id] ?? (id === 5 ? 'Berries' : 'Prisma');
      el.replaceChildren(image('t' + id));
    });
    while (diamonds.childElementCount > s.moves) diamonds.lastChild.remove();
    while (diamonds.childElementCount < s.moves) diamonds.append(E('i'));
    diamonds.style.fontSize = Math.min(1, 5 / Math.max(1, s.moves)) + 'em';
    diamonds.ariaLabel = s.moves + ' zetten';
    turnText.textContent = s.gameOver
      ? g.resultText
      : busy
        ? 'Combinatie…'
        : g.canAct
          ? 'Jouw beurt'
          : turn.name + ' speelt';
  }
  const replay = previous?.picks === totalPicks && !reduced() && g.events.length;
  // The server already knows the next turn. Keep showing the acting player's
  // perspective until their last board and combat effects have finished.
  if (replay) {
    setTurn(previous, true);
    paint(previous);
    return animateTurn({ root, previous, g, tiles, hp, teams, paint, sound, audio, colors, queueBonuses })
      .then(() => session.bonusesDone)
      .then(finishPlayback);
  }
  if (previous && g.events.length) {
    sound('card');
    g.events.forEach(queueBonuses);
  }
  if ((g.turnPhase || g.remainingMs != null) && session.bonuses.length) {
    setTurn(g, true);
    paint(g);
    return session.bonusesDone.then(finishPlayback);
  }
  return finishPlayback();
}
