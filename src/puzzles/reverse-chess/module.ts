import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  reverseChessAttemptPlies,
  reverseChessAttempts,
  reverseChessGoalCastlingRight,
  reverseChessGoalPieceCount,
  reverseChessGoalPieceOnSquare,
  reverseChessGoals,
  reverseChessPieces,
  reverseChessProofSteps,
  reverseChessPuzzles,
  reverseChessSolutionPlies,
} from "./tables";
import { verifyReverseChess } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const reverseChessModule = {
  schema,
  meta: { key: "reverse-chess" },
  load,
  loadSolution,
  check,
  verify: verifyReverseChess,
  async upsertContent(tx, puzzleId, { pieces, solutionPlies, goal, proofSteps, ...puzzle }) {
    const columns = {
      mode: puzzle.mode,
      sideToMove: puzzle.sideToMove,
      whiteKingside: puzzle.whiteKingside,
      whiteQueenside: puzzle.whiteQueenside,
      blackKingside: puzzle.blackKingside,
      blackQueenside: puzzle.blackQueenside,
      enPassantFile: puzzle.enPassantFile ?? null,
      halfmove: puzzle.halfmove,
      fullmove: puzzle.fullmove,
      plyCount: solutionPlies.length,
    };
    await tx
      .insert(reverseChessPuzzles)
      .values({ ...columns, puzzleId })
      .onConflictDoUpdate({
        target: reverseChessPuzzles.puzzleId,
        set: columns,
      });
    await tx
      .delete(reverseChessGoals)
      .where(eq(reverseChessGoals.puzzleId, puzzleId));
    if (goal) {
      const { displayText, ...params } = goal;
      await tx
        .insert(reverseChessGoals)
        .values({ puzzleId, kind: params.kind, displayText });
      if (params.kind === "piece_on_square") {
        const { colour, piece, file, rank } = params;
        await tx
          .insert(reverseChessGoalPieceOnSquare)
          .values({ puzzleId, colour, piece, file, rank });
      } else if (params.kind === "castling_right") {
        const { colour, side } = params;
        await tx
          .insert(reverseChessGoalCastlingRight)
          .values({ puzzleId, colour, side });
      } else if (params.kind === "piece_count") {
        const { colour, piece, count } = params;
        await tx
          .insert(reverseChessGoalPieceCount)
          .values({ puzzleId, colour, piece, count });
      }
    }
    await tx
      .delete(reverseChessPieces)
      .where(eq(reverseChessPieces.puzzleId, puzzleId));
    await tx
      .delete(reverseChessSolutionPlies)
      .where(eq(reverseChessSolutionPlies.puzzleId, puzzleId));
    await tx
      .insert(reverseChessPieces)
      .values(pieces.map((piece) => ({ ...piece, puzzleId })));
    await tx.insert(reverseChessSolutionPlies).values(
      solutionPlies.map((ply, index) => ({
        ...ply,
        puzzleId,
        ply: index + 1,
      })),
    );
    await tx
      .delete(reverseChessProofSteps)
      .where(eq(reverseChessProofSteps.puzzleId, puzzleId));
    if (proofSteps) {
      await tx.insert(reverseChessProofSteps).values(
        proofSteps.map((body, index) => ({ puzzleId, position: index + 1, body })),
      );
    }
  },
  async readContent(database) {
    const [heads, goals, onSquare, castling, counts, pieces, plies, steps] =
      await Promise.all([
        database
          .select({
            slug: puzzles.slug,
            puzzleId: reverseChessPuzzles.puzzleId,
            mode: reverseChessPuzzles.mode,
            sideToMove: reverseChessPuzzles.sideToMove,
            whiteKingside: reverseChessPuzzles.whiteKingside,
            whiteQueenside: reverseChessPuzzles.whiteQueenside,
            blackKingside: reverseChessPuzzles.blackKingside,
            blackQueenside: reverseChessPuzzles.blackQueenside,
            enPassantFile: reverseChessPuzzles.enPassantFile,
            halfmove: reverseChessPuzzles.halfmove,
            fullmove: reverseChessPuzzles.fullmove,
          })
          .from(reverseChessPuzzles)
          .innerJoin(puzzles, eq(puzzles.id, reverseChessPuzzles.puzzleId)),
        database
          .select({
            puzzleId: reverseChessGoals.puzzleId,
            kind: reverseChessGoals.kind,
            displayText: reverseChessGoals.displayText,
          })
          .from(reverseChessGoals),
        database
          .select({
            puzzleId: reverseChessGoalPieceOnSquare.puzzleId,
            colour: reverseChessGoalPieceOnSquare.colour,
            piece: reverseChessGoalPieceOnSquare.piece,
            file: reverseChessGoalPieceOnSquare.file,
            rank: reverseChessGoalPieceOnSquare.rank,
          })
          .from(reverseChessGoalPieceOnSquare),
        database
          .select({
            puzzleId: reverseChessGoalCastlingRight.puzzleId,
            colour: reverseChessGoalCastlingRight.colour,
            side: reverseChessGoalCastlingRight.side,
          })
          .from(reverseChessGoalCastlingRight),
        database
          .select({
            puzzleId: reverseChessGoalPieceCount.puzzleId,
            colour: reverseChessGoalPieceCount.colour,
            piece: reverseChessGoalPieceCount.piece,
            count: reverseChessGoalPieceCount.count,
          })
          .from(reverseChessGoalPieceCount),
        database
          .select({
            puzzleId: reverseChessPieces.puzzleId,
            file: reverseChessPieces.file,
            rank: reverseChessPieces.rank,
            colour: reverseChessPieces.colour,
            piece: reverseChessPieces.piece,
          })
          .from(reverseChessPieces),
        database
          .select({
            puzzleId: reverseChessSolutionPlies.puzzleId,
            ply: reverseChessSolutionPlies.ply,
            fromFile: reverseChessSolutionPlies.fromFile,
            fromRank: reverseChessSolutionPlies.fromRank,
            toFile: reverseChessSolutionPlies.toFile,
            toRank: reverseChessSolutionPlies.toRank,
            uncapture: reverseChessSolutionPlies.uncapture,
            unpromote: reverseChessSolutionPlies.unpromote,
            special: reverseChessSolutionPlies.special,
          })
          .from(reverseChessSolutionPlies)
          .orderBy(reverseChessSolutionPlies.ply),
        database
          .select({
            puzzleId: reverseChessProofSteps.puzzleId,
            body: reverseChessProofSteps.body,
          })
          .from(reverseChessProofSteps)
          .orderBy(reverseChessProofSteps.position),
      ]);
    const goalOf = new Map(goals.map((goal) => [goal.puzzleId, goal]));
    const onSquareOf = new Map(onSquare.map(({ puzzleId, ...rest }) => [puzzleId, rest]));
    const castlingOf = new Map(castling.map(({ puzzleId, ...rest }) => [puzzleId, rest]));
    const countOf = new Map(counts.map(({ puzzleId, ...rest }) => [puzzleId, rest]));
    const goalContent = (puzzleId: string) => {
      const goal = goalOf.get(puzzleId);
      if (!goal) return undefined;
      const { displayText } = goal;
      switch (goal.kind) {
        case "initial_position":
          return { kind: goal.kind, displayText };
        case "piece_on_square": {
          const detail = onSquareOf.get(puzzleId);
          return detail && { displayText, kind: goal.kind, ...detail };
        }
        case "castling_right": {
          const detail = castlingOf.get(puzzleId);
          return detail && { displayText, kind: goal.kind, ...detail };
        }
        case "piece_count": {
          const detail = countOf.get(puzzleId);
          return detail && { displayText, kind: goal.kind, ...detail };
        }
      }
    };
    const goalProperty = (puzzleId: string) => {
      const goal = goalContent(puzzleId);
      return goal && { goal };
    };
    const piecesOf = groupBy(pieces, ({ puzzleId }) => puzzleId);
    const pliesOf = groupBy(plies, ({ puzzleId }) => puzzleId);
    const stepsOf = groupBy(steps, ({ puzzleId }) => puzzleId);
    const proofProperty = (puzzleId: string) => {
      const proof = stepsOf.get(puzzleId);
      return proof && { proofSteps: proof.map(({ body }) => body) };
    };
    return new Map(
      heads.map(({ slug, puzzleId, ...head }) => {
        return [
          slug,
          {
            ...head,
            ...goalProperty(puzzleId),
            ...proofProperty(puzzleId),
            pieces: (piecesOf.get(puzzleId) ?? []).map(
              ({ file, rank, colour, piece }) => ({ file, rank, colour, piece }),
            ),
            solutionPlies: (pliesOf.get(puzzleId) ?? []).map(
              ({ ply, fromFile, fromRank, toFile, toRank, uncapture, unpromote, special }) => ({
                ply,
                fromFile,
                fromRank,
                toFile,
                toRank,
                uncapture,
                unpromote,
                special,
              }),
            ),
          },
        ];
      }),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    solutionPlies: content.solutionPlies.map((ply, index) => ({
      ...ply,
      uncapture: ply.uncapture ?? null,
      ply: index + 1,
    })),
  }),
  async replaceAttemptState(tx, attemptId, { plies }) {
    await tx
      .delete(reverseChessAttempts)
      .where(eq(reverseChessAttempts.attemptId, attemptId));
    await tx.insert(reverseChessAttempts).values({ attemptId });
    if (!plies.length) return;
    await tx.insert(reverseChessAttemptPlies).values(
      plies.map((ply, index) => ({ ...ply, attemptId, ply: index + 1 })),
    );
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(reverseChessAttempts)
      .where(eq(reverseChessAttempts.attemptId, attemptId));
  },
  attemptRoot: reverseChessAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.reverseChessAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: {
        plies: {
          columns: {
            fromFile: true,
            fromRank: true,
            toFile: true,
            toRank: true,
            uncapture: true,
            unpromote: true,
            special: true,
          },
          orderBy: { ply: "asc" },
        },
      },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
