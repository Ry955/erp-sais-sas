import { ChangePasswordForm } from "./change-password-form";
import { ShieldAlert, Lock } from "lucide-react";
import { auth } from "@/auth";

export default async function ChangerMotDePassePage() {
  const session = await auth();
  const mustChange = session?.user?.mustChangePassword ?? true;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className={`${mustChange ? "bg-orange-100" : "bg-blue-100"} p-4 rounded-full`}>
              {mustChange
                ? <ShieldAlert size={32} className="text-orange-600" />
                : <Lock       size={32} className="text-blue-600" />}
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {mustChange ? "Changement de mot de passe requis" : "Changer mon mot de passe"}
          </h1>
          <p className="text-sm text-gray-500">
            {mustChange
              ? "Votre compte utilise un mot de passe temporaire. Choisissez un nouveau mot de passe pour continuer."
              : "Renseignez votre mot de passe actuel pour en définir un nouveau."}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
          <ChangePasswordForm requireCurrentPassword={!mustChange} />
        </div>
      </div>
    </div>
  );
}
