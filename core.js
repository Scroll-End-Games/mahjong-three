// The rules of Mahjong Three, as plain functions (design-v1_9.md, section 3),
// the dealing that makes every stage one that can be won (section 4), the
// three helpers Undo, Set aside and Shuffle (sections 3 and 4), which tiles
// hide their picture while they are covered (isHidden, section 4), and
// whether a kept game fits its stage's board (fitsStage, section 8), and the
// cell of the board in the room the screen gives it (cellFor, design-v2_1.md,
// section 6, "Board"), and which touches the board holds back (heldBack,
// design-v2_2.md, section 6, "Touch").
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
// With dig above 0 the pick goes deeper: `fresh` keeps the tiles freed by the
// latest removal that freed any, in the order given, as far as they are still
// there; when it is not empty, one number is drawn, and when it is below dig
// the pick is made from `fresh` instead. With dig 0 no number is drawn for
// this, so the order is the one that dealing gave before dig was there.
function takingOrder(tiles, random, dig = 0) {
  const onIt = tiles.map((tile) => tiles.filter((other) => covers(other, tile)).length);
  const taken = tiles.map(() => false);
  const order = [];
  let fresh = [];
  while (order.length < tiles.length) {
    const free = [];
    for (let i = 0; i < tiles.length; i += 1) {
      if (!taken[i] && onIt[i] === 0) free.push(i);
    }
    const next = dig > 0 && fresh.length > 0 && random() < dig ? pick(fresh, random) : pick(free, random);
    taken[next] = true;
    order.push(tiles[next]);
    const freed = [];
    for (let i = 0; i < tiles.length; i += 1) {
      if (covers(tiles[next], tiles[i])) {
        onIt[i] -= 1;
        if (onIt[i] === 0) freed.push(i);
      }
    }
    if (dig > 0) fresh = freed.length > 0 ? freed : fresh.filter((i) => !taken[i]);
  }
  return order;
}

