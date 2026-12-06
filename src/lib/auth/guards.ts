import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth/auth";
import { getServerEnv } from "@/lib/env";
import type { UserRole } from "@/models/User";

export function getAuthEnvironmentReadiness(): {
  databaseConfigured: boolean;
  authSecretConfigured: boolean;
  googleOAuthConfigured: boolean;
} {
  const env = getServerEnv();
  return {
    databaseConfigured: Boolean(env.MONGODB_URI),
    authSecretConfigured: Boolean(env.AUTH_SECRET),
    googleOAuthConfigured: Boolean(
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ),
  };
}

/**
 * Reads the current Auth.js session safely without throwing when AUTH_SECRET
 * has not yet been provisioned in a fresh preview environment.
 */
export async function safeAuth(): Promise<Session | null> {
  try {
    return await auth();
  } catch {
    return null;
  }
}

export async function requireApiAuth(): Promise<
  | { authorized: true; userId: string; role: UserRole; session: Session }
  | { authorized: false; response: NextResponse }
> {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "DATABASE_NOT_CONFIGURED",
            message:
              "MongoDB is not configured yet. Add MONGODB_URI to .env.local or Vercel.",
          },
        },
        { status: 503 }
      ),
    };
  }

  const session = await safeAuth();
  if (!session?.user?.id) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required.",
          },
        },
        { status: 401 }
      ),
    };
  }

  return {
    authorized: true,
    userId: session.user.id,
    role: session.user.role ?? "user",
    session,
  };
}

export async function requireApiRole(allowedRoles: UserRole[]): Promise<
  | { authorized: true; userId: string; role: UserRole; session: Session }
  | { authorized: false; response: NextResponse }
> {
  const result = await requireApiAuth();
  if (!result.authorized) {
    return result;
  }
  if (!allowedRoles.includes(result.role)) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "You do not have permission to perform this action.",
          },
        },
        { status: 403 }
      ),
    };
  }
  return result;
}
