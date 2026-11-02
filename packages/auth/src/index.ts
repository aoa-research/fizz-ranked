import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createDb, authSchema } from "@fizzranked/db";
import { sendTransactionalEmail } from "@fizzranked/email";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function createAuth() {
  const db = createDb();
  const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

  return betterAuth({
    appName: "FizzRanked",
    baseURL,
    secret: requireEnv("BETTER_AUTH_SECRET"),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: authSchema,
    }),
    user: { modelName: "user" },
    session: {
      modelName: "session",
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    account: { modelName: "account" },
    verification: { modelName: "verification" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      sendResetPassword: async ({ user, url }) => {
        await sendTransactionalEmail({
          to: user.email,
          subject: "Reset your FizzRanked password",
          text: `Reset your password: ${url}`,
          html: `<p>Reset your password:</p><p><a href="${url}">${url}</a></p>`,
        });
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await sendTransactionalEmail({
          to: user.email,
          subject: "Verify your FizzRanked email",
          text: `Verify your email: ${url}`,
          html: `<p>Verify your email:</p><p><a href="${url}">${url}</a></p>`,
        });
      },
    },
    trustedOrigins: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://fizzranked.com",
      "https://www.fizzranked.com",
      "https://api.fizzranked.com",
      "https://studio.fizzranked.com",
      "https://lab.fizzranked.com",
      "https://play.fizzranked.com",
    ],
    advanced: {
      database: {
        // Match auth_* uuid PKs in packages/db (DATA-MODEL.md)
        generateId: "uuid",
      },
      crossSubDomainCookies: {
        enabled: process.env.NODE_ENV === "production",
        domain: ".fizzranked.com",
      },
      useSecureCookies: process.env.NODE_ENV === "production",
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
