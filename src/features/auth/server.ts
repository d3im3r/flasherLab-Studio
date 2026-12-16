import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { Pool } from "pg";
import fs from "fs";
import path from "path";

type MemoryStore = {
  user: Record<string, unknown>[];
  session: Record<string, unknown>[];
  account: Record<string, unknown>[];
  verification: Record<string, unknown>[];
};

const globalForAuth = globalThis as unknown as {
  __flasherlabPgPool?: Pool;
  __flasherlabMemoryDb?: MemoryStore;
  __flasherlabWarnedPlaceholderDb?: boolean;
};

import { ADMIN_EMAIL } from "./server-constants";
export { ADMIN_EMAIL };

const AUTH_FILE = path.join(process.cwd(), ".data", "auth-store.json");

function loadPersistedStore(): MemoryStore {
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const data = JSON.parse(fs.readFileSync(AUTH_FILE, "utf-8"));
      if (data && Array.isArray(data.user) && Array.isArray(data.session)) {
        return data as MemoryStore;
      }
    }
  } catch (err) {
    console.warn("[FlasherLab Auth] Could not read persisted auth store:", err);
  }
  return {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
}

export function persistMemoryDb() {
  if (!globalForAuth.__flasherlabMemoryDb) return;
  try {
    const dir = path.dirname(AUTH_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      AUTH_FILE,
      JSON.stringify(globalForAuth.__flasherlabMemoryDb, null, 2),
      "utf-8"
    );
  } catch (err) {
    console.warn("[FlasherLab Auth] Could not persist auth store:", err);
  }
}

function hasValidDatabaseUrl(url: string | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes("[YOUR-PASSWORD]") ||
    trimmed.includes("[YOUR-PROJECT-REF]") ||
    trimmed.includes("ep-example.") ||
    trimmed.includes("://user:password@")
  ) {
    if (!globalForAuth.__flasherlabWarnedPlaceholderDb) {
      globalForAuth.__flasherlabWarnedPlaceholderDb = true;
      console.warn(
        "[FlasherLab Auth] DATABASE_URL contains placeholder credentials."
      );
    }
    return false;
  }
  return true;
}

function isRemotePostgresHost(connectionString: string): boolean {
  return !/\/\/[^/]*@(localhost|127\.0\.0\.1)(:|\/)/i.test(connectionString);
}

function sanitizePgConnectionString(connectionString: string, useTls: boolean): string {
  if (!useTls) return connectionString;
  try {
    const parsed = new URL(connectionString);
    // pg-connection-string convierte sslmode=require en verify-full y pisa ssl.rejectUnauthorized=false
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("sslrootcert");
    parsed.searchParams.delete("sslcert");
    parsed.searchParams.delete("sslkey");
    return parsed.toString();
  } catch {
    return connectionString.replace(/([?&])sslmode=[^&]*/gi, "$1").replace(/[?&]$/, "");
  }
}

function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const isServerlessProd = Boolean(process.env.VERCEL) && !isBuildPhase;

  if (!process.env.NEXT_E2E && !isBuildPhase && hasValidDatabaseUrl(connectionString)) {
    const normalizedConnectionString = connectionString.replace(/:(\[)([^\][]+)(\])@/, ":$2@");
    if (!globalForAuth.__flasherlabPgPool) {
      const useTls =
        isRemotePostgresHost(normalizedConnectionString) &&
        (normalizedConnectionString.includes("supabase.") ||
          normalizedConnectionString.includes("neon.tech") ||
          normalizedConnectionString.includes("sslmode=require"));

      const finalConnectionString = sanitizePgConnectionString(
        normalizedConnectionString,
        useTls
      );

      globalForAuth.__flasherlabPgPool = new Pool({
        connectionString: finalConnectionString,
        max: process.env.VERCEL ? 3 : 5,
        idleTimeoutMillis: 15000,
        connectionTimeoutMillis: 10000,
        ...(useTls ? { ssl: { rejectUnauthorized: false } } : {}),
      });
    }
    return globalForAuth.__flasherlabPgPool;
  }

  if (isServerlessProd) {
    throw new Error(
      "[FlasherLab Auth] DATABASE_URL válido es obligatorio en Vercel/producción. Configura tu URL de Supabase Pooler en Environment Variables."
    );
  }

  if (!globalForAuth.__flasherlabMemoryDb) {
    globalForAuth.__flasherlabMemoryDb = loadPersistedStore();
  }
  return memoryAdapter(globalForAuth.__flasherlabMemoryDb);
}

function getAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const isProdRuntime = process.env.NODE_ENV === "production" && !isBuildPhase;

  if (secret && secret.length >= 32 && !secret.includes("replace-with-")) {
    return secret;
  }

  if (isProdRuntime) {
    throw new Error(
      "[FlasherLab Auth] BETTER_AUTH_SECRET (>= 32 caracteres) es obligatorio en producción."
    );
  }

  return "dev-only-flasherlab-secret-do-not-use-in-production-32ch";
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

export const isGoogleAuthConfigured = Boolean(googleClientId && googleClientSecret);

const configuredUrl = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim().replace(/\/+$/, "")}`
  : undefined;
const vercelPreviewUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL.trim().replace(/\/+$/, "")}`
  : undefined;

const baseURL = process.env.NODE_ENV === "development"
  ? "http://localhost:3000"
  : configuredUrl || vercelProdUrl || vercelPreviewUrl || "http://localhost:3000";

export const auth = betterAuth({
  database: getDatabase(),
  secret: getAuthSecret(),
  baseURL,
  trustedOrigins: Array.from(
    new Set([
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      ...(configuredUrl ? [configuredUrl] : []),
      ...(vercelProdUrl ? [vercelProdUrl] : []),
      ...(vercelPreviewUrl ? [vercelPreviewUrl] : []),
    ])
  ),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  databaseHooks: {
    user: {
      create: {
        before: async user => {
          const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
          return {
            data: {
              ...user,
              role: isAdmin ? "admin" : "user",
            },
          };
        },
        after: async (user, ctx) => {
          const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
          if (!isAdmin && ctx?.context?.adapter) {
            try {
              await ctx.context.adapter.update({
                model: "user",
                where: [{ field: "id", value: user.id }],
                update: {
                  banned: true,
                  banReason: "Pending admin approval",
                },
              });
              await ctx.context.adapter.deleteMany({
                model: "session",
                where: [{ field: "userId", value: user.id }],
              });
            } catch (err) {
              console.error("[FlasherLab Auth] Failed to set pending ban for new user:", err);
            }
          }
          persistMemoryDb();
        },
      },
      update: {
        after: async () => {
          persistMemoryDb();
        },
      },
    },
    session: {
      create: {
        after: async () => {
          persistMemoryDb();
        },
      },
      delete: {
        after: async () => {
          persistMemoryDb();
        },
      },
    },
  },
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : undefined,
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    nextCookies(),
  ],
});

export async function requireApprovedSession(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  if (!session?.user) {
    return { ok: false as const, status: 401, error: "Authentication required." };
  }
  const user = session.user as typeof session.user & { banned?: boolean | null; role?: string | null };
  if (user.banned) {
    return { ok: false as const, status: 403, error: "Account pending administrator approval." };
  }
  return { ok: true as const, session, user };
}
