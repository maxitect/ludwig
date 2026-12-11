import "server-only";
import {
  AppBskyEmbedExternal,
  AtpAgent,
  RichText,
} from "@atproto/api";

const SERVICE = "https://bsky.social";
const RECENT_POSTS = 50;

type Card = { uri: string; title: string; description: string; image: Uint8Array };

/** Signs in to the site's own Bluesky account with an app password. Reads its own posts and creates new ones; nothing else. */
export async function blueskyClient(identifier: string, password: string) {
  const agent = new AtpAgent({ service: SERVICE });
  const { data: session } = await agent.login({ identifier, password });
  return {
    /** The account's latest top-level posts: each one's text and the link of its card, if it has one. */
    async recentPosts() {
      const { data } = await agent.getAuthorFeed({
        actor: session.did,
        limit: RECENT_POSTS,
        filter: "posts_no_replies",
      });
      return data.feed.map(({ post }) => ({
        text: typeof post.record.text === "string" ? post.record.text : "",
        link: AppBskyEmbedExternal.isView(post.embed)
          ? post.embed.external.uri
          : undefined,
      }));
    },
    /** Posts `text` with its hashtags as tags and `card` as the link card. */
    async post(text: string, card: Card) {
      const rich = new RichText({ text });
      rich.detectFacetsWithoutResolution();
      const { data } = await agent.uploadBlob(card.image, {
        encoding: "image/png",
      });
      await agent.post({
        text: rich.text,
        facets: rich.facets,
        langs: ["en-GB"],
        embed: {
          $type: "app.bsky.embed.external",
          external: {
            uri: card.uri,
            title: card.title,
            description: card.description,
            thumb: data.blob,
          },
        },
      });
    },
  };
}

export type BlueskyClient = Awaited<ReturnType<typeof blueskyClient>>;
