// The stages of Mahjong Three as data (design-v2_0.md, section 5): `boards`,
// the nineteen boards of our own, each a list of blocks under its name;
// `ladder`, the thirty stages of one curve of difficulty, each
// { board, kinds, maxLoad, dig, hidden } with its board by name; and
// stageFor, the entry for any stage number. Stages 1 to 15 are built on nine
// boards; from stage 16 on the boards are built from piles and small groups
// (task 13c3): a pile is tiles lying straight on one another, of which only
// the top one shows its picture. From stage 17 on a share of the covered
// tiles hides its picture as well, and from stage 31 on four boards come
// round (brief-v1_7.md, rule 9). Nothing is imported: core.js deals an entry
// with newGame.
//
// An entry of stageFor is { blocks, kinds, maxLoad, dig, hidden }. A block is
// [x, y, cols, rows, z]: cols by rows tiles lying edge to edge from (x, y) on
// layer z, as slotsFromBlocks in core.js turns them into slots. x and y count
// half tiles, so a block at an odd x or y lies half a tile off a block at even
// ones. dig is how often the dealing goes on among the tiles its last pick
// freed, so that the tiles of a three lie deeper under one another; hidden is
// the share of tiles that show no picture while they are covered (core.js,
// deal and isHidden; design section 4). Every board is a shape of our own, at
// most 7 tiles across and 8 down, and test/stages.test.js checks each against
// the rules of section 5. Every board is written block for block in the order
// the curve was measured with (_tools/curve/): a block moved would deal other
// games. The nine boards of stages 1 to 15 are those of the first curve of
// version 0.2; the ten from stage 16 on are those of _tools/curve/piles.mjs,
// written out with each pile or small mound on a line of its own, lowest
// layer first.

