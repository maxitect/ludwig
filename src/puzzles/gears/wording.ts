const DANCE_WORDING = {
  gear: "Gear",
  seeing: (count: number) => `${count === 1 ? "dancer sees" : "dancers see"} the victim`,
  sees: "Sees victim",
  name: "Accuse",
  nameTitle: "Accuse a gear",
  nameQuestion: "Which gear is the killer?",
  nameLegend: "Killer gear",
  toName: "to accuse",
  play: "Play dance",
  pause: "Pause dance",
  scrubber: "Dance scrubber",
};

const WHEEL_WORDING: typeof DANCE_WORDING = {
  gear: "Wheel",
  seeing: (count) => `${count === 1 ? "wheel points" : "wheels point"} at the dot`,
  sees: "Points at dot",
  name: "Name the wheel",
  nameTitle: "Name the wheel",
  nameQuestion: "Which wheel does not belong?",
  nameLegend: "The wheel that does not belong",
  toName: "to name a wheel",
  play: "Run the train",
  pause: "Pause the train",
  scrubber: "Train scrubber",
};

const WHEEL_PUZZLES = new Set(["the-orrery"]);

/** Whether a gear puzzle is a clockwork train in a story with no dance and no killer. None of these has swaps. */
export const isWheelTrain = (slug?: string) => slug !== undefined && WHEEL_PUZZLES.has(slug);

/** The gear solver's fixed copy: wheels for a clockwork train, the show's dance everywhere else. */
export const wordingFor = (slug?: string) => (isWheelTrain(slug) ? WHEEL_WORDING : DANCE_WORDING);

export type GearWording = typeof DANCE_WORDING;
