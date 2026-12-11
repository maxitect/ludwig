import { ogContentType, ogImage, ogSize, SiteCard } from "@/lib/og/card";

export const alt = "Ludwig. Unofficial fan site";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage(<SiteCard />);
}
