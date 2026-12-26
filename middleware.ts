/**
 * Clerk session on every page and API route except public ones.
 *
 * Public: sign-in, sign-up, POST /api/ingest (collector secret), GET /api/health,
 * GET /api/cron/rules (CRON_SECRET).
 * When Clerk keys are placeholders, middleware is a no-op so `next build`
 * and Vitest work without a Clerk account.
 *
 * ?demo=1 / ?demo=0 sets the hvac_demo cookie on the response *before* any
 * Clerk sign-in redirect, so iPhone Safari keeps demo intent across auth.
 *
 * This file stays Edge-safe: it does not import node:crypto or Prisma.
 */

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";

import { clerkKeysConfigured } from "./hub/clerk-keys";

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/ingest(.*)",
  "/api/health(.*)",
  "/api/cron(.*)",
  "/openapi.json",
]);

const DEMO_COOKIE = "hvac_demo";

/** Apply demo cookie from ?demo= query onto a response (HTTPS-safe). */
function applyDemoQueryCookie(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const flag = request.nextUrl.searchParams.get("demo");
  if (flag !== "1" && flag !== "0") return response;
  const secure = request.nextUrl.protocol === "https:";
  if (flag === "1") {
    response.cookies.set(DEMO_COOKIE, "1", {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure,
    });
  } else {
    response.cookies.set(DEMO_COOKIE, "", {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
      secure,
    });
  }
  return response;
}

function passthrough(request: NextRequest) {
  return applyDemoQueryCookie(request, NextResponse.next());
}

export default clerkKeysConfigured()
  ? clerkMiddleware(async (auth, req) => {
      if (!isPublicRoute(req)) {
        const session = await auth();
        if (!session.userId) {
          // Set demo cookie on the sign-in redirect so ?demo=1 survives auth.
          const redirect = session.redirectToSignIn({
            returnBackUrl: req.url,
          });
          return applyDemoQueryCookie(req, redirect as NextResponse);
        }
      }
      return applyDemoQueryCookie(req, NextResponse.next());
    })
  : passthrough;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
