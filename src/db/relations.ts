import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  user: {
    sessions: r.many.session({ from: r.user.id, to: r.session.userId }),
    accounts: r.many.account({ from: r.user.id, to: r.account.userId }),
    settings: r.one.userSettings({
      from: r.user.id,
      to: r.userSettings.userId,
    }),
    attempts: r.many.attempts({ from: r.user.id, to: r.attempts.userId }),
    favouriteTypes: r.many.userFavouriteTypes({
      from: r.user.id,
      to: r.userFavouriteTypes.userId,
    }),
  },
  userFavouriteTypes: {
    type: r.one.puzzleTypes({
      from: r.userFavouriteTypes.typeKey,
      to: r.puzzleTypes.key,
      optional: false,
    }),
  },
  session: {
    user: r.one.user({ from: r.session.userId, to: r.user.id }),
  },
  account: {
    user: r.one.user({ from: r.account.userId, to: r.user.id }),
  },
  userSettings: {
    user: r.one.user({
      from: r.userSettings.userId,
      to: r.user.id,
      optional: false,
    }),
  },
  feedback: {
    account: r.one.user({ from: r.feedback.userId, to: r.user.id }),
    puzzleLink: r.one.feedbackPuzzles({
      from: r.feedback.id,
      to: r.feedbackPuzzles.feedbackId,
    }),
    typeLink: r.one.feedbackPuzzleTypes({
      from: r.feedback.id,
      to: r.feedbackPuzzleTypes.feedbackId,
    }),
  },
  feedbackPuzzles: {
    puzzle: r.one.puzzles({
      from: r.feedbackPuzzles.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  feedbackPuzzleTypes: {
    puzzleType: r.one.puzzleTypes({
      from: r.feedbackPuzzleTypes.type,
      to: r.puzzleTypes.key,
      optional: false,
    }),
  },
  puzzleRatings: {
    puzzle: r.one.puzzles({
      from: r.puzzleRatings.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  cronJobs: {
    runs: r.many.cronRuns({ from: r.cronJobs.key, to: r.cronRuns.jobKey }),
  },
  cronRuns: {
    counts: r.many.cronRunCounts({ from: r.cronRuns.id, to: r.cronRunCounts.runId }),
  },
  puzzleCategories: {
    types: r.many.puzzleTypes({
      from: r.puzzleCategories.key,
      to: r.puzzleTypes.categoryKey,
    }),
  },
  puzzleTypes: {
    category: r.one.puzzleCategories({
      from: r.puzzleTypes.categoryKey,
      to: r.puzzleCategories.key,
      optional: false,
    }),
    puzzles: r.many.puzzles({
      from: r.puzzleTypes.key,
      to: r.puzzles.typeKey,
    }),
  },
  volumes: {
    puzzles: r.many.puzzles({ from: r.volumes.id, to: r.puzzles.volumeId }),
  },
  puzzles: {
    type: r.one.puzzleTypes({
      from: r.puzzles.typeKey,
      to: r.puzzleTypes.key,
      optional: false,
    }),
    volume: r.one.volumes({ from: r.puzzles.volumeId, to: r.volumes.id }),
    weekly: r.many.weeklyPuzzles({
      from: r.puzzles.id,
      to: r.weeklyPuzzles.puzzleId,
    }),
    crossword: r.one.crosswordPuzzles({
      from: r.puzzles.id,
      to: r.crosswordPuzzles.puzzleId,
    }),
    attempts: r.many.attempts({ from: r.puzzles.id, to: r.attempts.puzzleId }),
    reverseChess: r.one.reverseChessPuzzles({
      from: r.puzzles.id,
      to: r.reverseChessPuzzles.puzzleId,
    }),
    gears: r.one.gearPuzzles({
      from: r.puzzles.id,
      to: r.gearPuzzles.puzzleId,
    }),
    daily: r.one.dailyPuzzles({
      from: r.puzzles.id,
      to: r.dailyPuzzles.puzzleId,
    }),
    gearDaily: r.one.gearDaily({
      from: r.puzzles.id,
      to: r.gearDaily.puzzleId,
    }),
    hidden: r.one.hiddenPuzzles({
      from: r.puzzles.id,
      to: r.hiddenPuzzles.puzzleId,
    }),
  },
  hiddenPuzzles: {
    puzzle: r.one.puzzles({
      from: r.hiddenPuzzles.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
    caseFile: r.one.caseFiles({
      from: r.hiddenPuzzles.caseSlug,
      to: r.caseFiles.slug,
    }),
  },
  caseFiles: {
    paragraphs: r.many.caseFileParagraphs({
      from: r.caseFiles.slug,
      to: r.caseFileParagraphs.caseSlug,
    }),
    puzzles: r.many.hiddenPuzzles({
      from: r.caseFiles.slug,
      to: r.hiddenPuzzles.caseSlug,
    }),
  },
  deskLocks: {
    puzzles: r.many.deskLockPuzzles({
      from: r.deskLocks.place,
      to: r.deskLockPuzzles.place,
    }),
    types: r.many.deskLockTypes({
      from: r.deskLocks.place,
      to: r.deskLockTypes.place,
    }),
    keys: r.many.deskLockKeys({
      from: r.deskLocks.place,
      to: r.deskLockKeys.place,
    }),
  },
  deskLockPuzzles: {
    puzzle: r.one.puzzles({
      from: r.deskLockPuzzles.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  deskLockTypes: {
    type: r.one.puzzleTypes({
      from: r.deskLockTypes.typeKey,
      to: r.puzzleTypes.key,
      optional: false,
    }),
  },
  deskLockKeys: {
    hidden: r.one.hiddenPuzzles({
      from: r.deskLockKeys.puzzleId,
      to: r.hiddenPuzzles.puzzleId,
      optional: false,
    }),
  },
  dailyPuzzles: {
    puzzle: r.one.puzzles({
      from: r.dailyPuzzles.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  gearDaily: {
    puzzle: r.one.puzzles({
      from: r.gearDaily.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  reverseChessPuzzles: {
    pieces: r.many.reverseChessPieces({
      from: r.reverseChessPuzzles.puzzleId,
      to: r.reverseChessPieces.puzzleId,
    }),
    solutionPlies: r.many.reverseChessSolutionPlies({
      from: r.reverseChessPuzzles.puzzleId,
      to: r.reverseChessSolutionPlies.puzzleId,
    }),
    goal: r.one.reverseChessGoals({
      from: r.reverseChessPuzzles.puzzleId,
      to: r.reverseChessGoals.puzzleId,
    }),
    proofSteps: r.many.reverseChessProofSteps({
      from: r.reverseChessPuzzles.puzzleId,
      to: r.reverseChessProofSteps.puzzleId,
    }),
  },
  reverseChessGoals: {
    pieceOnSquare: r.one.reverseChessGoalPieceOnSquare({
      from: r.reverseChessGoals.puzzleId,
      to: r.reverseChessGoalPieceOnSquare.puzzleId,
    }),
    castlingRight: r.one.reverseChessGoalCastlingRight({
      from: r.reverseChessGoals.puzzleId,
      to: r.reverseChessGoalCastlingRight.puzzleId,
    }),
    pieceCount: r.one.reverseChessGoalPieceCount({
      from: r.reverseChessGoals.puzzleId,
      to: r.reverseChessGoalPieceCount.puzzleId,
    }),
  },
  gearPuzzles: {
    gears: r.many.gearPuzzleGears({
      from: r.gearPuzzles.puzzleId,
      to: r.gearPuzzleGears.puzzleId,
    }),
    meshes: r.many.gearMeshes({
      from: r.gearPuzzles.puzzleId,
      to: r.gearMeshes.puzzleId,
    }),
  },
  gearSolutions: {
    swaps: r.many.gearSolutionSwaps({
      from: r.gearSolutions.puzzleId,
      to: r.gearSolutionSwaps.puzzleId,
    }),
  },
  reverseChessAttempts: {
    plies: r.many.reverseChessAttemptPlies({
      from: r.reverseChessAttempts.attemptId,
      to: r.reverseChessAttemptPlies.attemptId,
    }),
  },
  gearAttempts: {
    swaps: r.many.gearAttemptSwaps({
      from: r.gearAttempts.attemptId,
      to: r.gearAttemptSwaps.attemptId,
    }),
  },
  accusationAttempts: {
    choices: r.many.accusationAttemptChoices({
      from: r.accusationAttempts.attemptId,
      to: r.accusationAttemptChoices.attemptId,
    }),
  },
  accusationPuzzles: {
    options: r.many.accusationOptions({
      from: r.accusationPuzzles.puzzleId,
      to: r.accusationOptions.puzzleId,
    }),
    facts: r.many.accusationFacts({
      from: r.accusationPuzzles.puzzleId,
      to: r.accusationFacts.puzzleId,
    }),
  },
  accusationFacts: {
    source: r.one.puzzles({
      from: r.accusationFacts.sourcePuzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
    eliminations: r.many.accusationFactEliminations({
      from: r.accusationFacts.id,
      to: r.accusationFactEliminations.factId,
    }),
  },
  rotaAttempts: {
    swaps: r.many.rotaAttemptSwaps({
      from: r.rotaAttempts.attemptId,
      to: r.rotaAttemptSwaps.attemptId,
    }),
  },
  rotaPuzzles: {
    workers: r.many.rotaWorkers({
      from: r.rotaPuzzles.puzzleId,
      to: r.rotaWorkers.puzzleId,
    }),
    clues: r.many.rotaClues({
      from: r.rotaPuzzles.puzzleId,
      to: r.rotaClues.puzzleId,
    }),
  },
  rotaWorkers: {
    squares: r.many.rotaWorkerSquares({
      from: [r.rotaWorkers.puzzleId, r.rotaWorkers.id],
      to: [r.rotaWorkerSquares.puzzleId, r.rotaWorkerSquares.workerId],
    }),
  },
  rotaClues: {
    unpoweredSquare: r.one.rotaClueUnpoweredSquare({
      from: r.rotaClues.id,
      to: r.rotaClueUnpoweredSquare.clueId,
    }),
    neverInRank: r.one.rotaClueNeverInRank({
      from: r.rotaClues.id,
      to: r.rotaClueNeverInRank.clueId,
    }),
    maxSwaps: r.one.rotaClueMaxSwaps({
      from: r.rotaClues.id,
      to: r.rotaClueMaxSwaps.clueId,
    }),
    notInstigator: r.one.rotaClueNotInstigator({
      from: r.rotaClues.id,
      to: r.rotaClueNotInstigator.clueId,
    }),
  },
  rotaSolutions: {
    swaps: r.many.rotaSolutionSwaps({
      from: r.rotaSolutions.puzzleId,
      to: r.rotaSolutionSwaps.puzzleId,
    }),
  },
  crosswordPuzzles: {
    cells: r.many.crosswordCells({
      from: r.crosswordPuzzles.puzzleId,
      to: r.crosswordCells.puzzleId,
    }),
    clues: r.many.crosswordClues({
      from: r.crosswordPuzzles.puzzleId,
      to: r.crosswordClues.puzzleId,
    }),
  },
  crosswordClues: {
    segments: r.many.crosswordClueSegments({
      from: [
        r.crosswordClues.puzzleId,
        r.crosswordClues.direction,
        r.crosswordClues.row,
        r.crosswordClues.col,
      ],
      to: [
        r.crosswordClueSegments.puzzleId,
        r.crosswordClueSegments.direction,
        r.crosswordClueSegments.row,
        r.crosswordClueSegments.col,
      ],
    }),
  },
  crosswordAttempts: {
    cells: r.many.crosswordAttemptCells({
      from: r.crosswordAttempts.attemptId,
      to: r.crosswordAttemptCells.attemptId,
    }),
  },
  logicGridPuzzles: {
    categories: r.many.logicGridCategories({
      from: r.logicGridPuzzles.puzzleId,
      to: r.logicGridCategories.puzzleId,
    }),
    clues: r.many.logicGridClues({
      from: r.logicGridPuzzles.puzzleId,
      to: r.logicGridClues.puzzleId,
    }),
    links: r.many.logicGridSolutionLinks({
      from: r.logicGridPuzzles.puzzleId,
      to: r.logicGridSolutionLinks.puzzleId,
    }),
  },
  logicGridCategories: {
    items: r.many.logicGridItems({
      from: [r.logicGridCategories.puzzleId, r.logicGridCategories.position],
      to: [r.logicGridItems.puzzleId, r.logicGridItems.categoryPosition],
    }),
  },
  logicGridAttempts: {
    marks: r.many.logicGridAttemptMarks({
      from: r.logicGridAttempts.attemptId,
      to: r.logicGridAttemptMarks.attemptId,
    }),
    struckClues: r.many.logicGridAttemptStruckClues({
      from: r.logicGridAttempts.attemptId,
      to: r.logicGridAttemptStruckClues.attemptId,
    }),
  },
  gearTrainPuzzles: {
    fixedCogs: r.many.gearTrainFixedCogs({
      from: r.gearTrainPuzzles.puzzleId,
      to: r.gearTrainFixedCogs.puzzleId,
    }),
    bolts: r.many.gearTrainBolts({
      from: r.gearTrainPuzzles.puzzleId,
      to: r.gearTrainBolts.puzzleId,
    }),
    inventory: r.many.gearTrainInventory({
      from: r.gearTrainPuzzles.puzzleId,
      to: r.gearTrainInventory.puzzleId,
    }),
    solutionCogs: r.many.gearTrainSolutionCogs({
      from: r.gearTrainPuzzles.puzzleId,
      to: r.gearTrainSolutionCogs.puzzleId,
    }),
  },
  gearTrainAttempts: {
    cogs: r.many.gearTrainAttemptCogs({
      from: r.gearTrainAttempts.attemptId,
      to: r.gearTrainAttemptCogs.attemptId,
    }),
  },
  sudokuPuzzles: {
    givens: r.many.sudokuGivens({
      from: r.sudokuPuzzles.puzzleId,
      to: r.sudokuGivens.puzzleId,
    }),
    regionSet: r.one.sudokuRegionSets({
      from: r.sudokuPuzzles.puzzleId,
      to: r.sudokuRegionSets.puzzleId,
    }),
    cages: r.many.sudokuCages({
      from: r.sudokuPuzzles.puzzleId,
      to: r.sudokuCages.puzzleId,
    }),
    xvSet: r.one.sudokuXvSets({
      from: r.sudokuPuzzles.puzzleId,
      to: r.sudokuXvSets.puzzleId,
    }),
  },
  sudokuCages: {
    cells: r.many.sudokuCageCells({
      from: [r.sudokuCages.puzzleId, r.sudokuCages.cage],
      to: [r.sudokuCageCells.puzzleId, r.sudokuCageCells.cage],
    }),
  },
  sudokuXvSets: {
    marks: r.many.sudokuXvMarks({
      from: r.sudokuXvSets.puzzleId,
      to: r.sudokuXvMarks.puzzleId,
    }),
  },
  sudokuRegionSets: {
    cells: r.many.sudokuRegionCells({
      from: r.sudokuRegionSets.puzzleId,
      to: r.sudokuRegionCells.puzzleId,
    }),
  },
  sudokuAttempts: {
    cells: r.many.sudokuAttemptCells({
      from: r.sudokuAttempts.attemptId,
      to: r.sudokuAttemptCells.attemptId,
    }),
    notes: r.many.sudokuAttemptNotes({
      from: r.sudokuAttempts.attemptId,
      to: r.sudokuAttemptNotes.attemptId,
    }),
  },
  starBattlePuzzles: {
    regionCells: r.many.starBattleRegionCells({
      from: r.starBattlePuzzles.puzzleId,
      to: r.starBattleRegionCells.puzzleId,
    }),
  },
  starBattleAttempts: {
    marks: r.many.starBattleAttemptMarks({
      from: r.starBattleAttempts.attemptId,
      to: r.starBattleAttemptMarks.attemptId,
    }),
  },
  circle9Puzzles: {
    numbers: r.many.circle9Numbers({
      from: r.circle9Puzzles.puzzleId,
      to: r.circle9Numbers.puzzleId,
    }),
  },
  circle9Attempts: {
    circles: r.many.circle9AttemptCircles({
      from: r.circle9Attempts.attemptId,
      to: r.circle9AttemptCircles.attemptId,
    }),
  },
  norinoriPuzzles: {
    regionCells: r.many.norinoriRegionCells({
      from: r.norinoriPuzzles.puzzleId,
      to: r.norinoriRegionCells.puzzleId,
    }),
  },
  norinoriAttempts: {
    marks: r.many.norinoriAttemptMarks({
      from: r.norinoriAttempts.attemptId,
      to: r.norinoriAttemptMarks.attemptId,
    }),
  },
  chessProblemPuzzles: {
    pieces: r.many.chessProblemPieces({
      from: r.chessProblemPuzzles.puzzleId,
      to: r.chessProblemPieces.puzzleId,
    }),
  },
  chessProblemAttempts: {
    plies: r.many.chessProblemAttemptPlies({
      from: r.chessProblemAttempts.attemptId,
      to: r.chessProblemAttemptPlies.attemptId,
    }),
  },
  nonogramPuzzles: {
    cells: r.many.nonogramCells({
      from: r.nonogramPuzzles.puzzleId,
      to: r.nonogramCells.puzzleId,
    }),
  },
  nonogramAttempts: {
    marks: r.many.nonogramAttemptMarks({
      from: r.nonogramAttempts.attemptId,
      to: r.nonogramAttemptMarks.attemptId,
    }),
  },
  railroadPuzzles: {
    rowCounts: r.many.railroadRowCounts({
      from: r.railroadPuzzles.puzzleId,
      to: r.railroadRowCounts.puzzleId,
    }),
    colCounts: r.many.railroadColCounts({
      from: r.railroadPuzzles.puzzleId,
      to: r.railroadColCounts.puzzleId,
    }),
    givenPieces: r.many.railroadGivenPieces({
      from: r.railroadPuzzles.puzzleId,
      to: r.railroadGivenPieces.puzzleId,
    }),
  },
  railroadAttempts: {
    pieces: r.many.railroadAttemptPieces({
      from: r.railroadAttempts.attemptId,
      to: r.railroadAttemptPieces.attemptId,
    }),
    crosses: r.many.railroadAttemptCrosses({
      from: r.railroadAttempts.attemptId,
      to: r.railroadAttemptCrosses.attemptId,
    }),
  },
  reflectionsPuzzles: {
    fixedMirrors: r.many.reflectionsFixedMirrors({
      from: r.reflectionsPuzzles.puzzleId,
      to: r.reflectionsFixedMirrors.puzzleId,
    }),
    slots: r.many.reflectionsSlots({
      from: r.reflectionsPuzzles.puzzleId,
      to: r.reflectionsSlots.puzzleId,
    }),
    ports: r.many.reflectionsPorts({
      from: r.reflectionsPuzzles.puzzleId,
      to: r.reflectionsPorts.puzzleId,
    }),
  },
  reflectionsAttempts: {
    mirrors: r.many.reflectionsAttemptMirrors({
      from: r.reflectionsAttempts.attemptId,
      to: r.reflectionsAttemptMirrors.attemptId,
    }),
  },
  pictogramCipherPuzzles: {
    symbols: r.many.pictogramCipherSymbols({
      from: r.pictogramCipherPuzzles.puzzleId,
      to: r.pictogramCipherSymbols.puzzleId,
    }),
    givenGlyphs: r.many.pictogramCipherGivenGlyphs({
      from: r.pictogramCipherPuzzles.puzzleId,
      to: r.pictogramCipherGivenGlyphs.puzzleId,
    }),
  },
  pictogramCipherSymbols: {
    glyph: r.one.pictogramGlyphs({
      from: r.pictogramCipherSymbols.glyphId,
      to: r.pictogramGlyphs.id,
      optional: false,
    }),
  },
  pictogramCipherGivenGlyphs: {
    glyph: r.one.pictogramGlyphs({
      from: r.pictogramCipherGivenGlyphs.glyphId,
      to: r.pictogramGlyphs.id,
      optional: false,
    }),
  },
  pictogramCipherAttempts: {
    guesses: r.many.pictogramCipherAttemptGuesses({
      from: r.pictogramCipherAttempts.attemptId,
      to: r.pictogramCipherAttemptGuesses.attemptId,
    }),
  },
  pictogramCipherAttemptGuesses: {
    glyph: r.one.pictogramGlyphs({
      from: r.pictogramCipherAttemptGuesses.glyphId,
      to: r.pictogramGlyphs.id,
      optional: false,
    }),
  },
  bookTexts: {
    lines: r.many.bookTextLines({
      from: r.bookTexts.id,
      to: r.bookTextLines.textId,
    }),
  },
  bookCipherPuzzles: {
    text: r.one.bookTexts({
      from: r.bookCipherPuzzles.textId,
      to: r.bookTexts.id,
      optional: false,
    }),
    refs: r.many.bookCipherRefs({
      from: r.bookCipherPuzzles.puzzleId,
      to: r.bookCipherRefs.puzzleId,
    }),
  },
  acrosticPuzzles: {
    lines: r.many.acrosticLines({
      from: r.acrosticPuzzles.puzzleId,
      to: r.acrosticLines.puzzleId,
    }),
  },
  knightsKnavesPuzzles: {
    characters: r.many.knightsKnavesCharacters({
      from: r.knightsKnavesPuzzles.puzzleId,
      to: r.knightsKnavesCharacters.puzzleId,
    }),
  },
  knightsKnavesCharacters: {
    statements: r.many.knightsKnavesStatements({
      from: [
        r.knightsKnavesCharacters.puzzleId,
        r.knightsKnavesCharacters.position,
      ],
      to: [
        r.knightsKnavesStatements.puzzleId,
        r.knightsKnavesStatements.characterPosition,
      ],
    }),
  },
  knightsKnavesAttempts: {
    roles: r.many.knightsKnavesAttemptRoles({
      from: r.knightsKnavesAttempts.attemptId,
      to: r.knightsKnavesAttemptRoles.attemptId,
    }),
  },
  napkinMathsPuzzles: {
    lines: r.many.napkinMathsLines({
      from: r.napkinMathsPuzzles.puzzleId,
      to: r.napkinMathsLines.puzzleId,
    }),
  },
  oddOneOutPuzzles: {
    items: r.many.oddOneOutItems({
      from: r.oddOneOutPuzzles.puzzleId,
      to: r.oddOneOutItems.puzzleId,
    }),
  },
  sightlinesPuzzles: {
    obstacles: r.many.sightlinesObstacles({
      from: r.sightlinesPuzzles.puzzleId,
      to: r.sightlinesObstacles.puzzleId,
    }),
    observers: r.many.sightlinesObservers({
      from: r.sightlinesPuzzles.puzzleId,
      to: r.sightlinesObservers.puzzleId,
    }),
  },
  sightlinesAttempts: {
    marks: r.many.sightlinesAttemptMarks({
      from: r.sightlinesAttempts.attemptId,
      to: r.sightlinesAttemptMarks.attemptId,
    }),
  },
  cctvMazePuzzles: {
    walls: r.many.cctvMazeWalls({
      from: r.cctvMazePuzzles.puzzleId,
      to: r.cctvMazeWalls.puzzleId,
    }),
    cameras: r.many.cctvMazeCameras({
      from: r.cctvMazePuzzles.puzzleId,
      to: r.cctvMazeCameras.puzzleId,
    }),
  },
  cctvMazeAttempts: {
    steps: r.many.cctvMazeAttemptSteps({
      from: r.cctvMazeAttempts.attemptId,
      to: r.cctvMazeAttemptSteps.attemptId,
    }),
  },
  detectiveScenePuzzles: {
    items: r.many.detectiveSceneItems({
      from: r.detectiveScenePuzzles.puzzleId,
      to: r.detectiveSceneItems.puzzleId,
    }),
    aliases: r.many.detectiveSceneItemAliases({
      from: r.detectiveScenePuzzles.puzzleId,
      to: r.detectiveSceneItemAliases.puzzleId,
    }),
  },
  detectiveSceneAttempts: {
    found: r.many.detectiveSceneAttemptFound({
      from: r.detectiveSceneAttempts.attemptId,
      to: r.detectiveSceneAttemptFound.attemptId,
    }),
  },
  wordSearchPuzzles: {
    cells: r.many.wordSearchCells({
      from: r.wordSearchPuzzles.puzzleId,
      to: r.wordSearchCells.puzzleId,
    }),
    words: r.many.wordSearchWords({
      from: r.wordSearchPuzzles.puzzleId,
      to: r.wordSearchWords.puzzleId,
    }),
  },
  wordSearchAttempts: {
    found: r.many.wordSearchAttemptFound({
      from: r.wordSearchAttempts.attemptId,
      to: r.wordSearchAttemptFound.attemptId,
    }),
  },
  wordLadderAttempts: {
    rungs: r.many.wordLadderAttemptRungs({
      from: r.wordLadderAttempts.attemptId,
      to: r.wordLadderAttemptRungs.attemptId,
    }),
  },
  wordWheelAttempts: {
    words: r.many.wordWheelAttemptWords({
      from: r.wordWheelAttempts.attemptId,
      to: r.wordWheelAttemptWords.attemptId,
    }),
  },
  futoshikiPuzzles: {
    givens: r.many.futoshikiGivens({
      from: r.futoshikiPuzzles.puzzleId,
      to: r.futoshikiGivens.puzzleId,
    }),
    inequalities: r.many.futoshikiInequalities({
      from: r.futoshikiPuzzles.puzzleId,
      to: r.futoshikiInequalities.puzzleId,
    }),
  },
  futoshikiAttempts: {
    cells: r.many.futoshikiAttemptCells({
      from: r.futoshikiAttempts.attemptId,
      to: r.futoshikiAttemptCells.attemptId,
    }),
    notes: r.many.futoshikiAttemptNotes({
      from: r.futoshikiAttempts.attemptId,
      to: r.futoshikiAttemptNotes.attemptId,
    }),
  },
  kakuroPuzzles: {
    cells: r.many.kakuroCells({
      from: r.kakuroPuzzles.puzzleId,
      to: r.kakuroCells.puzzleId,
    }),
  },
  kakuroAttempts: {
    cells: r.many.kakuroAttemptCells({
      from: r.kakuroAttempts.attemptId,
      to: r.kakuroAttemptCells.attemptId,
    }),
  },
  fillominoPuzzles: {
    givens: r.many.fillominoGivens({
      from: r.fillominoPuzzles.puzzleId,
      to: r.fillominoGivens.puzzleId,
    }),
  },
  fillominoAttempts: {
    cells: r.many.fillominoAttemptCells({
      from: r.fillominoAttempts.attemptId,
      to: r.fillominoAttemptCells.attemptId,
    }),
  },
  troixPuzzles: {
    givens: r.many.troixGivens({
      from: r.troixPuzzles.puzzleId,
      to: r.troixGivens.puzzleId,
    }),
  },
  troixAttempts: {
    cells: r.many.troixAttemptCells({
      from: r.troixAttempts.attemptId,
      to: r.troixAttemptCells.attemptId,
    }),
  },
  spotDifferencePuzzles: {
    differences: r.many.spotDifferenceDifferences({
      from: r.spotDifferencePuzzles.puzzleId,
      to: r.spotDifferenceDifferences.puzzleId,
    }),
  },
  spotDifferenceAttempts: {
    found: r.many.spotDifferenceAttemptFound({
      from: r.spotDifferenceAttempts.attemptId,
      to: r.spotDifferenceAttemptFound.attemptId,
    }),
  },
  sceneDifferencePuzzles: {
    differences: r.many.sceneDifferenceDifferences({
      from: r.sceneDifferencePuzzles.puzzleId,
      to: r.sceneDifferenceDifferences.puzzleId,
    }),
  },
  sceneDifferenceAttempts: {
    found: r.many.sceneDifferenceAttemptFound({
      from: r.sceneDifferenceAttempts.attemptId,
      to: r.sceneDifferenceAttemptFound.attemptId,
    }),
  },
  weeklyPuzzles: {
    puzzle: r.one.puzzles({
      from: r.weeklyPuzzles.puzzleId,
      to: r.puzzles.id,
      optional: false,
    }),
  },
  attempts: {
    user: r.one.user({
      from: r.attempts.userId,
      to: r.user.id,
      optional: false,
    }),
    puzzle: r.one.puzzles({
      from: [r.attempts.puzzleId, r.attempts.typeKey],
      to: [r.puzzles.id, r.puzzles.typeKey],
      optional: false,
    }),
    hints: r.many.attemptHints({
      from: r.attempts.id,
      to: r.attemptHints.attemptId,
    }),
  },
  attemptHints: {
    attempt: r.one.attempts({
      from: r.attemptHints.attemptId,
      to: r.attempts.id,
      optional: false,
    }),
  },
}));
