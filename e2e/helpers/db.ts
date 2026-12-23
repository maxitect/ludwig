import { createHmac } from "node:crypto";
import { Pool } from "pg";
import { verifyFullSsl } from "../../src/utils/verify-full-ssl";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

/** Database assertions only make sense when the app under test uses the local database. */
export const databaseAvailable =
  Boolean(process.env.DATABASE_URL) &&
  LOCAL_HOSTS.includes(new URL(baseURL).hostname);

/** Whether the puzzle's `published_at` has passed, as the server reads it: a trail step is published only on its day, whatever the page shows. */
export async function puzzleIsPublished(typeKey: string, slug: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ published: boolean }>(
      "select published_at <= now() as published from puzzles where type_key = $1 and slug = $2",
      [typeKey, slug],
    );
    return rows[0]?.published === true;
  } finally {
    await pool.end();
  }
}

export type AttemptRow = { typeKey: string; slug: string; completed: boolean };

export async function sudokuAttemptCounts(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ cells: number; notes: number }>(
      `select (select count(*) from sudoku_attempt_cells c where c.attempt_id = a.id)::int as cells,
              (select count(*) from sudoku_attempt_notes n where n.attempt_id = a.id)::int as notes
         from attempts a
         join "user" u on u.id = a.user_id
        where u.email = $1 and a.type_key = 'sudoku'`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function starBattleMarks(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ mark: string; count: number }>(
      `select m.mark::text as mark, count(*)::int as count
         from star_battle_attempt_marks m
         join attempts a on a.id = m.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        group by m.mark order by m.mark`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function nonogramMarks(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ mark: string; count: number }>(
      `select m.mark::text as mark, count(*)::int as count
         from nonogram_attempt_marks m
         join attempts a on a.id = m.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        group by m.mark order by m.mark`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function railroadAttemptCounts(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ pieces: number; crosses: number }>(
      `select (select count(*) from railroad_attempt_pieces p where p.attempt_id = a.id)::int as pieces,
              (select count(*) from railroad_attempt_crosses c where c.attempt_id = a.id)::int as crosses
         from attempts a
         join "user" u on u.id = a.user_id
        where u.email = $1 and a.type_key = 'railroad'`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function norinoriMarks(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ mark: string; count: number }>(
      `select m.mark::text as mark, count(*)::int as count
         from norinori_attempt_marks m
         join attempts a on a.id = m.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        group by m.mark order by m.mark`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function troixCells(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ symbol: string; count: number }>(
      `select c.symbol::text as symbol, count(*)::int as count
         from troix_attempt_cells c
         join attempts a on a.id = c.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        group by c.symbol order by c.symbol`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function fillominoAttemptCellCount(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ count: number }>(
      `select count(*)::int as count
         from fillomino_attempt_cells c
         join attempts a on a.id = c.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1`,
      [email],
    );
    return rows[0].count;
  } finally {
    await pool.end();
  }
}

export async function reflectionsMirrorCount(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ count: number }>(
      `select count(*)::int as count
         from reflections_attempt_mirrors m
         join attempts a on a.id = m.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1`,
      [email],
    );
    return rows[0].count;
  } finally {
    await pool.end();
  }
}

export async function circle9Circles(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ row: number; col: number }>(
      `select c.row::int as row, c.col::int as col
         from circle9_attempt_circles c
         join attempts a on a.id = c.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        order by c.row, c.col`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function futoshikiAttemptCounts(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ cells: number; notes: number }>(
      `select (select count(*) from futoshiki_attempt_cells c where c.attempt_id = a.id)::int as cells,
              (select count(*) from futoshiki_attempt_notes n where n.attempt_id = a.id)::int as notes
         from attempts a
         join "user" u on u.id = a.user_id
        where u.email = $1 and a.type_key = 'futoshiki'`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function kakuroAttemptCellCount(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ cells: number }>(
      `select (select count(*) from kakuro_attempt_cells c where c.attempt_id = a.id)::int as cells
         from attempts a
         join "user" u on u.id = a.user_id
        where u.email = $1 and a.type_key = 'kakuro'`,
      [email],
    );
    return rows[0]?.cells;
  } finally {
    await pool.end();
  }
}

export async function logicGridMarks(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ mark: string; count: number }>(
      `select m.mark::text as mark, count(*)::int as count
         from logic_grid_attempt_marks m
         join attempts a on a.id = m.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        group by m.mark order by m.mark`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function attemptsFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<AttemptRow>(
      `select p.type_key as "typeKey", p.slug, a.completed_at is not null as completed
         from attempts a
         join puzzles p on p.id = a.puzzle_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        order by p.type_key, p.slug`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function cipherAttemptFor(
  email: string,
  typeKey: "caesar" | "keyword" | "book-cipher",
) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      answer: string | null;
      completed: boolean;
    }>(
      `select c.answer, a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join ${typeKey.replace("-", "_")}_attempts c on c.attempt_id = a.id
        where u.email = $1 and a.type_key = $2`,
      [email, typeKey],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function rotaAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      completed: boolean;
      instigator: string | null;
      steps: number[];
      pairs: string[];
    }>(
      `select a.completed_at is not null as completed,
              max(wi.name) as instigator,
              coalesce(array_agg(s.step order by s.step) filter (where s.step is not null), '{}') as steps,
              coalesce(array_agg(wa.name || '-' || wb.name order by s.step) filter (where s.step is not null), '{}') as pairs
         from attempts a
         join "user" u on u.id = a.user_id
         join puzzles p on p.id = a.puzzle_id
         left join rota_attempt_swaps s on s.attempt_id = a.id
         left join rota_workers wa on wa.id = s.worker_a_id
         left join rota_workers wb on wb.id = s.worker_b_id
         left join rota_attempts ra on ra.attempt_id = a.id
         left join rota_workers wi on wi.id = ra.instigator_worker_id
        where u.email = $1 and p.type_key = 'rota'
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function pictogramAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ guesses: number; completed: boolean }>(
      `select count(g.glyph_id)::int as guesses, a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join pictogram_cipher_attempts c on c.attempt_id = a.id
         left join pictogram_cipher_attempt_guesses g on g.attempt_id = c.attempt_id
        where u.email = $1 and a.type_key = 'pictogram-cipher'
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function gearTrainAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ completed: boolean; cogs: string[] }>(
      `select a.completed_at is not null as completed,
              coalesce(array_agg(c.row || ',' || c.col || ',' || c.teeth order by c.row, c.col) filter (where c.row is not null), '{}') as cogs
         from attempts a
         join "user" u on u.id = a.user_id
         join puzzles p on p.id = a.puzzle_id
         left join gear_train_attempt_cogs c on c.attempt_id = a.id
        where u.email = $1 and p.type_key = 'gear-train'
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function wordLadderAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ words: string[]; completed: boolean }>(
      `select coalesce(array_agg(r.word order by r.position) filter (where r.word is not null), '{}') as words,
              a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join word_ladder_attempts w on w.attempt_id = a.id
         left join word_ladder_attempt_rungs r on r.attempt_id = a.id
        where u.email = $1
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function wordWheelAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ words: string[]; completed: boolean }>(
      `select coalesce(array_agg(w.word order by w.word) filter (where w.word is not null), '{}') as words,
              a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join word_wheel_attempts x on x.attempt_id = a.id
         left join word_wheel_attempt_words w on w.attempt_id = a.id
        where u.email = $1
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function wordSearchAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ words: string[]; completed: boolean }>(
      `select coalesce(array_agg(f.word order by f.word) filter (where f.word is not null), '{}') as words,
              a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join word_search_attempts w on w.attempt_id = a.id
         left join word_search_attempt_found f on f.attempt_id = a.id
        where u.email = $1
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function knightsKnavesAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ roles: string[]; completed: boolean }>(
      `select coalesce(array_agg(r.character_position || ':' || r.role order by r.character_position) filter (where r.role is not null), '{}') as roles,
              a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join knights_knaves_attempts k on k.attempt_id = a.id
         left join knights_knaves_attempt_roles r on r.attempt_id = a.id
        where u.email = $1
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function napkinMathsAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      answer: string | null;
      completed: boolean;
    }>(
      `select n.answer::text as answer, a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join napkin_maths_attempts n on n.attempt_id = a.id
        where u.email = $1`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function oddOneOutAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      itemPosition: number | null;
      completed: boolean;
    }>(
      `select o.item_position as "itemPosition", a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join odd_one_out_attempts o on o.attempt_id = a.id
        where u.email = $1`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function acrosticAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      answer: string | null;
      completed: boolean;
    }>(
      `select c.answer, a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join acrostic_attempts c on c.attempt_id = a.id
        where u.email = $1
        order by a.started_at desc
        limit 1`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export async function chessProblemPlies(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ ply: number; from: string; to: string }>(
      `select p.ply::int as ply, p.from_file::text || p.from_rank::text as "from", p.to_file::text || p.to_rank::text as "to"
         from chess_problem_attempt_plies p
         join attempts a on a.id = p.attempt_id
         join "user" u on u.id = a.user_id
        where u.email = $1
        order by p.ply`,
      [email],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function detectiveSceneAttemptFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      found: number[];
      completed: boolean;
    }>(
      `select coalesce(array_agg(f.position order by f.position) filter (where f.position is not null), '{}') as found,
              a.completed_at is not null as completed
         from attempts a
         join "user" u on u.id = a.user_id
         join detective_scene_attempts x on x.attempt_id = a.id
         left join detective_scene_attempt_found f on f.attempt_id = a.id
        where u.email = $1
        group by a.id`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

/** Records a finished attempt, as the check action would, so a test can solve a puzzle without playing it. */
export async function completeAttemptFor(
  email: string,
  typeKey: string,
  slug: string,
) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    await pool.query(
      `insert into attempts (user_id, puzzle_id, started_at, completed_at, duration_ms)
       select u.id, p.id, now() - interval '1 minute', now(), 60000
         from "user" u, puzzles p
        where u.email = $1 and p.type_key = $2 and p.slug = $3`,
      [email, typeKey, slug],
    );
  } finally {
    await pool.end();
  }
}

export type SeededAttempt = {
  startedDaysAgo: number;
  savedDaysAgo?: number;
  completedDaysAgo?: number;
};

/**
 * Inserts one attempt per entry on distinct non-daily, non-weekly puzzles of the type (easiest first, then by
 * slug), each timestamp at noon London time the given number of days ago. Completed attempts take 60 seconds.
 */
export async function seedAttemptsFor(
  email: string,
  typeKey: string,
  seeded: SeededAttempt[],
) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  const noon = (param: string) =>
    `(((now() at time zone 'Europe/London')::date - ${param}::integer + time '12:00') at time zone 'Europe/London')`;
  try {
    for (const [index, attempt] of seeded.entries()) {
      await pool.query(
        `insert into attempts (user_id, puzzle_id, started_at, last_saved_at, completed_at, duration_ms)
         select u.id, p.id, ${noon("$4")}, ${noon("$5")},
                case when $6::integer is null then null else ${noon("$6")} end,
                case when $6::integer is null then null else 60000 end
           from "user" u,
                (select id from puzzles p
                  where p.type_key = $2 and p.published_at <= now()
                    and not exists (select 1 from hidden_puzzles h where h.puzzle_id = p.id)
                    and not exists (select 1 from daily_puzzles d where d.puzzle_id = p.id)
                    and not exists (select 1 from gear_daily g where g.puzzle_id = p.id)
                    and not exists (select 1 from weekly_puzzles w where w.puzzle_id = p.id)
                  order by p.difficulty, p.slug
                  offset $3 limit 1) p
          where u.email = $1`,
        [
          email,
          typeKey,
          index,
          attempt.startedDaysAgo,
          attempt.savedDaysAgo ??
            attempt.completedDaysAgo ??
            attempt.startedDaysAgo,
          attempt.completedDaysAgo ?? null,
        ],
      );
    }
  } finally {
    await pool.end();
  }
}

/** Moves a puzzle's `published_at` (the database's `now()` when `at` is null) and returns what it was, so the test can put it back. */
export async function setPublishedAt(
  typeKey: string,
  slug: string,
  at: Date | null,
) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ previous: Date }>(
      `with old as (select published_at from puzzles where type_key = $1 and slug = $2)
       update puzzles set published_at = coalesce($3::timestamptz, now())
        where type_key = $1 and slug = $2
       returning (select published_at from old) as previous`,
      [typeKey, slug, at],
    );
    return rows[0].previous;
  } finally {
    await pool.end();
  }
}

export async function trailReminderRows(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ id: string; confirmed: boolean }>(
      `select id, confirmed_at is not null as confirmed
         from trail_reminders where email = $1`,
      [email.toLowerCase()],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

/** Signs a token the way `src/lib/email/trail-confirm.ts` does, so the spec can open a real confirmation link. */
export function trailConfirmToken(reminderId: string) {
  const payload = Buffer.from(reminderId).toString("base64url");
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(`trail-confirm:${payload}`)
    .digest("base64url");
  return `${payload}.${signature}`;
}

/** Signs a token the way `src/lib/email/unsubscribe.ts` does, so the spec can open a real unsubscribe link. */
export async function unsubscribeToken(
  email: string,
  kind: "favourites" | "streak",
) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ id: string }>(
      `select id from "user" where email = $1`,
      [email],
    );
    const payload = Buffer.from(`${rows[0].id}.${kind}`).toString("base64url");
    const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
      .update(`unsubscribe:${payload}`)
      .digest("base64url");
    return `${payload}.${signature}`;
  } finally {
    await pool.end();
  }
}

export async function notificationSettings(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      notifyDigest: boolean;
      notifyStreak: boolean;
    }>(
      `select s.notify_digest as "notifyDigest", s.notify_streak as "notifyStreak"
         from user_settings s join "user" u on u.id = s.user_id
        where u.email = $1`,
      [email],
    );
    return rows[0];
  } finally {
    await pool.end();
  }
}

export type PublishedPuzzleRow = {
  typeKey: string;
  slug: string;
  daily: boolean;
  isNew: boolean;
};

/** Every listed puzzle (published, not hidden on the Desk) with the database's own reading of the New rule: within 14 × 24 hours of now, never a daily. */
export async function publishedPuzzles() {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<PublishedPuzzleRow>(
      `select p.type_key as "typeKey", p.slug,
              (d.puzzle_id is not null or g.puzzle_id is not null) as daily,
              (d.puzzle_id is null and g.puzzle_id is null
                and p.published_at > now() - interval '336 hours') as "isNew"
         from puzzles p
         left join daily_puzzles d on d.puzzle_id = p.id
         left join gear_daily g on g.puzzle_id = p.id
        where p.published_at <= now()
          and not exists (select 1 from hidden_puzzles h where h.puzzle_id = p.id)`,
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function puzzleIdFor(typeKey: string, slug: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ id: string }>(
      `select id from puzzles where type_key = $1 and slug = $2`,
      [typeKey, slug],
    );
    return rows[0]?.id;
  } finally {
    await pool.end();
  }
}

export async function puzzleTypeKeys() {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ key: string }>(`select key from puzzle_types order by sort`);
    return rows.map(({ key }) => key);
  } finally {
    await pool.end();
  }
}

/** The account's `user_settings.flat_desk`, or null with no settings row. */
export async function flatDeskFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ flat: boolean }>(
      `select s.flat_desk as flat from user_settings s join "user" u on u.id = s.user_id where u.email = $1`,
      [email],
    );
    return rows[0]?.flat ?? null;
  } finally {
    await pool.end();
  }
}

/** The feedback rows holding `body`, with what each is linked to. */
export async function feedbackRows(body: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{
      reason: string;
      puzzle: string | null;
      type: string | null;
      signedIn: boolean;
      replyEmail: string | null;
    }>(
      `select f.reason, p.slug as puzzle, t.type, f.user_id is not null as "signedIn", f.reply_email as "replyEmail"
         from feedback f
         left join feedback_puzzles fp on fp.feedback_id = f.id
         left join puzzles p on p.id = fp.puzzle_id
         left join feedback_puzzle_types t on t.feedback_id = f.id
        where f.body = $1`,
      [body],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function ratingsFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ liked: boolean }>(
      `select r.liked from puzzle_ratings r join "user" u on u.id = r.user_id where u.email = $1`,
      [email],
    );
    return rows.map(({ liked }) => liked);
  } finally {
    await pool.end();
  }
}

/** Makes the account an admin; rows in `admins` are added by SQL only. */
export async function grantAdmin(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    await pool.query(`insert into admins (user_id) select id from "user" where email = $1 on conflict do nothing`, [
      email,
    ]);
  } finally {
    await pool.end();
  }
}

/** A visitor's entry and page steps, in time order. */
export async function journeyRowsFor(visitorId: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ kind: string; path: string }>(
      `select kind_key as kind, path from events
        where visitor_id = $1 and kind_key in ('entry', 'page_step') order by occurred_at, id`,
      [visitorId],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

/** Gives each of the account's unfinished sudoku attempts an empty saved state, so the Desk lists them under Continue. */
export async function saveSudokuAttemptsFor(email: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    await pool.query(
      `insert into sudoku_attempts (attempt_id)
       select a.id from attempts a join "user" u on u.id = a.user_id
        where u.email = $1 and a.type_key = 'sudoku' and a.completed_at is null
       on conflict do nothing`,
      [email],
    );
  } finally {
    await pool.end();
  }
}

/** A visitor's puzzle events by kind: a start and a quick solve can reach the server in either order. */
export async function eventRowsFor(visitorId: string) {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL!),
  });
  try {
    const { rows } = await pool.query<{ kind: string; standalone: boolean }>(
      `select kind_key as kind, standalone from events
        where visitor_id = $1 and kind_key like 'puzzle\\_%' order by kind_key`,
      [visitorId],
    );
    return rows;
  } finally {
    await pool.end();
  }
}

export async function query<T extends Record<string, unknown>>(text: string, values: unknown[] = []) {
  const pool = new Pool({ connectionString: verifyFullSsl(process.env.DATABASE_URL!) });
  try {
    return (await pool.query<T>(text, values)).rows;
  } finally {
    await pool.end();
  }
}

/** A published daily anagram (the earliest, so the same whatever today is) with its answer's letters. */
export async function dailyAnagram() {
  const [row] = await query<{ slug: string; answer: string }>(
    `select p.slug, a.answer from puzzles p
       join daily_puzzles d on d.puzzle_id = p.id
       join anagram_puzzles a on a.puzzle_id = p.id
      where p.type_key = 'anagram' and p.published_at <= now()
      order by d.date limit 1`,
  );
  if (!row) throw new Error("No published daily anagram: run the build's daily top-up");
  return { typeKey: "anagram", slug: row.slug, letters: row.answer.replace(/[^a-z]/gi, "").toLowerCase() };
}

/** The link token an email would carry, signed as `src/lib/email` signs it. */
export function emailToken(scope: "daily-confirm" | "unsubscribe", payload: string) {
  const encoded = Buffer.from(payload).toString("base64url");
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(`${scope}:${encoded}`)
    .digest("base64url");
  return `${encoded}.${signature}`;
}
