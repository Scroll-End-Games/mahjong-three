// What each picture's bitmap is drawn from (design-v1_5.md, section 7, "Drawn
// once, as bitmaps" and "The colour classes"). The game draws each of the
// fourteen pictures of tiles.js once as a bitmap, in the look on screen and at
// the size of a tile, and every tile of its kind shows that bitmap: a bitmap
// is drawn once, and after that the browser only copies it.
//
// CLASSES is the table of picture classes: each of the 18 colour classes a
// shape may carry, with the variable of style.css that colours it.
// pictureSvg(svg, colours, filter, size) writes one picture as an SVG of its
// own: its shapes as tiles.js holds them, each class written out as the colour
// that `colours` gives its variable, and its own copy of the paper filter.
// bitmapSize(face, ratio) is the size of a bitmap, in device pixels.
//
// No colour is written out here: app.js reads each one from the variables of
// style.css while the game runs, and copies the filter from index.html. No
// screen code, no document and nothing imported, so that node --test checks
// it. Nothing can change the table by mistake: it is frozen.

export const CLASSES = Object.freeze({
  red: "--pic-red",
  "red deep": "--pic-red-deep",
  "red lite": "--pic-red-lite",
  blue: "--pic-blue",
  "blue deep": "--pic-blue-deep",
  "blue lite": "--pic-blue-lite",
  yellow: "--pic-yellow",
  "yellow deep": "--pic-yellow-deep",
  "yellow lite": "--pic-yellow-lite",
  green: "--pic-green",
  "green deep": "--pic-green-deep",
  "green lite": "--pic-green-lite",
  black: "--pic-black",
  "black deep": "--pic-black-deep",
  "black lite": "--pic-black-lite",
  face: "--face",
  shine: "--shine",
  shade: "--shade",
});

// The frame of a picture (section 7, "The paper shadow"): as large as the
// face, with the picture's 48 box in its middle 74%, as on the tile, so that
// the card and its shadow can reach past the box.
const BOX = 48;
const FRAME = BOX / 0.74; // 64.86486486486487
const PAD = (FRAME - BOX) / 2; // 8.432432432432435
const CLOSE = "</svg>";

// A value written into an attribute: these four can never break the markup.
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// The colour of one class, in the look that `colours` holds.
function colourOf(cls, colours) {
  const name = cls.trim().split(/\s+/).join(" ");
  if (!Object.prototype.hasOwnProperty.call(CLASSES, name)) throw new Error(`bitmaps.js: "${cls}" is not a colour class`);
  const value = colours[CLASSES[name]];
  if (typeof value !== "string") throw new Error(`bitmaps.js: no value is given for ${CLASSES[name]}`);
  return value;
}

// A picture of tiles.js as an SVG of its own, `size` pixels wide and high: the
// opening tag, the filter in <defs>, the picture's string with every class
// written out as its colour, and </svg>. Everything else of the string stays
// as it is, byte for byte.
export function pictureSvg(svg, colours, filter, size) {
  if (typeof svg !== "string" || !svg.startsWith("<svg") || !svg.endsWith(CLOSE)) throw new Error("bitmaps.js: not a picture of tiles.js");
  if (!Number.isInteger(size) || size < 1) throw new Error("bitmaps.js: the size is not a whole number of pixels");
  const picture = svg.slice(svg.indexOf(">") + 1, svg.length - CLOSE.length);
  const painted = picture.replace(/(\s)class="([^"]*)"/g, (all, space, cls) => `${space}color="${escape(colourOf(cls, colours))}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-PAD} ${-PAD} ${FRAME} ${FRAME}"><defs>${filter}</defs>${painted}${CLOSE}`;
}

// The size of a bitmap: the face (in CSS pixels) times 1.12, the most a board
// tile grows in its flight (section 6, move 2), times the device's pixels per
// CSS pixel, rounded up to a whole pixel. Worked out in this order, so that a
// 50 px face at a ratio of 3 gives 168, where 50 * 1.12 * 3 would give 169.
export function bitmapSize(face, ratio) {
  return Math.ceil(face * ratio * 112 / 100);
}
