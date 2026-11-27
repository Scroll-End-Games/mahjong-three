// The rules of Mahjong Three, as plain functions (design-v1_2.md, section 3),
// the dealing that makes every stage one that can be won (section 4), and the
// three helpers Undo, Set aside and Shuffle (sections 3 and 4).
// No screen code: no document, no window, and nothing is imported, so the
// rules can be tested on the PC with `node --test`.
//
// A tile is { id, x, y, z, kind }. x and y count half tiles, so a tile fills
// the square from (x, y) to (x + 2, y + 2). z is the layer, 0 at the bottom.
// kind is the picture, a number from 0.
//
// A game is one plain object that can be saved as JSON:
//   { stage, seed, board, tray, aside, helpers, last, status }
// No function changes it in place: each returns a new object.

// How many tiles the tray holds.
export const TRAY_SIZE = 7;

// True when tile a lies on tile b, even partly: a is on a higher layer and
// the two squares overlap.
export function covers(a, b) {
  return a.z > b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
}

// The tiles of the board that no tile on the board covers, in board order.
export function freeTiles(board) {
  return board.filter((tile) => !board.some((other) => covers(other, tile)));
}

// Taps the tile with this id. A free tile on the board, or any tile in aside
// (those are always free), moves into the tray: right after the last tile of
// its kind, or at the end. Three of a kind leave at once. Then status is
// "won" when board, tray and aside are empty, "lost" when the tray holds
// TRAY_SIZE tiles, else "playing". The state before the tap is kept in
// `last`, with its own `last` set to null.
// Returns the given state itself, unchanged, when the tile is covered, is not
// on the board or in aside, or status is not "playing".
export function tap(state, id) {
  if (state.status !== "playing") return state;

  let board = state.board;
  let aside = state.aside;
  let tile;

  const onBoard = board.findIndex((t) => t.id === id);
  if (onBoard !== -1) {
    tile = board[onBoard];
    if (board.some((other) => covers(other, tile))) return state;
    board = board.slice(0, onBoard).concat(board.slice(onBoard + 1));
  } else {
    const inAside = aside.findIndex((t) => t.id === id);
    if (inAside === -1) return state;
    tile = aside[inAside];
    aside = aside.slice(0, inAside).concat(aside.slice(inAside + 1));
  }

  // Into the tray, right after the last tile of its kind, or at the end.
  let tray = state.tray.slice();
  let at = tray.length;
  for (let i = tray.length - 1; i >= 0; i -= 1) {
    if (tray[i].kind === tile.kind) {
      at = i + 1;
      break;
    }
  }
  tray.splice(at, 0, tile);

  // Three of a kind leave at once.
  if (tray.filter((t) => t.kind === tile.kind).length === 3) {
    tray = tray.filter((t) => t.kind !== tile.kind);
  }

  let status = "playing";
  if (board.length === 0 && tray.length === 0 && aside.length === 0) {
    status = "won";
  } else if (tray.length >= TRAY_SIZE) {
    status = "lost";
  }

  return {
    ...state,
    board,
    tray,
    aside,
    last: { ...state, last: null },
    status,
  };
}

// Dealing, so that every stage can be won (design-v1_2.md, section 4).

// Returns a function that gives the next number from 0 up to, not including,
// 1. The same seed gives the same numbers: the mulberry32 recipe, with the
// seed taken as a 32-bit whole number.
export function makeRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Turns blocks [x, y, cols, rows, z] into slots { x, y, z }: one slot at
// (x + 2c, y + 2r, z) for every column c and row r, so the tiles of a block
// lie edge to edge. The slots come block by block, and in a block row by row,
// left to right. Slot i becomes the tile with id i (see deal).
export function slotsFromBlocks(blocks) {
  const slots = [];
  for (const [x, y, cols, rows, z] of blocks) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        slots.push({ x: x + 2 * c, y: y + 2 * r, z });
      }
    }
  }
  return slots;
}

// The entry of a list that `random` picks: always the one at
// Math.floor(random() * list.length) (section 4).
function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

// Shuffles a list in place with `random`, by the Fisher-Yates recipe: from
// the last entry down, each one changes places with an entry at or before
// it. Returns the list.
function fisherYates(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const kept = list[i];
    list[i] = list[j];
    list[j] = kept;
  }
  return list;
}

