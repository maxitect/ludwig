import { withArticle } from "@/config/site";

export const puzzleCardAlt = (title: string, typeName: string) =>
  `${title}, ${withArticle(typeName)}, unsolved, on an unofficial Ludwig fan site card`;

export const typeCardAlt = "A puzzle of this type, unsolved, on an unofficial Ludwig fan site card";
