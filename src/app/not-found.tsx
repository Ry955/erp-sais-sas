import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center p-8">
      <h1 className="text-4xl font-bold text-gray-800">404</h1>
      <p className="text-gray-500">Cette page n&apos;existe pas.</p>
      <Link href="/dashboard" className="text-blue-600 hover:underline text-sm">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