// Step 1 of section 4, a taking order. Again and again: list the tiles that
// no remaining tile covers, in the order given, pick one with `random`, note
// it, remove it. Returns the tiles in the order noted, so each one is free
// when its turn comes. For every tile it counts how many remaining tiles lie
// on it, which gives the same list as looking again each time, only faster.
function takingOrder(tiles, random) {
  const onIt = tiles.map((tile) => tiles.filter((other) => covers(other, tile)).length);
  const taken = tiles.map(() => false);
  const order = [];
  while (order.length < tiles.length) {
    const free = [];
    for (let i = 0; i < tiles.length; i += 1) {
      if (!taken[i] && onIt[i] === 0) free.push(i);
    }
    const next = pick(free, random);
    taken[next] = true;
    order.push(tiles[next]);
    for (let i = 0; i < tiles.length; i += 1) {
      if (covers(tiles[next], tiles[i])) onIt[i] -= 1;
    }
  }
  return order;
}

// Deals pictures onto the slots so that the stage can be won (section 4).
// Tile i gets the id i and the place of slot i. Returns { board, solution }:
// tapping the ids of `solution` in that order empties the board and the
// tray, and the tray never holds more than maxLoad tiles after a tap (maxLoad
// is from 2 to 6). Throws when the number of slots is not a multiple of 3.
export function deal(slots, kinds, maxLoad, random) {
  if (slots.length % 3 !== 0) {
    throw new Error(`deal: ${slots.length} slots is not a multiple of 3`);
  }
  const places = slots.map((slot, i) => ({ id: i, x: slot.x, y: slot.y, z: slot.z }));

  // Step 1, a taking order. Its ids are the solution.
  const solution = takingOrder(places, random).map((tile) => tile.id);

  // Step 2, kinds along that order. The pool: the kinds 0 to kinds - 1
  // written out round and round, one entry for every three slots, then
  // shuffled (Fisher-Yates). Each entry becomes three tiles of its kind.
  const pool = [];
  while (pool.length < slots.length / 3) pool.push(pool.length % kinds);
  fisherYates(pool, random);

  // The pretend tray: the open kinds, in the order they were opened, each
  // holding 1 or 2 tiles. `load` is their sum: the tiles in the real tray
  // when the solution is tapped this far.
  const open = [];
  let load = 0;
  const isOpen = (kind) => open.some((group) => group.kind === kind);
  // To open a kind, take the first pool entry whose kind is not open.
  const openKind = () => {
    const at = pool.findIndex((kind) => !isOpen(kind));
    const group = { kind: pool.splice(at, 1)[0], count: 0 };
    open.push(group);
    return group;
  };

  const kindOf = [];
  solution.forEach((id, step) => {
    const left = solution.length - 1 - step; // slots after this one
    const need = open.reduce((sum, group) => sum + 3 - group.count, 0);
    const twos = open.filter((group) => group.count === 2);
    const mayOpen =
      need + 2 <= left &&
      pool.some((kind) => !isOpen(kind)) &&
      (load + 1 < maxLoad || (load + 1 === maxLoad && twos.length > 0));

    let group;
    if (load === maxLoad) {
      group = pick(twos, random); // 1. full: complete a kind that holds 2
    } else if (open.length === 0) {
      group = openKind(); // 2. nothing open: open a kind
    } else if (mayOpen && random() < 0.5) {
      group = openKind(); // 3. open a kind, one time in two
    } else {
      group = pick(open, random); // 4. add to an open kind
    }

    kindOf[id] = group.kind;
    group.count += 1;
    load += 1;
    // A kind that reaches 3 is complete and leaves the pretend tray.
    if (group.count === 3) {
      open.splice(open.indexOf(group), 1);
      load -= 3;
    }
  });

  const board = places.map((place) => ({ ...place, kind: kindOf[place.id] }));
  return { board, solution };
}

// The starting state of a stage: one entry { blocks, kinds, maxLoad } of
// stages.js, dealt with makeRandom(seed). The solution is not kept in the
// state; dealing the same stage with the same seed again gives it back.
export function newGame(stageNumber, seed, stage) {
  const { board } = deal(
    slotsFromBlocks(stage.blocks),
    stage.kinds,
    stage.maxLoad,
    makeRandom(seed),
  );
  return {
    stage: stageNumber,
    seed,
    board,
    tray: [],
    aside: [],
    helpers: { undo: 1, aside: 1, shuffle: 1 },
    last: null,
    status: "playing",
  };
}

