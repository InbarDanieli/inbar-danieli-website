import { SITE_URL } from "../(helpers)/profile";

// Hand-written instead of app/robots.ts because Next's robots metadata
// does not support the non-standard Schemamap directive.
export const dynamic = "force-static";

export function GET() {
  const body = `User-Agent: *
Allow: /
Disallow: /api/
Disallow: /crochet/

Sitemap: ${SITE_URL}/sitemap.xml
Schemamap: ${SITE_URL}/schemamap.xml
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
