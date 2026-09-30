import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    Credentials({
      credentials: {
        login:    { label: "Email ou pseudo", type: "text" },
        password: { label: "Mot de passe",    type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.login || !credentials?.password) return null;
        const login    = credentials.login as string;
        const password = credentials.password as string;

        const user = await prisma.user.findFirst({
          where: {
            AND: [
              { isActive: true },
              { email: { not: "system@erp.local" } },
              { OR: [{ email: login }, { username: login }] },
            ],
          },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return {
          id:                 user.id,
          email:              user.email,
          name:               `${user.firstName} ${user.lastName}`,
          mustChangePassword: user.mustChangePassword,
          systemRole:         user.systemRole as string,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id                = user.id;
        token.mustChangePassword = (user as { mustChangePassword?: boolean }).mustChangePassword ?? false;
        token.systemRole        = (user as { systemRole?: string }).systemRole ?? "VIEWER";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id                = token.id as string;
      session.user.mustChangePassword = token.mustChangePassword as boolean;
      session.user.systemRole        = token.systemRole as string;
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8h — caps JWT validity to limit exposure if an account is disabled between requests
});
