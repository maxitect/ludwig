import type { PuzzleTypeKey } from "./registry";

const ids = Array.from(
  { length: 6 },
  (_, i) => `00000000-0000-4000-8000-00000000000${i + 1}`,
);

const grid = (rows: number, cols: number) =>
  Array.from({ length: rows * cols }, (_, i) => ({
    row: Math.floor(i / cols),
    col: i % cols,
  }));


/** Built-in payloads, one per type, drawn as a motif for types with nothing published. Parsed by each type's `payloadSchema` before use. */
export const samplePayloads: Record<PuzzleTypeKey, unknown> = {
  accusation: {
    brief: "Three names, three means, three hours. Only one of each holds.",
    options: [
      { id: ids[0], kind: "who", label: "The porter" },
      { id: ids[1], kind: "who", label: "The cook" },
      { id: ids[2], kind: "who", label: "The guest" },
      { id: ids[3], kind: "how", label: "The poker" },
      { id: ids[4], kind: "how", label: "The cord" },
      { id: ids[5], kind: "how", label: "The glass" },
      { id: "00000000-0000-4000-8000-000000000007", kind: "when", label: "Before supper" },
      { id: "00000000-0000-4000-8000-000000000008", kind: "when", label: "At midnight" },
      { id: "00000000-0000-4000-8000-000000000009", kind: "when", label: "Before dawn" },
    ],
  },
  acrostic: {
    ruleLabel: "First letters",
    lines: [
      "Quiet rivers carry the evening home",
      "Under the bridge a heron waits",
      "Every ripple keeps its own counsel",
    ],
  },
  anagram: {
    definitionHint: "A pleasant place to sit",
    tiles: ["e", "t", "a", "c", "o", "g", "r"],
    wordLengths: [7],
  },
  "book-cipher": {
    title: "A Study in Scarlet",
    author: "A. Conan Doyle",
    lines: [
      { page: 1, line: 1, content: "In the year 1878 I took my degree" },
      { page: 1, line: 2, content: "of Doctor of Medicine of the University" },
      { page: 1, line: 3, content: "of London, and proceeded to Netley" },
    ],
    refs: [
      { position: 1, page: 1, line: 1, wordIndex: 2 },
      { position: 2, page: 1, line: 2, wordIndex: 3 },
      { position: 3, page: 1, line: 3, wordIndex: 1 },
    ],
  },
  "cctv-maze": {
    puzzleId: ids[0],
    brief: "Cross the street unnoticed.",
    rows: 5,
    cols: 5,
    startRow: 0,
    startCol: 0,
    exitRow: 4,
    exitCol: 4,
    walls: [
      { row: 1, col: 1, side: "north" },
      { row: 2, col: 3, side: "west" },
    ],
    cameras: [{ row: 2, col: 2, facing: "e", fovDeg: 90, rangeCells: 2 }],
  },
  "chess-problem": {
    mateIn: 1,
    whiteKingside: false,
    whiteQueenside: false,
    blackKingside: false,
    blackQueenside: false,
    enPassantFile: null,
    pieces: [
      { file: "h", rank: 8, colour: "black", piece: "king" },
      { file: "g", rank: 7, colour: "black", piece: "pawn" },
      { file: "h", rank: 7, colour: "black", piece: "pawn" },
      { file: "a", rank: 1, colour: "white", piece: "rook" },
      { file: "b", rank: 1, colour: "white", piece: "rook" },
      { file: "e", rank: 1, colour: "white", piece: "king" },
    ],
  },
  caesar: { ciphertext: "wkh txlfn eurzq ira mxpsv ryhu wkh odcb grj" },
  circle9: {
    numbers: [
      { row: 0, col: 0, digit: 1 },
      { row: 1, col: 3, digit: 2 },
    ],
  },
  crossword: {
    style: "quick",
    rows: 5,
    cols: 5,
    cells: grid(5, 5).filter(
      ({ row, col }) => !(row % 2 === 1 && col % 2 === 1),
    ),
    clues: [
      {
        direction: "across",
        row: 0,
        col: 0,
        clueText: "A tall wading bird",
        segments: [{ length: 5, separator: "word" }],
      },
    ],
  },
  "detective-scene": {
    puzzleId: ids[0],
    sceneKey: "cambridge-night",
    width: 1200,
    height: 800,
    itemCount: 46,
  },
  fillomino: {
    rows: 5,
    cols: 5,
    givens: [
      { row: 0, col: 0, digit: 3 },
      { row: 0, col: 4, digit: 1 },
      { row: 2, col: 2, digit: 5 },
      { row: 4, col: 0, digit: 2 },
      { row: 4, col: 4, digit: 4 },
    ],
  },
  futoshiki: {
    size: 4,
    givens: [
      { row: 0, col: 1, digit: 3 },
      { row: 2, col: 2, digit: 1 },
    ],
    inequalities: [
      { row: 0, col: 0, direction: "right", relation: "lt" },
      { row: 1, col: 1, direction: "down", relation: "gt" },
    ],
  },
  "gear-train": {
    rows: 6,
    cols: 8,
    targetClockwise: false,
    driver: { row: 1, col: 1, teeth: 16 },
    target: { row: 4, col: 6, teeth: 8 },
    bolts: [{ row: 3, col: 3 }],
    inventory: [{ teeth: 8, count: 2 }],
  },
  gears: {
    slotCount: 12,
    mIn: 3,
    mOut: 1,
    maxAdjustments: 0,
    occlusion: false,
    gears: ids.slice(0, 3).map((id, i) => ({
      id,
      label: String.fromCharCode(65 + i),
      teeth: i === 1 ? 16 : 8,
      startSlot: i * 4,
      initialOffset: i,
      halfWidthDeg: 30,
      isDriver: i === 0,
    })),
    meshes: [
      { gearAId: ids[0], gearBId: ids[1] },
      { gearAId: ids[1], gearBId: ids[2] },
    ],
  },
  kakuro: {
    rows: 5,
    cols: 5,
    cells: [
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
    ],
    clues: [
      { direction: "across", row: 1, col: 0, length: 2, sum: 4 },
      { direction: "across", row: 2, col: 0, length: 2, sum: 3 },
      { direction: "down", row: 0, col: 1, length: 2, sum: 3 },
      { direction: "down", row: 0, col: 2, length: 2, sum: 4 },
    ],
  },
  keyword: { ciphertext: "qhvgw bmzn yxt aqgvu" },
  "knights-knaves": {
    questionText: "Who is the knave?",
    characters: [
      { position: 1, name: "Ann", statements: ["Bob is a knave."] },
      { position: 2, name: "Bob", statements: ["Ann and I are alike."] },
    ],
  },
  "logic-grid": {
    brief: "Three neighbours, three pets.",
    variant: false,
    categories: [
      {
        position: 1,
        name: "Person",
        items: ["Ann", "Bob", "Cat"].map((label, i) => ({
          id: ids[i],
          position: i + 1,
          label,
        })),
      },
      {
        position: 2,
        name: "Pet",
        items: ["Dog", "Eel", "Fox"].map((label, i) => ({
          id: ids[i + 3],
          position: i + 1,
          label,
        })),
      },
    ],
    clues: [
      {
        position: 1,
        content: "I own the Dog.",
        speakerItemId: ids[0],
      },
    ],
  },
  "napkin-maths": {
    questionText: "How many are left?",
    lines: ["12 apples", "- 5 eaten", "+ 3 picked", "= ?"],
  },
  "odd-one-out": {
    promptText: "Which is the odd one out?",
    items: ["Magpie", "Robin", "Jackdaw", "Crow"].map((label, i) => ({
      position: i + 1,
      label,
    })),
  },
  "pictogram-cipher": {
    words: [
      ["glyph-01", "glyph-02", "glyph-03"],
      ["glyph-02", "glyph-01"],
    ],
    given: [{ assetKey: "glyph-01", letter: "a" }],
  },
  "reverse-chess": {
    mode: "last_move",
    sideToMove: "white",
    whiteKingside: false,
    whiteQueenside: false,
    blackKingside: false,
    blackQueenside: false,
    enPassantFile: null,
    halfmove: 0,
    fullmove: 12,
    plyCount: 1,
    goalText: null,
    wholeHistory: false,
    pieces: [
      { file: "e", rank: 1, colour: "white", piece: "king" },
      { file: "d", rank: 4, colour: "white", piece: "pawn" },
      { file: "e", rank: 8, colour: "black", piece: "king" },
      { file: "a", rank: 7, colour: "black", piece: "rook" },
    ],
  },
  rota: {
    brief: "Bram was found in **A1**. The rota had him in **B2**.",
    victimWorkerId: ids[1],
    workers: [
      {
        id: ids[0],
        name: "Alma",
        squares: [
          { phase: "intended", file: "a", rank: 1 },
          { phase: "final", file: "b", rank: 2 },
        ],
      },
      {
        id: ids[1],
        name: "Bram",
        squares: [
          { phase: "intended", file: "b", rank: 2 },
          { phase: "final", file: "a", rank: 1 },
        ],
      },
    ],
    clues: [
      {
        position: 1,
        displayText: "No more than two swaps.",
        kind: "max_swaps",
        maxSwaps: 2,
        speakerWorkerId: null,
      },
    ],
  },
  sightlines: {
    brief: "Two people say they saw the alcove.",
    rows: 6,
    cols: 6,
    targetRow: 3,
    targetCol: 3,
    obstacles: [{ row: 2, col: 2 }],
    observers: [
      { row: 0, col: 0, facing: "se", fovDeg: 90, name: "Observer 1" },
      { row: 5, col: 5, facing: "n", fovDeg: 360, name: "Observer 2" },
    ],
  },
  "scene-difference": {
    puzzleId: ids[0],
    sceneKey: "fixture-box-room",
    differenceCount: 3,
  },
  "spot-difference": {
    puzzleId: ids[0],
    sceneKey: "fixture-clandon",
    width: 1600,
    height: 1068,
    differenceCount: 3,
  },
  nonogram: {
    rows: 5,
    cols: 5,
    rowClues: [[1], [3], [5], [3], [1]],
    colClues: [[1], [3], [5], [3], [1]],
  },
  railroad: {
    rows: 4,
    cols: 4,
    entry: { row: 0, col: 0, side: "w" },
    exit: { row: 3, col: 3, side: "e" },
    rowCounts: [2, 1, 1, 2],
    colCounts: [1, 2, 2, 1],
    given: [{ row: 0, col: 0, piece: "ew" }],
  },
  reflections: {
    rows: 5,
    cols: 5,
    fixedMirrors: [
      { row: 1, col: 0, mirror: "backslash" },
      { row: 1, col: 4, mirror: "backslash" },
      { row: 2, col: 1, mirror: "slash" },
      { row: 2, col: 4, mirror: "slash" },
      { row: 4, col: 4, mirror: "slash" },
    ],
    slots: [
      { row: 0, col: 0 },
      { row: 0, col: 4 },
      { row: 1, col: 1 },
      { row: 1, col: 3 },
      { row: 2, col: 0 },
      { row: 2, col: 2 },
      { row: 4, col: 0 },
      { row: 4, col: 1 },
    ],
    ports: [
      { side: "n", offset: 4, label: "A" },
      { side: "w", offset: 1, label: "A" },
      { side: "s", offset: 0, label: "B" },
      { side: "s", offset: 1, label: "B" },
      { side: "n", offset: 1, label: "C" },
      { side: "n", offset: 3, label: "C" },
      { side: "n", offset: 2, label: "D" },
      { side: "e", offset: 2, label: "D" },
    ],
  },
  norinori: {
    rows: 5,
    cols: 5,
    regions: Array.from({ length: 25 }, (_, i) => ({
      row: Math.floor(i / 5),
      col: i % 5,
      region: Math.floor(i / 5),
    })),
  },
  "star-battle": {
    size: 5,
    stars: 1,
    regions: Array.from({ length: 25 }, (_, i) => ({
      row: Math.floor(i / 5),
      col: i % 5,
      region: Math.floor(i / 5),
    })),
  },
  sudoku: {
    givens: [
      { row: 0, col: 0, digit: 5 },
      { row: 4, col: 4, digit: 3 },
      { row: 8, col: 8, digit: 9 },
    ],
  },
  troix: {
    size: 6,
    givens: [
      { row: 0, col: 0, symbol: "x" },
      { row: 2, col: 3, symbol: "o" },
      { row: 5, col: 5, symbol: "i" },
    ],
  },
  "word-ladder": { startWord: "cold", endWord: "warm", rungCount: 5 },
  "word-search": {
    rows: 4,
    cols: 4,
    cells: grid(4, 4).map((position, i) => ({
      ...position,
      letter: "ABCD"[i % 4],
    })),
    words: ["ABC"],
  },
  "word-wheel": {
    puzzleId: ids[0],
    centre: "e",
    rim: ["l", "t", "r", "a", "w", "s", "o", "n"],
    minLength: 4,
    thresholds: { average: 8, good: 12, genius: 16 },
  },
};
