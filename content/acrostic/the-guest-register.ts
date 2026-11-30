import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/acrostic/schema";

export const meta = {
  slug: "the-guest-register",
  title: "The Guest Register",
  difficulty: 1,
  sourceNote: "Original puzzle by the Ludwig authors.",
  publishedAt: stepPublishedAt(1),
  volume: "the-snowed-in-case",
  volumePosition: 1,
} satisfies ContentMeta;

export const content = {
  rule: "first_letter_line",
  lines: [
    "Boots left outside Room 4 are to be dried and polished by the night porter.",
    "Eight places are laid for the carol supper, one more than were booked.",
    "Late arrivals through the snow sign below the line.",
    "Lamps on the east stair are to be trimmed before dark.",
    "Ashes from the lounge grate go out by the side door in the morning.",
    "Water in the upper corridor is cold again while the boiler is coaxed.",
    "All keys are to be handed to the desk before the evening meal.",
    "Yule log ordered from the estate has not come up the hill.",
    "Room 7 asked for an extra blanket and a hot brick at nine.",
    "One guest in Room 3 has gone up early with a headache.",
    "Orders for the carol supper close at six sharp.",
    "Mrs Pym will lock the cellar herself at ten.",
    "Early tea for Room 9 at seven, with the paper if it can get through.",
    "Luggage from the late motor car is to be taken up by the night porter.",
    "Every fire is to be banked by midnight, except in the lounge.",
    "Visitors' book to be signed by all who stay the night.",
    "Eggs are short, so breakfast on Christmas morning will be porridge.",
    "Night porter takes the front desk from ten until the morning shift.",
    "Sherry is served in the lounge after the carols, not before.",
    "Evening post did not come, as the road is shut at the bridge.",
    "Assistance on the stairs for the Colonel, whose right arm has been in a sling since a fall on the ice.",
    "Last orders at the bar are at eleven on Christmas Eve.",
    "Extra coal is in the scuttle on every landing.",
    "Dinner is at seven, and the dining room doors are shut at eight.",
  ],
} satisfies Content;