// Deals pictures onto the slots so that the stage can be won (section 4).
// Tile i gets the id i and the place of slot i. Returns { board, solution }:
// tapping the ids of `solution` in that order empties the board and the
// tray, and the tray never holds more than maxLoad tiles after a tap (maxLoad
// is from 2 to 6). dig, from 0 to 1, lays the tiles of a three deeper under
// one another (step 1); with dig 0 a stage deals as it did before dig was
// there. Throws when the number of slots is not a multiple of 3.
export function deal(slots, kinds, maxLoad, random, dig = 0) {
  if (slots.length % 3 !== 0) {
    throw new Error(`deal: ${slots.length} slots is not a multiple of 3`);
  }
  const places = slots.map((slot, i) => ({ id: i, x: slot.x, y: slot.y, z: slot.z }));

  // Step 1, a taking order. Its ids are the solution.
  const solution = takingOrder(places, random, dig).map((tile) => tile.id);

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

// The starting state of a stage: one entry { blocks, kinds, maxLoad, dig } of
// stageFor in stages.js, dealt with makeRandom(seed) and the entry's dig. The
// solution is not kept in the state; dealing the same stage with the same
// seed and dig again gives it back.
export function newGame(stageNumber, seed, stage) {
  const { board } = deal(
    slotsFromBlocks(stage.blocks),
    stage.kinds,
    stage.maxLoad,
    makeRandom(seed),
    stage.dig,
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
//   1. A taking order for the board's tiles, as in step 1 of deal, with dig
//      0. Its ids are the solution.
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

// Hidden tiles (section 4): whether tile `id` of the deal made from `seed`
// hides its picture while it is covered, at the stage's share `hidden`, a
// number from 0 to 1. It depends on the seed and the id alone, so nothing new
// is kept in the save, and Shuffle, which keeps every tile's id, leaves it
// alone. None is hidden at share 0, every one at share 1. The rules do not
// change: the screen asks it which covered tiles show their back.
export function isHidden(seed, id, share) {
  return share > 0 && makeRandom((seed ^ Math.imul(id + 1, 0x9e3779b9)) | 0)() < share;
}

// True when a kept game fits the board of its stage (section 8, "Saving"):
// every tile of the state, on the board, in the tray and set aside, and in
// `last`, lies where slot `id` lies, with the same x, y and z, and no id is
// beyond the slots. A game kept by version 0.1 on a board that has changed
// since does not fit, and its stage starts afresh. The state is not changed.
export function fitsStage(state, slots) {
  const fits = (tile) => {
    if (!Number.isInteger(tile.id) || tile.id < 0 || tile.id >= slots.length) return false;
    const slot = slots[tile.id];
    return slot.x === tile.x && slot.y === tile.y && slot.z === tile.z;
  };
  const allFit = (game) => [game.board, game.tray, game.aside].every((tiles) => tiles.every(fits));
  return allFit(state) && (state.last === null || allFit(state.last));
}

// ---------- the board's room on the screen (section 6, "Board") ----------
// A cell is the step from one tile to the next, in CSS pixels. A tile's face
// is its cell less 2; each layer up lies an eighth of a cell higher (the
// lift); and a tile's sheets reach 13% of its face below it (section 7, "The
// tile"). No screen code here either: the screen measures the board and asks.
export const MOST_CELL = 58; // the largest cell
export const FULL_CELL = 46; // a stage that fits at this cell or a larger one keeps the cell its room gives
export const LEAST_CELL = 22; // the smallest cell a stage shrinks to
export const GAP = 2; // between two neighbours: a face is its cell less this
const SHEETS = 0.13; // the sheets under a face, as a share of the face

// The smallest and largest x, y and z of a stage's slots, their number, and
// the smallest and largest 4y - z, which order the tiles from the one drawn
// highest to the one drawn lowest: half a cell lower for each y, an eighth
// of a cell higher for each layer. From all the slots of the stage, so that
// nothing moves as the board empties.
export function extentOf(slots) {
  const of = (pick) => slots.map(pick);
  const xs = of((slot) => slot.x);
  const ys = of((slot) => slot.y);
  const ts = of((slot) => 4 * slot.y - slot.z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
    maxZ: Math.max(...of((slot) => slot.z)),
    minT: Math.min(...ts),
    maxT: Math.max(...ts),
    count: slots.length,
  };
}

// Where the place of x = 0, y = 0 on layer 0 lies in a board of this width
// and height at this cell, counted from the board's top left, so that the
// stage lies centred by its own width and height; the lift of its highest
// layer moves it down by half.
export function originOf(extent, width, height, cell) {
  const w = ((extent.maxX + 2 - extent.minX) / 2) * cell;
  const h = ((extent.maxY + 2 - extent.minY) / 2) * cell;
  return {
    x0: (width - w) / 2 - (extent.minX / 2) * cell,
    y0: (height - h) / 2 - (extent.minY / 2) * cell + (extent.maxZ * cell) / 16,
  };
}

// True when every tile of the stage, its sheets included, lies inside a board
// of this width and height at this cell.
export function fitsBoard(extent, width, height, cell) {
  const { x0, y0 } = originOf(extent, width, height, cell);
  const face = cell - GAP;
  const left = x0 + (extent.minX / 2) * cell + 1;
  const right = x0 + (extent.maxX / 2) * cell + 1 + face;
  const top = y0 + (extent.minT / 8) * cell + 1;
  const bottom = y0 + (extent.maxT / 8) * cell + 1 + face * (1 + SHEETS);
  return left >= 0 && right <= width && top >= 0 && bottom <= height;
}

// The cell of a stage in a board of this width and height. `room` is the
// cell the room gives: the smallest of 58 px, a seventh of the width and a
// ninth of the height, rounded down to a whole pixel, and never under 46.
// `cell` is room wherever the stage fits at it; else the largest whole cell
// below it at which the stage fits, never under 22; and 0 when not even 22
// is enough.
export function cellFor(extent, width, height) {
  const room = Math.max(FULL_CELL, Math.floor(Math.min(MOST_CELL, width / 7, height / 9)));
  for (let cell = room; cell >= LEAST_CELL; cell -= 1) {
    if (fitsBoard(extent, width, height, cell)) return { room, cell };
  }
  return { room, cell: 0 };
}

// A touch that lands too soon (design-v2_2.md, section 6, "Touch"): on a
// screen that has just changed under the finger, a touch takes no tile. CALM
// is how long, in ms: less than anyone needs to see a tile that has just come
// free and decide on it.
export const CALM = 300;

// Whether the board holds a touch back. touch is { x, y, at }: where it lands,
// in CSS pixels, and when, in ms as performance.now() gives them. It is held
// back when it lands before calmUntil, which the screen sets to CALM after a
// panel or the menu has closed; or when took, the last touch that took a tile
// ({ x, y, at }, or null), came less than CALM before it and lies at most
// reach px from it, as a finger that bounces or taps twice. Quick taps on
// different tiles are never held back.
export function heldBack(touch, took, calmUntil, reach) {
  if (touch.at < calmUntil) return true;
  if (took === null) return false;
  return touch.at - took.at < CALM && Math.hypot(touch.x - took.x, touch.y - took.y) <= reach;
}
