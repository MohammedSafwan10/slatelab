/** Google sign-in with Better Auth. Server only. */
import { getSecret } from "astro:env/server";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin } from "better-auth/plugins";
import { getDb } from "@/lib/db";
import { forget, reclaim } from "@/lib/usage";

const SITE = "https://slatelab.nexdark.com";

export const isAdminEmail = (email: string) =>
  (getSecret("ADMIN_EMAILS") ?? "")
    .toLowerCase()
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
    .includes(email.toLowerCase());

/** False until the Google keys are set. */
export const authReady = () => Boolean(getSecret("GOOGLE_CLIENT_ID") && getSecret("GOOGLE_CLIENT_SECRET") && getSecret("BETTER_AUTH_SECRET"));

function create() {
  return betterAuth({
    database: getDb(),
    secret: getSecret("BETTER_AUTH_SECRET"),
    baseURL: getSecret("BETTER_AUTH_URL") || SITE,
    socialProviders: {
      google: {
        clientId: getSecret("GOOGLE_CLIENT_ID")!,
        clientSecret: getSecret("GOOGLE_CLIENT_SECRET")!,
        prompt: "select_account",
      },
    },
    // freshAge 0 lets a learner delete the account without signing in again first.
    session: { expiresIn: 60 * 60 * 24 * 14, freshAge: 0 },
    // Traefik sets this header itself, so a visitor cannot choose it.
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },
    user: { deleteUser: { enabled: true, afterDelete: async (user) => forget(user.id, user.email) } },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, role: user.emailVerified && isAdminEmail(user.email) ? "admin" : "user" } }),
          after: async (user) => reclaim(user.id, user.email),
        },
      },
    },
    plugins: [admin()],
  });
}

let auth: Promise<ReturnType<typeof create>> | null = null;

/** The first call also creates or updates the tables. */
export function getAuth() {
  auth ??= (async () => {
    const made = create();
    await (await getMigrations(made.options)).runMigrations();
    return made;
  })().catch((error) => {
    auth = null;
    throw error;
  });
  return auth;
}

export interface Visitor {
  id: string;
  name: string;
  email: string;
  image: string | null;
  admin: boolean;
}

export async function visitor(headers: Headers): Promise<Visitor | null> {
  // Local development works without Google keys. A built site never does.
  if (!authReady()) return import.meta.env.DEV ? { id: "dev", name: "Developer", email: "dev@localhost", image: null, admin: true } : null;
  const found = await (await getAuth()).api.getSession({ headers });
  if (!found) return null;
  const { id, name, email, image, emailVerified } = found.user;
  return { id, name, email, image: image ?? null, admin: emailVerified && isAdminEmail(email) };
}
