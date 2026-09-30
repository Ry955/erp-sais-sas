"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";

export async function loginAction(_prev: unknown, formData: FormData) {
  const login    = (formData.get("login")    as string | null)?.trim() ?? "";
  const password = (formData.get("password") as string | null) ?? "";

  if (!login || !password) {
    return { error: "Identifiant et mot de passe requis" };
  }

  try {
    await signIn("credentials", { login, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Identifiant ou mot de passe incorrect" };
    }
    throw error; // NEXT_REDIRECT — doit être re-lancé
  }
  return null;
}
