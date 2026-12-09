import { profileMarkdown } from "../(helpers)/profile";

export const dynamic = "force-static";

export function GET() {
  return new Response(profileMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: '<https://inbardanieli.com/>; rel="canonical"',
      Vary: "Accept",
    },
  });
}
