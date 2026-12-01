import type * as schema from "./schema";

type ClueSource = Record<
  schema.Clue["kind"],
  { label: string; broken: string }
>;

const SITE_WORDING = {
  boardLabel: "Work zones",
  postWord: "zone",
  person: "worker",
  favour: "favour",
  briefTitle: "Incident sheet",
  clueSource: {
    adjacent_only: { label: "Site rule", broken: "The site rule does not hold" },
    unpowered_square: {
      label: "Site log",
      broken: "The site log does not hold",
    },
    never_in_rank: { label: "Site log", broken: "The site log does not hold" },
    max_swaps: {
      label: "Supervisor",
      broken: "The supervisor's count does not hold",
    },
    not_instigator: { label: "Site log", broken: "The site log does not hold" },
  } satisfies ClueSource,
};

const HOTEL_WORDING = {
  boardLabel: "Staff posts",
  postWord: "post",
  person: "member of staff",
  favour: "change",
  briefTitle: "The manager's note",
  clueSource: {
    adjacent_only: { label: "House rule", broken: "The house rule does not hold" },
    unpowered_square: {
      label: "Night book",
      broken: "The night book does not hold",
    },
    never_in_rank: {
      label: "Night book",
      broken: "The night book does not hold",
    },
    max_swaps: {
      label: "Night book",
      broken: "The night book's count does not hold",
    },
    not_instigator: {
      label: "Night book",
      broken: "The night book does not hold",
    },
  } satisfies ClueSource,
};

/** The rota's fixed copy: a hotel's on a step of the Snowed-In Case, the show's building site everywhere else. */
export const wordingFor = (trail?: boolean) =>
  trail ? HOTEL_WORDING : SITE_WORDING;
