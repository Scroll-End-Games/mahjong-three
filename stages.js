// The ten stages of Mahjong Three as data (design-v1_2.md, section 5), and
// stageFor, the entry for any stage number: after stage 10 the five largest
// boards come round again at the hardest setting (brief-v1_4.md, rule 9).
// Nothing is imported: core.js deals an entry with newGame.
//
// An entry is { blocks, kinds, maxLoad }. A block is [x, y, cols, rows, z]:
// cols by rows tiles lying edge to edge from (x, y) on layer z, as
// slotsFromBlocks in core.js turns them into slots. x and y count half tiles,
// so a block at an odd x or y lies half a tile off a block at even ones.
// Every board is a shape of our own, at most 7 tiles across and 8 down, and
// test/stages.test.js checks each against the rules of section 5.

// Freezes the data all the way down, so no code can change a stage by mistake.
function freeze(value) {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const stages = freeze([
  // Stage 1: a low block, four by three, with three by two on top
  {
    blocks: [
      [0, 0, 4, 3, 0],
      [1, 1, 3, 2, 1],
    ],
    kinds: 4,
    maxLoad: 2,
  },
  // Stage 2: a cross that rises to its middle
  {
    blocks: [
      [6, 0, 1, 3, 0], [0, 6, 7, 1, 0], [6, 8, 1, 3, 0],
      [6, 2, 1, 2, 1], [2, 6, 5, 1, 1], [6, 8, 1, 2, 1],
      [6, 4, 1, 1, 2], [4, 6, 3, 1, 2], [6, 8, 1, 1, 2],
    ],
    kinds: 5,
    maxLoad: 3,
  },
  // Stage 3: two towers
  {
    blocks: [
      [0, 0, 2, 6, 0], [8, 0, 2, 6, 0],
      [1, 1, 1, 5, 1], [9, 1, 1, 5, 1],
      [1, 5, 1, 1, 2], [9, 5, 1, 1, 2],
    ],
    kinds: 6,
    maxLoad: 3,
  },
  // Stage 4: a diamond with a small diamond on top
  {
    blocks: [
      [6, 0, 1, 1, 0], [4, 2, 3, 1, 0], [2, 4, 5, 1, 0], [0, 6, 7, 1, 0], [2, 8, 5, 1, 0],
      [4, 10, 3, 1, 0], [6, 12, 1, 1, 0],
      [4, 3, 3, 1, 1], [2, 5, 5, 2, 1], [4, 9, 3, 1, 1],
      [6, 4, 1, 1, 2], [5, 6, 2, 1, 2], [6, 8, 1, 1, 2],
    ],
    kinds: 7,
    maxLoad: 4,
  },
  // Stage 5: steps going up to the top right
  {
    blocks: [
      [10, 0, 2, 1, 0], [6, 2, 4, 1, 0], [4, 4, 5, 2, 0], [0, 8, 7, 2, 0],
      [10, 0, 2, 1, 1], [6, 2, 4, 1, 1], [4, 4, 5, 2, 1],
      [10, 0, 2, 1, 2], [6, 2, 4, 1, 2],
      [10, 0, 2, 1, 3],
    ],
    kinds: 8,
    maxLoad: 4,
  },
  // Stage 6: an hourglass
  {
    blocks: [
      [0, 0, 7, 1, 0], [2, 2, 5, 1, 0], [4, 4, 3, 1, 0], [6, 6, 1, 1, 0], [4, 8, 3, 1, 0],
      [2, 10, 5, 1, 0], [0, 12, 7, 1, 0],
      [2, 1, 5, 1, 1], [4, 3, 3, 1, 1], [6, 5, 1, 2, 1], [4, 9, 3, 1, 1], [2, 11, 5, 1, 1],
      [2, 2, 5, 1, 2], [6, 4, 1, 1, 2], [6, 8, 1, 1, 2], [2, 10, 5, 1, 2],
      [6, 3, 1, 1, 3], [6, 9, 1, 1, 3],
    ],
    kinds: 9,
    maxLoad: 4,
  },
  // Stage 7: a ring with its inner edge raised
  {
    blocks: [
      [0, 0, 7, 2, 0], [0, 4, 2, 3, 0], [10, 4, 2, 3, 0], [0, 10, 7, 2, 0],
      [2, 2, 5, 1, 1], [2, 4, 1, 3, 1], [10, 4, 1, 3, 1], [2, 10, 5, 1, 1],
      [3, 3, 4, 1, 2], [3, 5, 1, 2, 2], [9, 5, 1, 2, 2], [3, 9, 4, 1, 2],
      [6, 2, 1, 1, 3], [2, 6, 1, 1, 3], [10, 6, 1, 1, 3], [6, 10, 1, 1, 3],
    ],
    kinds: 10,
    maxLoad: 5,
  },
  // Stage 8: an arch
  {
    blocks: [
      [0, 0, 7, 3, 0], [0, 6, 2, 5, 0], [10, 6, 2, 5, 0],
      [1, 1, 6, 2, 1], [1, 5, 1, 5, 1], [11, 5, 1, 5, 1],
      [2, 2, 5, 1, 2], [1, 6, 1, 4, 2], [11, 6, 1, 4, 2],
      [4, 1, 3, 2, 3],
      [5, 2, 2, 1, 4],
    ],
    kinds: 11,
    maxLoad: 5,
  },
  // Stage 9: a heart
  {
    blocks: [
      [1, 0, 2, 1, 0], [9, 0, 2, 1, 0], [0, 2, 7, 3, 0], [1, 8, 6, 1, 0], [2, 10, 5, 1, 0],
      [4, 12, 3, 1, 0], [6, 14, 1, 1, 0],
      [1, 1, 2, 1, 1], [9, 1, 2, 1, 1], [1, 3, 6, 3, 1], [3, 9, 4, 1, 1], [5, 11, 2, 1, 1],
      [2, 2, 1, 1, 2], [10, 2, 1, 1, 2], [2, 4, 5, 2, 2], [4, 8, 3, 1, 2], [6, 10, 1, 1, 2],
      [2, 2, 1, 1, 3], [10, 2, 1, 1, 3], [3, 5, 4, 1, 3], [5, 7, 2, 1, 3],
      [2, 2, 1, 1, 4], [10, 2, 1, 1, 4], [6, 4, 1, 2, 4],
    ],
    kinds: 12,
    maxLoad: 5,
  },
  // Stage 10: a crown with three tall points
  {
    blocks: [
      [0, 0, 1, 1, 0], [6, 0, 1, 1, 0], [12, 0, 1, 1, 0], [0, 2, 2, 1, 0], [5, 2, 2, 1, 0],
      [10, 2, 2, 1, 0], [0, 4, 7, 5, 0],
      [0, 0, 1, 1, 1], [6, 0, 1, 1, 1], [12, 0, 1, 1, 1], [2, 2, 1, 1, 1], [10, 2, 1, 1, 1],
      [6, 3, 1, 1, 1], [1, 5, 6, 4, 1],
      [0, 0, 1, 1, 2], [6, 0, 1, 1, 2], [12, 0, 1, 1, 2], [2, 2, 1, 1, 2], [10, 2, 1, 1, 2],
      [2, 6, 5, 3, 2],
      [0, 0, 1, 1, 3], [6, 0, 1, 1, 3], [12, 0, 1, 1, 3], [3, 7, 4, 2, 3],
      [0, 0, 1, 1, 4], [6, 0, 1, 1, 4], [12, 0, 1, 1, 4],
    ],
    kinds: 14,
    maxLoad: 6,
  },
]);

// From stage 11 on: the boards of stages 6 to 10, the five largest, each with
// 14 kinds and maxLoad 6, the hardest setting.
const endless = freeze(stages.slice(5).map((stage) => ({ blocks: stage.blocks, kinds: 14, maxLoad: 6 })));

// The entry for stage n, a whole number from 1. Up to stage 10 it is
// stages[n - 1]. From stage 11 on it is the board of stage 6, 7, 8, 9, 10,
// round and round, each with 14 kinds and maxLoad 6: stage 16 is the board of
// stage 6 again.
export function stageFor(n) {
  if (n <= 10) return stages[n - 1];
  return endless[(n - 11) % 5];
}
