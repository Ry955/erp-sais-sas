import { LoginForm } from "./login-form";

interface PageProps {
  searchParams: Promise<{ changed?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { changed } = await searchParams;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">ERP System</h1>
          <p className="mt-2 text-sm text-gray-500">Connectez-vous à votre espace</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-6">Connexion</h2>
          <LoginForm changed={changed === "1"} />
        </div>

        <p className="text-center text-xs text-gray-400">v1.0.0 — Développement</p>
      </div>
    </div>
  );
}
