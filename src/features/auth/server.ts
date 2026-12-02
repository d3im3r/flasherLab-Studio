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
  if (trimmed.includes("[YOUR-PASSWORD]") || trimmed.includes("[YOUR-PROJECT-REF]")) {
    if (!globalForAuth.__flasherlabWarnedPlaceholderDb) {
      globalForAuth.__flasherlabWarnedPlaceholderDb = true;
      console.warn(
        "[FlasherLab Auth] DATABASE_URL contains placeholder credentials. Using local storage adapter."
      );
    }
    return false;
  }
  return true;
}

function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  if (!process.env.NEXT_E2E && !isBuildPhase && hasValidDatabaseUrl(connectionString)) {
    const normalizedConnectionString = connectionString.replace(/:(\[)([^\][]+)(\])@/, ":$2@");
    if (!globalForAuth.__flasherlabPgPool) {
      globalForAuth.__flasherlabPgPool = new Pool({
        connectionString: normalizedConnectionString,
        max: 10,
        idleTimeoutMillis: 30000,
      });
    }
    return globalForAuth.__flasherlabPgPool;
  }
  if (!globalForAuth.__flasherlabMemoryDb) {
    globalForAuth.__flasherlabMemoryDb = loadPersistedStore();
  }
  return memoryAdapter(globalForAuth.__flasherlabMemoryDb);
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
  secret: process.env.BETTER_AUTH_SECRET || "flasherlab-studio-auth-secret-key-esp32-2026",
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