// Freezes the data all the way down, so no code can change a stage by mistake.
function freeze(value) {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const boards = freeze({
  // Two low towers, a short version of the two towers
  lowTowers: [
    [0, 0, 2, 4, 0], [8, 0, 2, 4, 0],
    [1, 1, 1, 3, 1], [9, 1, 1, 3, 1],
    [1, 3, 1, 1, 2], [9, 3, 1, 1, 2],
  ],
  // A cross that rises to its middle
  cross: [
    [6, 0, 1, 3, 0], [0, 6, 7, 1, 0], [6, 8, 1, 3, 0],
    [6, 2, 1, 2, 1], [2, 6, 5, 1, 1], [6, 8, 1, 2, 1],
    [6, 4, 1, 1, 2], [4, 6, 3, 1, 2], [6, 8, 1, 1, 2],
  ],
  // Two towers
  towers: [
    [0, 0, 2, 6, 0], [8, 0, 2, 6, 0],
    [1, 1, 1, 5, 1], [9, 1, 1, 5, 1],
    [1, 5, 1, 1, 2], [9, 5, 1, 1, 2],
  ],
  // A diamond with a small diamond on top
  diamond: [
    [6, 0, 1, 1, 0], [4, 2, 3, 1, 0], [2, 4, 5, 1, 0], [0, 6, 7, 1, 0], [2, 8, 5, 1, 0],
    [4, 10, 3, 1, 0], [6, 12, 1, 1, 0],
    [4, 3, 3, 1, 1], [2, 5, 5, 2, 1], [4, 9, 3, 1, 1],
    [6, 4, 1, 1, 2], [5, 6, 2, 1, 2], [6, 8, 1, 1, 2],
  ],
  // An hourglass
  hourglass: [
    [0, 0, 7, 1, 0], [2, 2, 5, 1, 0], [4, 4, 3, 1, 0], [6, 6, 1, 1, 0], [4, 8, 3, 1, 0],
    [2, 10, 5, 1, 0], [0, 12, 7, 1, 0],
    [2, 1, 5, 1, 1], [4, 3, 3, 1, 1], [6, 5, 1, 2, 1], [4, 9, 3, 1, 1], [2, 11, 5, 1, 1],
    [2, 2, 5, 1, 2], [6, 4, 1, 1, 2], [6, 8, 1, 1, 2], [2, 10, 5, 1, 2],
    [6, 3, 1, 1, 3], [6, 9, 1, 1, 3],
  ],
  // A ring with its inner edge raised
  ring: [
    [0, 0, 7, 2, 0], [0, 4, 2, 3, 0], [10, 4, 2, 3, 0], [0, 10, 7, 2, 0],
    [2, 2, 5, 1, 1], [2, 4, 1, 3, 1], [10, 4, 1, 3, 1], [2, 10, 5, 1, 1],
    [3, 3, 4, 1, 2], [3, 5, 1, 2, 2], [9, 5, 1, 2, 2], [3, 9, 4, 1, 2],
    [6, 2, 1, 1, 3], [2, 6, 1, 1, 3], [10, 6, 1, 1, 3], [6, 10, 1, 1, 3],
  ],
  // An arch
  arch: [
    [0, 0, 7, 3, 0], [0, 6, 2, 5, 0], [10, 6, 2, 5, 0],
    [1, 1, 6, 2, 1], [1, 5, 1, 5, 1], [11, 5, 1, 5, 1],
    [2, 2, 5, 1, 2], [1, 6, 1, 4, 2], [11, 6, 1, 4, 2],
    [4, 1, 3, 2, 3],
    [5, 2, 2, 1, 4],
  ],
  // A heart
  heart: [
    [1, 0, 2, 1, 0], [9, 0, 2, 1, 0], [0, 2, 7, 3, 0], [1, 8, 6, 1, 0], [2, 10, 5, 1, 0],
    [4, 12, 3, 1, 0], [6, 14, 1, 1, 0],
    [1, 1, 2, 1, 1], [9, 1, 2, 1, 1], [1, 3, 6, 3, 1], [3, 9, 4, 1, 1], [5, 11, 2, 1, 1],
    [2, 2, 1, 1, 2], [10, 2, 1, 1, 2], [2, 4, 5, 2, 2], [4, 8, 3, 1, 2], [6, 10, 1, 1, 2],
    [2, 2, 1, 1, 3], [10, 2, 1, 1, 3], [3, 5, 4, 1, 3], [5, 7, 2, 1, 3],
    [2, 2, 1, 1, 4], [10, 2, 1, 1, 4], [6, 4, 1, 2, 4],
  ],
  // A crown with three tall points
  crown: [
    [0, 0, 1, 1, 0], [6, 0, 1, 1, 0], [12, 0, 1, 1, 0], [0, 2, 2, 1, 0], [5, 2, 2, 1, 0],
    [10, 2, 2, 1, 0], [0, 4, 7, 5, 0],
    [0, 0, 1, 1, 1], [6, 0, 1, 1, 1], [12, 0, 1, 1, 1], [2, 2, 1, 1, 1], [10, 2, 1, 1, 1],
    [6, 3, 1, 1, 1], [1, 5, 6, 4, 1],
    [0, 0, 1, 1, 2], [6, 0, 1, 1, 2], [12, 0, 1, 1, 2], [2, 2, 1, 1, 2], [10, 2, 1, 1, 2],
    [2, 6, 5, 3, 2],
    [0, 0, 1, 1, 3], [6, 0, 1, 1, 3], [12, 0, 1, 1, 3], [3, 7, 4, 2, 3],
    [0, 0, 1, 1, 4], [6, 0, 1, 1, 4], [12, 0, 1, 1, 4],
  ],
  // The well: a tall mound ringed by piles
  well: [
    [3, 3, 4, 5, 0], [4, 4, 3, 4, 1], [5, 5, 2, 3, 2], [6, 6, 1, 2, 3],
    [0, 0, 1, 1, 0], [0, 0, 1, 1, 1], [0, 0, 1, 1, 2], [0, 0, 1, 1, 3],
    [12, 0, 1, 1, 0], [12, 0, 1, 1, 1], [12, 0, 1, 1, 2], [12, 0, 1, 1, 3],
    [0, 14, 1, 1, 0], [0, 14, 1, 1, 1], [0, 14, 1, 1, 2], [0, 14, 1, 1, 3],
    [12, 14, 1, 1, 0], [12, 14, 1, 1, 1], [12, 14, 1, 1, 2], [12, 14, 1, 1, 3],
    [0, 7, 1, 1, 0], [0, 7, 1, 1, 1], [0, 7, 1, 1, 2], [0, 7, 1, 1, 3], [0, 7, 1, 1, 4],
    [12, 7, 1, 1, 0], [12, 7, 1, 1, 1], [12, 7, 1, 1, 2], [12, 7, 1, 1, 3], [12, 7, 1, 1, 4],
    [6, 0, 1, 1, 0], [6, 0, 1, 1, 1], [6, 0, 1, 1, 2],
    [6, 14, 1, 1, 0], [6, 14, 1, 1, 1], [6, 14, 1, 1, 2],
  ],
  // The castle: a wall two tiles thick, three towers of piles above it, and a keep below
  castle: [
    [0, 4, 7, 1, 0],
    [0, 4, 7, 1, 1],
    [0, 0, 1, 1, 0], [0, 0, 1, 1, 1], [0, 0, 1, 1, 2], [0, 0, 1, 1, 3],
    [6, 0, 1, 1, 0], [6, 0, 1, 1, 1], [6, 0, 1, 1, 2], [6, 0, 1, 1, 3], [6, 0, 1, 1, 4], [6, 0, 1, 1, 5],
    [12, 0, 1, 1, 0], [12, 0, 1, 1, 1], [12, 0, 1, 1, 2], [12, 0, 1, 1, 3],
    [3, 7, 4, 4, 0], [4, 8, 3, 3, 1], [5, 9, 2, 2, 2],
  ],
  // Three hills, with piles in the valleys between them
  hills: [
    [4, 0, 3, 3, 0], [5, 1, 2, 2, 1], [6, 2, 1, 1, 2],
    [0, 8, 3, 3, 0], [1, 9, 2, 2, 1], [2, 10, 1, 1, 2],
    [8, 8, 3, 3, 0], [9, 9, 2, 2, 1], [10, 10, 1, 1, 2],
    [0, 4, 1, 1, 0], [0, 4, 1, 1, 1], [0, 4, 1, 1, 2], [0, 4, 1, 1, 3],
    [12, 4, 1, 1, 0], [12, 4, 1, 1, 1], [12, 4, 1, 1, 2], [12, 4, 1, 1, 3],
    [6, 8, 1, 1, 0], [6, 8, 1, 1, 1], [6, 8, 1, 1, 2], [6, 8, 1, 1, 3], [6, 8, 1, 1, 4],
    [6, 12, 1, 1, 0], [6, 12, 1, 1, 1], [6, 12, 1, 1, 2], [6, 12, 1, 1, 3], [6, 12, 1, 1, 4],
  ],
  // The stairs: a stair of piles rising from the lower left, a hill in each other corner
  stairs: [
    [0, 12, 1, 1, 0], [0, 12, 1, 1, 1],
    [2, 10, 1, 1, 0], [2, 10, 1, 1, 1], [2, 10, 1, 1, 2],
    [4, 8, 1, 1, 0], [4, 8, 1, 1, 1], [4, 8, 1, 1, 2], [4, 8, 1, 1, 3],
    [6, 6, 1, 1, 0], [6, 6, 1, 1, 1], [6, 6, 1, 1, 2], [6, 6, 1, 1, 3], [6, 6, 1, 1, 4],
    [8, 4, 1, 1, 0], [8, 4, 1, 1, 1], [8, 4, 1, 1, 2], [8, 4, 1, 1, 3], [8, 4, 1, 1, 4], [8, 4, 1, 1, 5],
    [10, 2, 1, 1, 0], [10, 2, 1, 1, 1], [10, 2, 1, 1, 2], [10, 2, 1, 1, 3], [10, 2, 1, 1, 4],
    [12, 0, 1, 1, 0], [12, 0, 1, 1, 1], [12, 0, 1, 1, 2], [12, 0, 1, 1, 3],
    [0, 0, 3, 3, 0], [1, 1, 2, 2, 1], [2, 2, 1, 1, 2],
    [8, 8, 3, 3, 0], [9, 9, 2, 2, 1], [10, 10, 1, 1, 2],
  ],
  // The lanterns: a beam, two rows of lanterns hanging under it, and the ground
  lanterns: [
    [0, 0, 7, 1, 0],
    [1, 0, 6, 1, 1],
    [0, 3, 1, 1, 0], [0, 3, 1, 1, 1], [0, 3, 1, 1, 2], [0, 3, 1, 1, 3],
    [4, 3, 1, 1, 0], [4, 3, 1, 1, 1], [4, 3, 1, 1, 2], [4, 3, 1, 1, 3], [4, 3, 1, 1, 4],
    [8, 3, 1, 1, 0], [8, 3, 1, 1, 1], [8, 3, 1, 1, 2], [8, 3, 1, 1, 3], [8, 3, 1, 1, 4],
    [12, 3, 1, 1, 0], [12, 3, 1, 1, 1], [12, 3, 1, 1, 2], [12, 3, 1, 1, 3],
    [2, 7, 1, 1, 0], [2, 7, 1, 1, 1], [2, 7, 1, 1, 2], [2, 7, 1, 1, 3],
    [6, 7, 1, 1, 0], [6, 7, 1, 1, 1], [6, 7, 1, 1, 2], [6, 7, 1, 1, 3],
    [10, 7, 1, 1, 0], [10, 7, 1, 1, 1], [10, 7, 1, 1, 2], [10, 7, 1, 1, 3],
    [1, 11, 6, 2, 0], [2, 12, 5, 1, 1],
  ],
  // The comb: a bar, and seven teeth of piles under it
  comb: [
    [0, 0, 7, 2, 0], [1, 1, 6, 1, 1],
    [0, 5, 1, 1, 0], [0, 5, 1, 1, 1],
    [2, 5, 1, 1, 0], [2, 5, 1, 1, 1], [2, 5, 1, 1, 2],
    [4, 5, 1, 1, 0], [4, 5, 1, 1, 1], [4, 5, 1, 1, 2], [4, 5, 1, 1, 3],
    [6, 5, 1, 1, 0], [6, 5, 1, 1, 1], [6, 5, 1, 1, 2], [6, 5, 1, 1, 3],
    [8, 5, 1, 1, 0], [8, 5, 1, 1, 1], [8, 5, 1, 1, 2], [8, 5, 1, 1, 3],
    [10, 5, 1, 1, 0], [10, 5, 1, 1, 1], [10, 5, 1, 1, 2],
    [12, 5, 1, 1, 0], [12, 5, 1, 1, 1],
  ],
  // The candles: five tall piles above a low base
  candles: [
    [0, 10, 7, 2, 0], [1, 11, 6, 1, 1],
    [0, 5, 1, 1, 0], [0, 5, 1, 1, 1], [0, 5, 1, 1, 2], [0, 5, 1, 1, 3], [0, 5, 1, 1, 4],
    [3, 4, 1, 1, 0], [3, 4, 1, 1, 1], [3, 4, 1, 1, 2], [3, 4, 1, 1, 3], [3, 4, 1, 1, 4], [3, 4, 1, 1, 5],
    [6, 5, 1, 1, 0], [6, 5, 1, 1, 1], [6, 5, 1, 1, 2], [6, 5, 1, 1, 3], [6, 5, 1, 1, 4], [6, 5, 1, 1, 5],
    [9, 4, 1, 1, 0], [9, 4, 1, 1, 1], [9, 4, 1, 1, 2], [9, 4, 1, 1, 3], [9, 4, 1, 1, 4], [9, 4, 1, 1, 5],
    [12, 5, 1, 1, 0], [12, 5, 1, 1, 1], [12, 5, 1, 1, 2], [12, 5, 1, 1, 3], [12, 5, 1, 1, 4],
  ],
  // The necklace: a string of piles, and a pendant below
  necklace: [
    [2, 0, 1, 1, 0], [2, 0, 1, 1, 1], [2, 0, 1, 1, 2], [2, 0, 1, 1, 3],
    [6, 0, 1, 1, 0], [6, 0, 1, 1, 1], [6, 0, 1, 1, 2], [6, 0, 1, 1, 3],
    [10, 0, 1, 1, 0], [10, 0, 1, 1, 1], [10, 0, 1, 1, 2], [10, 0, 1, 1, 3],
    [0, 4, 1, 1, 0], [0, 4, 1, 1, 1], [0, 4, 1, 1, 2], [0, 4, 1, 1, 3],
    [12, 4, 1, 1, 0], [12, 4, 1, 1, 1], [12, 4, 1, 1, 2], [12, 4, 1, 1, 3],
    [0, 8, 1, 1, 0], [0, 8, 1, 1, 1], [0, 8, 1, 1, 2], [0, 8, 1, 1, 3],
    [12, 8, 1, 1, 0], [12, 8, 1, 1, 1], [12, 8, 1, 1, 2], [12, 8, 1, 1, 3],
    [4, 10, 3, 3, 0], [5, 11, 2, 2, 1], [6, 12, 1, 1, 2],
  ],
  // The flower: six petals of piles around a small mound
  flower: [
    [4, 5, 3, 3, 0], [5, 6, 2, 2, 1], [6, 7, 1, 1, 2],
    [6, 0, 1, 1, 0], [6, 0, 1, 1, 1], [6, 0, 1, 1, 2], [6, 0, 1, 1, 3], [6, 0, 1, 1, 4],
    [6, 13, 1, 1, 0], [6, 13, 1, 1, 1], [6, 13, 1, 1, 2], [6, 13, 1, 1, 3], [6, 13, 1, 1, 4],
    [0, 3, 1, 1, 0], [0, 3, 1, 1, 1], [0, 3, 1, 1, 2], [0, 3, 1, 1, 3], [0, 3, 1, 1, 4],
    [12, 3, 1, 1, 0], [12, 3, 1, 1, 1], [12, 3, 1, 1, 2], [12, 3, 1, 1, 3], [12, 3, 1, 1, 4],
    [0, 10, 1, 1, 0], [0, 10, 1, 1, 1], [0, 10, 1, 1, 2], [0, 10, 1, 1, 3], [0, 10, 1, 1, 4],
    [12, 10, 1, 1, 0], [12, 10, 1, 1, 1], [12, 10, 1, 1, 2], [12, 10, 1, 1, 3], [12, 10, 1, 1, 4], [12, 10, 1, 1, 5],
  ],
  // The arrow: a point of piles, a shaft of one pile, and a base
  arrow: [
    [6, 0, 1, 1, 0], [6, 0, 1, 1, 1], [6, 0, 1, 1, 2], [6, 0, 1, 1, 3], [6, 0, 1, 1, 4],
    [4, 2, 1, 1, 0], [4, 2, 1, 1, 1], [4, 2, 1, 1, 2], [4, 2, 1, 1, 3],
    [8, 2, 1, 1, 0], [8, 2, 1, 1, 1], [8, 2, 1, 1, 2], [8, 2, 1, 1, 3],
    [2, 4, 1, 1, 0], [2, 4, 1, 1, 1], [2, 4, 1, 1, 2], [2, 4, 1, 1, 3],
    [10, 4, 1, 1, 0], [10, 4, 1, 1, 1], [10, 4, 1, 1, 2], [10, 4, 1, 1, 3],
    [0, 6, 1, 1, 0], [0, 6, 1, 1, 1], [0, 6, 1, 1, 2],
    [12, 6, 1, 1, 0], [12, 6, 1, 1, 1], [12, 6, 1, 1, 2],
    [6, 7, 1, 1, 0], [6, 7, 1, 1, 1], [6, 7, 1, 1, 2], [6, 7, 1, 1, 3],
    [3, 11, 4, 2, 0], [4, 12, 3, 1, 1],
  ],
});

// The thirty stages of the curve, the table of section 5 row by row: the
// board by its name, the kinds, maxLoad, dig and hidden.
export const ladder = freeze([
  { board: "lowTowers", kinds: 6, maxLoad: 3, dig: 0, hidden: 0 }, // 1
  { board: "cross", kinds: 8, maxLoad: 4, dig: 0, hidden: 0 },
  { board: "towers", kinds: 8, maxLoad: 4, dig: 0, hidden: 0 },
  { board: "diamond", kinds: 10, maxLoad: 5, dig: 0.3, hidden: 0 },
  { board: "hourglass", kinds: 10, maxLoad: 5, dig: 0, hidden: 0 }, // 5
  { board: "ring", kinds: 11, maxLoad: 5, dig: 0.3, hidden: 0 },
  { board: "arch", kinds: 11, maxLoad: 5, dig: 0, hidden: 0 },
  { board: "crown", kinds: 12, maxLoad: 6, dig: 0, hidden: 0 },
  { board: "heart", kinds: 12, maxLoad: 6, dig: 0, hidden: 0 },
  { board: "arch", kinds: 14, maxLoad: 6, dig: 0, hidden: 0 }, // 10
  { board: "crown", kinds: 14, maxLoad: 6, dig: 0.3, hidden: 0 },
  { board: "heart", kinds: 14, maxLoad: 6, dig: 0, hidden: 0 },
  { board: "arch", kinds: 14, maxLoad: 6, dig: 0.3, hidden: 0 },
  { board: "crown", kinds: 14, maxLoad: 6, dig: 0.9, hidden: 0 },
  { board: "heart", kinds: 14, maxLoad: 6, dig: 0.3, hidden: 0 }, // 15
  { board: "well", kinds: 14, maxLoad: 6, dig: 0.6, hidden: 0 }, // 16: piles and small groups from here on
  { board: "castle", kinds: 14, maxLoad: 6, dig: 0.8, hidden: 0.15 }, // 17: the first hidden tiles
  { board: "hills", kinds: 14, maxLoad: 6, dig: 0.9, hidden: 0.3 },
  { board: "stairs", kinds: 14, maxLoad: 6, dig: 0.2, hidden: 0.3 },
  { board: "lanterns", kinds: 14, maxLoad: 6, dig: 0.5, hidden: 0.3 }, // 20
  { board: "comb", kinds: 14, maxLoad: 6, dig: 0.6, hidden: 0.3 },
  { board: "candles", kinds: 14, maxLoad: 6, dig: 0, hidden: 0.3 },
  { board: "necklace", kinds: 14, maxLoad: 6, dig: 0.1, hidden: 0.3 },
  { board: "stairs", kinds: 14, maxLoad: 6, dig: 0.6, hidden: 0.3 },
  { board: "flower", kinds: 14, maxLoad: 6, dig: 0, hidden: 0.3 }, // 25
  { board: "arrow", kinds: 14, maxLoad: 6, dig: 0.3, hidden: 0.3 },
  { board: "candles", kinds: 14, maxLoad: 6, dig: 0.25, hidden: 0.3 },
  { board: "stairs", kinds: 14, maxLoad: 6, dig: 0.9, hidden: 0.45 },
  { board: "necklace", kinds: 14, maxLoad: 6, dig: 0.5, hidden: 0.45 },
  { board: "flower", kinds: 14, maxLoad: 6, dig: 0.3, hidden: 0.45 }, // 30
]);

// From stage 31 on: these four boards come round, each with its own dig, 14
// kinds, maxLoad 6 and hidden 0.45.
const round = freeze([
  { board: "arrow", dig: 0.6 },
  { board: "candles", dig: 0.4 },
  { board: "necklace", dig: 0.6 },
  { board: "flower", dig: 0.3 },
]);

// A row of the table as an entry of stageFor, with the blocks of its board.
const entryOf = ({ board, kinds, maxLoad, dig, hidden }) => freeze({ blocks: boards[board], kinds, maxLoad, dig, hidden });

const entries = freeze(ladder.map(entryOf));

// The entry { blocks, kinds, maxLoad, dig, hidden } for stage n, a whole
// number from 1. Up to stage 30 it is row n of the ladder. From stage 31 on
// it is place (n - 31) mod 4 of the round above, with hidden 0.45.
export function stageFor(n) {
  if (n <= entries.length) return entries[n - 1];
  const { board, dig } = round[(n - 31) % round.length];
  return entryOf({ board, kinds: 14, maxLoad: 6, dig, hidden: 0.45 });
}
