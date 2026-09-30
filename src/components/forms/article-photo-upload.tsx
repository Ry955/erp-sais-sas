"use client";

import { useState, useRef, useTransition } from "react";
import Image from "next/image";
import { Camera, Loader2, X } from "lucide-react";
import { updateArticlePhotoAction } from "@/app/(erp)/articles/actions";

interface Props {
  articleId: string;
  currentUrl: string | null;
  canEdit: boolean;
}

export function ArticlePhotoUpload({ articleId, currentUrl, canEdit }: Props) {
  const [preview, setPreview]     = useState<string | null>(currentUrl);
  const [error, setError]         = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef                  = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    const fd = new FormData();
    fd.append("file", file);

    const res  = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json() as { url?: string; error?: string };

    if (json.error) { setError(json.error); return; }
    if (!json.url)  { setError("Erreur upload"); return; }

    setPreview(json.url);

    startTransition(async () => {
      const result = await updateArticlePhotoAction(articleId, json.url!);
      if (result && "error" in result) setError(result.error);
    });
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  async function removePhoto() {
    if (!confirm("Supprimer la photo ?")) return;
    setPreview(null);
    startTransition(async () => {
      await updateArticlePhotoAction(articleId, null);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-gray-700">Photo</p>

      {preview ? (
        <div className="relative w-40 h-40 rounded-xl overflow-hidden border border-gray-200 group">
          <Image src={preview} alt="Photo article" fill className="object-cover" />
          {canEdit && (
            <button
              onClick={removePhoto}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={12} />
            </button>
          )}
        </div>
      ) : (
        canEdit && (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => inputRef.current?.click()}
            className="w-40 h-40 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
          >
            {pending ? (
              <Loader2 size={24} className="text-blue-500 animate-spin" />
            ) : (
              <>
                <Camera size={24} className="text-gray-400" />
                <p className="text-xs text-gray-400 text-center px-2">Cliquer ou glisser une photo</p>
              </>
            )}
          </div>
        )
      )}

      {canEdit && (
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleChange}
        />
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