// The helpers, each once per stage: rule 8 of the brief, design-v1_2.md,
// sections 3 and 4. `helpers` in the state counts the uses left. A helper
// returns the given state itself, unchanged, when it has no use left or
// nothing to do, so the screen can tell by `next === state`.

// True while Undo and Set aside may be used: the stage is being played, or
// it is lost. Not once it is won.
function playingOrLost(state) {
  return state.status === "playing" || state.status === "lost";
}

// Undo: the state before the last tap comes back, so the last tile goes back
// where it came from (the board or aside), and three that left with it come
// back too. It keeps today's helper counts, with one Undo fewer, and has no
// last tap of its own. Works when the stage is lost too. Nothing to do when
// there is no last tap: at the start of a stage, and right after an Undo, a
// Set aside or a Shuffle.
export function undo(state) {
  if (state.helpers.undo < 1 || !state.last || !playingOrLost(state)) return state;
  return {
    ...state.last,
    helpers: { ...state.helpers, undo: state.helpers.undo - 1 },
    last: null,
  };
}

// Set aside: the first three tiles of the tray, or fewer if it holds fewer,
// move into aside, where each can be tapped back in later (see tap). The
// status becomes "playing", also when the stage was lost, and there is no
// last tap any more, so Undo cannot go back past it. Nothing to do when the
// tray is empty.
export function setAside(state) {
  if (state.helpers.aside < 1 || state.tray.length === 0 || !playingOrLost(state)) return state;
  return {
    ...state,
    tray: state.tray.slice(3),
    aside: state.aside.concat(state.tray.slice(0, 3)),
    helpers: { ...state.helpers, aside: state.helpers.aside - 1 },
    last: null,
    status: "playing",
  };
}

// Hands the pictures of the board out again, every tile keeping its id and
// its place (section 4). Returns { board, solution }: the board in the same
// order with new kinds, and the ids in an order in which they can be tapped.
//   1. A taking order for the board's tiles, as in step 1 of deal. Its ids
//      are the solution.
//   2. The kinds on the board: first those with 2 tiles in the tray, then
//      those with 1, then the rest; each group from the lowest kind up, then
//      shuffled with `random`. Each kind is written down as often as it is
//      on the board.
//   3. The tiles of the taking order get the kinds of that list, one after
//      another.
// Tapping the solution in order first completes the kinds in the tray, so it
// wins, unless the tray holds six tiles that all differ. The board and the
// tray it was given are not changed.
export function shuffleDeal(board, tray, random) {
  const order = takingOrder(board, random);

  const onBoard = new Map(); // kind -> how many tiles of it are on the board
  for (const tile of board) onBoard.set(tile.kind, (onBoard.get(tile.kind) || 0) + 1);
  const twos = [];
  const ones = [];
  const rest = [];
  const kinds = Array.from(onBoard.keys()).sort((a, b) => a - b);
  for (const kind of kinds) {
    const inTray = tray.filter((tile) => tile.kind === kind).length;
    if (inTray === 2) twos.push(kind);
    else if (inTray === 1) ones.push(kind);
    else rest.push(kind);
  }
  const list = [];
  for (const group of [twos, ones, rest]) {
    for (const kind of fisherYates(group, random)) {
      for (let n = 0; n < onBoard.get(kind); n += 1) list.push(kind);
    }
  }

  const kindOf = new Map(order.map((tile, i) => [tile, list[i]]));
  return {
    board: board.map((tile) => ({ ...tile, kind: kindOf.get(tile) })),
    solution: order.map((tile) => tile.id),
  };
}

// Shuffle: the board of shuffleDeal takes the place of the board, with one
// Shuffle fewer and no last tap, so Undo cannot go back past it. Works only
// while the stage is being played. Nothing to do when the board holds fewer
// than two kinds: there is nothing to mix.
export function shuffle(state, random) {
  if (state.helpers.shuffle < 1 || state.status !== "playing") return state;
  if (new Set(state.board.map((tile) => tile.kind)).size < 2) return state;
  return {
    ...state,
    board: shuffleDeal(state.board, state.tray, random).board,
    helpers: { ...state.helpers, shuffle: state.helpers.shuffle - 1 },
    last: null,
  };
}
