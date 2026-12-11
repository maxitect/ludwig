export const ADMIN_RANGES = [7, 30, 90] as const;
export type AdminRange = (typeof ADMIN_RANGES)[number];
export const DEFAULT_ADMIN_RANGE: AdminRange = 30;

export const ADMIN_PATH = "/admin";
export const TOP_PUZZLES_LIMIT = 10;
export const TOP_COUNTRIES_LIMIT = 10;
export const FUNNEL_LIMIT = 15;
