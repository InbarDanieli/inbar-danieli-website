import { SITE_URL, profileMarkdown } from "../(helpers)/profile";

export const dynamic = "force-static";

export function GET() {
  return new Response(profileMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${SITE_URL}/>; rel="canonical"`,
      Vary: "Accept, User-Agent",
    },
  });
}
