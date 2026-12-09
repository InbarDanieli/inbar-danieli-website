import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// AI agents that fetch a page on behalf of a person.
const AI_FETCHER_UA =
  /ChatGPT-User|Claude-User|Claude-Web|Perplexity-User|MistralAI-User|DuckAssistBot/i;

function wantsMarkdown(request: NextRequest) {
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/markdown")) return true;
  // AI fetchers that don't explicitly ask for HTML (e.g. Accept: */*)
  const userAgent = request.headers.get("user-agent") || "";
  return AI_FETCHER_UA.test(userAgent) && !accept.includes("text/html");
}

// Markdown content negotiation for AI agents (Accept: text/markdown).
// The homepage has a markdown twin at /index.md; every other non-crochet,
// extension-less path is a 404 on this site, so answer with a markdown 404.
// If you add new public pages, give them a markdown twin or allow them here.
function markdownResponse(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.search = "";
  if (pathname === "/") {
    url.pathname = "/index.md";
    return NextResponse.rewrite(url);
  }
  url.pathname = "/not-found.md";
  const headers = new Headers(request.headers);
  headers.set("x-original-path", pathname);
  return NextResponse.rewrite(url, { request: { headers } });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/crochet")) {
    const hasExtension = /\.[^/]+$/.test(pathname);
    if (!hasExtension && wantsMarkdown(request)) {
      return markdownResponse(request);
    }
    return NextResponse.next();
  }

  // Public routes that don't require authentication
  const isPublicRoute =
    pathname === "/crochet/login" ||
    pathname === "/crochet/signup" ||
    !pathname.startsWith("/crochet");

  // Check if session cookie exists (lightweight check for Edge runtime)
  const sessionCookie = request.cookies.get("session_token");
  const hasSessionCookie = !!sessionCookie?.value;

  // If trying to access protected route without session cookie, redirect to login
  if (!isPublicRoute && !hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/crochet/login";
    return NextResponse.redirect(url);
  }

  // If has session cookie and trying to access login/signup, redirect to dashboard
  if (
    hasSessionCookie &&
    (pathname === "/crochet/login" || pathname === "/crochet/signup")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/crochet/dashboard";
    return NextResponse.redirect(url);
  }

  // Handle /crochet redirect to dashboard
  if (pathname === "/crochet" || pathname === "/crochet/") {
    const url = request.nextUrl.clone();
    url.pathname = "/crochet/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Everything except Next internals and API routes
  matcher: ["/((?!_next/|api/).*)"],
};
