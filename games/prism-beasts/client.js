import { animateTurn } from './motion.js';
export const roomOptions = { bodyClass: 'prism-active' };
export const isWinner = ({ game, myId }) => game.winnerId === myId;
export const metric = ({ player }) => ({ text: player.hp + ' HP', score: player.hp });
const assets = '/game-plugins/prism-beasts/assets/';
const colors = ['#ff4534', '#42e542', '#18baff', '#ffed17', '#be5bff', '#ff365b', '#65ffff'];
export function renderLobbyOptions({ room, container, E, socket, handleAck }) {
  const label = E('label', 'pb-lobby', 'Arena');
  const select = E('select');
  for (const name of ['Random', ...room.gameOptions.choices]) select.append(new Option(name, name));
  select.value = room.gameOptions.arena;
  select.disabled = !room.isHost;
  select.onchange = () => socket.emit('room:setOptions', { arena: select.value }, handleAck);
  label.append(select);
  container.append(label);
}
function describe(skill) {
  return skill
    .map(
      ({ type, amount, width, height }) =>
        ({
          damage: amount + ' schade',
          heal: '+' + amount + ' HP',
          removeTiles:
            height === 5
              ? width + ' kolom' + (width === 1 ? '' : 'men') + ' wissen'
              : width + ' × ' + height + ' tegels wissen',
          convertTiles: amount + ' tegels naar Water',
          drainMana: amount + ' mana wegnemen',
        })[type],
    )
    .join(' · ');
}
// A second online move may arrive while the first is still animating.
export const preserveStage = true;
let playback;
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
    other = 1 - me;
  const reduced = () =>
    localStorage.getItem('pb-motion') === 'off' ||
    (localStorage.getItem('pb-motion') === null && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = E('div', 'pb-root');
  root.classList.toggle('pb-still', reduced());
  root.style.setProperty('--scene', 'url(' + assets + 'a' + g.arena + '.webp?v=2)');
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
  nav.append(back, E('strong', '', g.location.name), menu);
  shell.append(nav);
  const turn = g.players[g.turnIndex];
  let busy = false;
  function info(id, owner) {
    const f = g.families[id],
      m = owner?.team.find((m) => m.id === id);
    const items = [image('m' + id + Number(!!m?.evolved)), E('b', '', f.element + ' · ' + f.cost + ' mana')];
    f.names.forEach((name, i) => items.push(E('p', '', name + ' — ' + describe(f.skills[i]))));
    if (!owner && g.canAct)
      items.push(button('Kies ' + f.names[0], () => action('pick', { id }), 'pb-primary'));
    if (owner === g.players[me]) {
      const cost = m.evolved ? 4 : (g.location.evolve ?? 4);
      const power = button(
        (m.evolved ? 'Boost +4 mana' : 'Evolueer') + ' · ' + cost + ' berries · 1 zet',
        () => action('power', { id }),
        'pb-primary',
      );
      power.disabled = !g.canAct || owner.berries < cost || busy;
      items.push(power);
    }
    popup(f.names[Number(!!m?.evolved)], ...items);
  }
  if (g.picks < 4) {
    shell.classList.add('pb-draft');
    shell.append(
      E('p', 'pb-description', g.location.info),
      E(
        'strong',
        'pb-order',
        (g.canAct ? 'Kies je monster' : turn.name + ' kiest') + ' · ' + (g.picks + 1) + '/4',
      ),
    );
    g.families.forEach((f, id) => {
      const owner = g.players.find((p) => p.team.some((m) => m.id === id));
      const card = button('', () => info(id, owner), 'pb-choice');
      card.style.setProperty('--color', colors[id]);
      card.append(
        image('m' + id + '0'),
        E('b', '', f.names[0]),
        E('span', '', f.element + ' · ' + f.cost + ' mana'),
        E('small', '', owner ? (owner.id === room.meId ? 'Jouw team' : owner.name) : describe(f.skills[0])),
      );
      card.disabled = !!owner;
      shell.append(card);
    });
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
      monster.append(image('m' + id + '0'), bar('pb-mana', colors[id]));
      row.append(monster);
    });
    const life = E('div', 'pb-life');
    hp[index] = life;
    life.append(bar('pb-health', index === me ? '#14cd43' : '#fa354a'), image('t5'), E('b'));
    if (index === me) shell.append(row, life);
    else shell.append(life, row);
  }
  team(other);
  const strip = E('div', 'pb-turn'),
    diamonds = E('div', 'pb-gems'),
    status = E('b');
  const turnText = E('span', 'pb-turn-text');
  status.append(turnText);
  const map = button('', () => popup(g.location.name, E('p', '', g.location.info)));
  map.ariaLabel = 'Arenakaart';
  map.innerHTML =
    '<svg width="28" height="24" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2 5 10 2 18 5 26 2V19L18 22 10 19 2 22ZM10 2V19M18 5V22"/></svg>';
  status.setAttribute('role', 'status');
  strip.append(diamonds, status, map);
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
    if (busy || !g.canAct) return;
    if (Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) !== 1) {
      select(a === b ? null : b);
      return;
    }
    select(null);
    if (!socket.connected) return;
    busy = true;
    socket.timeout(4000).emit('game:action', { action: 'swap', data: { a, b } }, (err, result) => {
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
  function paint(s) {
    s.players.forEach((p, index) => {
      function update(el, value, max, label) {
        el.firstChild.style.width = Math.min(100, (value / max) * 100) + '%';
        el.children[1].textContent = label;
      }
      update(hp[index].firstChild, p.hp, p.maxHp, p.hp + ' HP');
      hp[index].lastChild.textContent =
        p.berries + '/' + (!p.team.every((m) => m.evolved) && p.berries < 4 ? (g.location.evolve ?? 4) : 4);
      p.team.forEach((m, k) => {
        const el = teams[index].children[k],
          cost = g.families[m.id].cost;
        const src = assets + 'm' + m.id + Number(m.evolved) + '.webp';
        if (el.firstChild.getAttribute('src') !== src) el.firstChild.src = src;
        update(el.lastChild, m.mana, cost, m.mana + '/' + cost);
        el.classList.toggle(
          'pb-ready',
          index === me && !busy && g.canAct && p.berries >= (m.evolved ? 4 : (g.location.evolve ?? 4)),
        );
      });
    });
    s.board.forEach((id, i) => {
      const el = tiles[i];
      if (el.dataset.type === String(id)) return;
      el.dataset.type = id;
      el.style.setProperty('--color', colors[id]);
      el.ariaLabel = g.families[id]?.element ?? (id === 5 ? 'Berries' : 'Prisma');
      el.replaceChildren(image('t' + id));
    });
    while (diamonds.childElementCount > s.moves) diamonds.lastChild.remove();
    while (diamonds.childElementCount < s.moves) diamonds.append(E('i'));
    diamonds.style.fontSize = Math.min(1, 5 / Math.max(1, s.moves)) + 'em';
    diamonds.ariaLabel = s.moves + ' zetten';
    turnText.textContent = g.gameOver
      ? g.resultText
      : busy
        ? 'Combinatie…'
        : g.canAct
          ? 'Jouw beurt'
          : turn.name + ' speelt';
  }
  const replay = previous?.picks === 4 && !reduced() && g.events.length;
  // The server already knows the next turn. Keep showing the acting player's
  // perspective until their last board and combat effects have finished.
  if (replay) {
    setTurn(previous, true);
    paint(previous);
    return animateTurn({ root, previous, g, tiles, hp, teams, paint, sound, colors, queueBonuses })
      .then(() => session.bonusesDone)
      .finally(() => {
        setTurn(g, false);
        paint(g);
      });
  }
  setTurn(g, false);
  paint(g);
  if (previous && g.events.length) {
    sound('card');
    g.events.forEach(queueBonuses);
  }
}
