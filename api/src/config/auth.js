import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin, jwt } from "better-auth/plugins";
import { db, client } from "./db.js";

const isProduction = process.env.NODE_ENV === "production";

const configuredOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const trustedOrigins = [
  ...new Set([
    ...configuredOrigins,
    ...(!isProduction ? ["http://localhost:3000"] : []),
  ]),
];

if (isProduction && configuredOrigins.length === 0) {
  throw new Error(
    "BETTER_AUTH_TRUSTED_ORIGINS is required in production.",
  );
}

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,

  trustedOrigins,

  user: {
    additionalFields: {
      userRole: {
        type: "string",
        required: false,
        defaultValue: "STUDENT",
        input: false,
      },
    },
  },

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },

  advanced: {
    defaultCookieAttributes: {
      sameSite: isProduction ? "none" : "lax",
      secure: isProduction,
    },
  },

  plugins: [
    admin(),
    jwt(),
  ],
});