import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/models/User";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      emailVerifiedAt: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
    role?: UserRole;
    emailVerified?: Date | null;
  }
}
