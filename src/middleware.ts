import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl } = req;
  const session     = req.auth;
  const isLoggedIn  = !!session?.user;

  const isLoginPage      = nextUrl.pathname === "/login";
  const isChangePassPage = nextUrl.pathname.startsWith("/changer-mot-de-passe");
  const isApiAuth        = nextUrl.pathname.startsWith("/api/auth");
  const isApiRoute       = nextUrl.pathname.startsWith("/api/") && !isApiAuth;

  if (isApiAuth) return NextResponse.next();

  // Routes API non-auth → retourner 401 JSON (pas de redirect HTML)
  if (isApiRoute && !isLoggedIn) {
    return Response.json({ error: "Non authentifié" }, { status: 401 });
  }

  // Utilisateur déjà connecté → hors de /login
  if (isLoginPage) {
    if (isLoggedIn) return NextResponse.redirect(new URL("/dashboard", nextUrl));
    return NextResponse.next();
  }

  // Route protégée → doit être connecté
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Changement de mot de passe obligatoire avant toute autre action
  if (session.user.mustChangePassword && !isChangePassPage) {
    return NextResponse.redirect(new URL("/changer-mot-de-passe", nextUrl));
  }

  const role = session.user.systemRole;

  // /admin/* → ADMIN seulement
  if (nextUrl.pathname.startsWith("/admin")) {
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /achats/* → ADMIN ou MANAGER
  if (nextUrl.pathname.startsWith("/achats")) {
    if (role !== "ADMIN" && role !== "MANAGER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /inventaire/* → ADMIN, MANAGER, WAREHOUSE seulement
  if (nextUrl.pathname.startsWith("/inventaire")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "WAREHOUSE") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /clients/* → ADMIN, MANAGER, CASHIER
  if (nextUrl.pathname.startsWith("/clients")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "CASHIER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /garanties/* → ADMIN, MANAGER, CASHIER
  if (nextUrl.pathname.startsWith("/garanties")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "CASHIER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /credits/* → ADMIN, MANAGER, CASHIER (CASHIER has credits:view permission)
  if (nextUrl.pathname.startsWith("/credits")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "CASHIER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /pos/* → ADMIN, MANAGER, CASHIER
  if (nextUrl.pathname.startsWith("/pos")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "CASHIER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /caisse/* → ADMIN, MANAGER, CASHIER
  if (nextUrl.pathname.startsWith("/caisse")) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "CASHIER") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  // /transferts/new et /transferts/*/edit → WAREHOUSE, MANAGER, ADMIN seulement
  const isTransferMutation =
    nextUrl.pathname === "/transferts/new" ||
    /^\/transferts\/[^/]+\/edit$/.test(nextUrl.pathname);
  if (isTransferMutation) {
    if (role !== "ADMIN" && role !== "MANAGER" && role !== "WAREHOUSE") {
      return NextResponse.redirect(new URL("/dashboard?error=access", nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public).*)"],
};
