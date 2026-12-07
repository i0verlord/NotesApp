import { createClerkClient } from "@clerk/backend";
import { handleApi } from "./api.js";

// Returns the Clerk userId for a valid session token, otherwise null.
async function authenticateWithClerk(request, env) {
  // Header tokens only. Clerk would also accept its __session cookie, which a
  // browser attaches on its own, so cookie auth would open the API to CSRF.
  if (!/^Bearer\s+\S+/i.test(request.headers.get("authorization") || "")) return null;

  const clerk = createClerkClient({
    secretKey: env.CLERK_SECRET_KEY,
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
  });
  const state = await clerk.authenticateRequest(request, {
    acceptsToken: "session_token",
    // Rejects tokens minted for another site.
    authorizedParties: (env.CLERK_AUTHORIZED_PARTIES || "").split(",").filter(Boolean),
  });
  return state.isAuthenticated ? state.toAuth().userId : null;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, { authenticate: authenticateWithClerk });
      } catch (err) {
        console.error("api error", err);
        return Response.json({ error: "internal_error" }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
