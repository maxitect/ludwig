import { cacheLife } from "next/cache";
import { ogContentType, ogPng, ogSize, pngResponse, SiteCard } from "@/lib/og/card";

export const alt = "Ludwig. Unofficial fan site";
export const size = ogSize;
export const contentType = ogContentType;

async function sitePng() {
  "use cache";
  cacheLife("max");
  return ogPng(<SiteCard />);
}

export default async function Image() {
  return pngResponse(await sitePng());
}
