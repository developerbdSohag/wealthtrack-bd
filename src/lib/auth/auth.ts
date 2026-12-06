import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { UserModel, type UserRole } from "@/models/User";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

function buildProviders(): NextAuthConfig["providers"] {
  const env = getServerEnv();
  const providers: NextAuthConfig["providers"] = [
    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const { MONGODB_URI } = getServerEnv();
        if (!MONGODB_URI) {
          return null;
        }

        await connectToDatabase();
        const email = parsed.data.email.toLowerCase().trim();
        const user = await UserModel.findOne({ email }).select("+passwordHash");
        if (!user || !user.passwordHash) {
          return null;
        }

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!valid) {
          return null;
        }

        await UserModel.updateOne(
          { _id: user._id },
          { $set: { lastLoginAt: new Date() } }
        );

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          emailVerified: user.emailVerified,
        };
      },
    }),
  ];

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.push(
      Google({
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      })
    );
  }

  return providers;
}

const env = getServerEnv();

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: buildProviders(),
  secret:
    env.AUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "wealthtrack-bd-dev-secret-replace-in-production"
      : undefined),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const { MONGODB_URI } = getServerEnv();
        if (!MONGODB_URI) {
          return false;
        }
        await connectToDatabase();
        const email = user.email.toLowerCase().trim();
        const existing = await UserModel.findOne({ email });
        if (!existing) {
          const created = await UserModel.create({
            name: user.name || email.split("@")[0],
            email,
            image: user.image || undefined,
            provider: "google",
            role: "user",
            emailVerified: new Date(),
            lastLoginAt: new Date(),
          });
          user.id = created._id.toString();
          user.role = created.role;
          user.emailVerified = created.emailVerified;
        } else {
          existing.lastLoginAt = new Date();
          if (!existing.emailVerified) {
            existing.emailVerified = new Date();
          }
          if (user.image && !existing.image) {
            existing.image = user.image;
          }
          await existing.save();
          user.id = existing._id.toString();
          user.role = existing.role;
          user.emailVerified = existing.emailVerified;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "user";
        token.emailVerifiedAt = user.emailVerified
          ? new Date(user.emailVerified).toISOString()
          : null;
      }
      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as UserRole) ?? "user";
        session.user.emailVerifiedAt =
          typeof token.emailVerifiedAt === "string"
            ? token.emailVerifiedAt
            : null;
      }
      return session;
    },
  },
});
