import type { NextRequest } from "next/server";
import { notFoundMarkdown } from "../(helpers)/profile";

// Reached via middleware rewrite when an agent requests a missing page with
// Accept: text/markdown. The original path is passed in the x-original-path header.
export function GET(request: NextRequest) {
  const path = request.headers.get("x-original-path") || "/";
  return new Response(notFoundMarkdown(path), {
    status: 404,
    headers: { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept, User-Agent" },
  });
}
