import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      mustChangePassword: boolean;
      systemRole: string;
    };
  }
  interface User {
    mustChangePassword?: boolean;
    systemRole?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    mustChangePassword?: boolean;
    systemRole?: string;
  }
}
