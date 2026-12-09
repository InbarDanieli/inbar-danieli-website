import { schemaFeedJsonl } from "../(helpers)/profile";

export const dynamic = "force-static";

export function GET() {
  return new Response(schemaFeedJsonl(), {
    headers: { "Content-Type": "application/jsonl; charset=utf-8" },
  });
}
