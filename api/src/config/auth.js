import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin, jwt } from "better-auth/plugins";
import { db, client } from "./db.js";

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,

  trustedOrigins: ["http://localhost:3000"],

  // School Diary User Roles
  user: {
    additionalFields: {
      userRole: {
        type: [
          "ADMIN",
          "TEACHER",
          "STUDENT",
          "PARENT",
          "ACTIVITY_COORDINATOR",
        ],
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

  plugins: [
    admin(),
    jwt(),
  ],
});
