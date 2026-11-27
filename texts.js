// Every word on the screen of Mahjong Three, and its version (design-v1_2.md,
// sections 2 and 8). app.js puts them into the page with textContent, never
// as markup. The pictures' names, which a tile carries as its label, are in
// tiles.js (section 6). The data is frozen, so no code can change a word by
// mistake. Nothing is imported.

function freeze(value) {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const texts = freeze({
  name: "Mahjong Three",
  version: "0.1.0",

  // the header and the helpers
  stage: "Stage",
  menu: "Menu",
  undo: "Undo",
  setAside: "Set aside",
  shuffle: "Shuffle",

  // the menu (section 8)
  restart: "Restart stage",
  howToPlay: "How to play",
  howToPlayLines: [
    "Tap a light tile to move it into the tray.",
    "Three the same in the tray disappear.",
    "Clear the board before the tray fills up.",
  ],
  homeScreen: "Add to home screen",
  homeAndroid: "Android: open the browser’s menu and tap “Add to Home screen” or “Install app”.",
  homeIphone: "iPhone: in Safari, tap the Share button, then “Add to Home Screen”. Play from the home screen: your game is kept there, even after a week away.",
  sound: "Sound",
  vibration: "Vibration",
  vibrationNote: "Android",
  darkLook: "Dark look",

  // the panels (section 6)
  cleared: "Stage cleared",
  clearedText: "The board is empty. Well played.",
  nextStage: "Next stage",
  trayFull: "Tray full",
  trayFullText: "No three the same fit in. A helper can make room, or try the stage again.",
  tryAgain: "Try again",
  play: "Play",
});
