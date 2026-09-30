"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Upload, FileSpreadsheet, CheckCircle2, XCircle,
  AlertTriangle, Loader2, Download, ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type ImportResult = {
  total:   number;
  created: number;
  updated: number;
  errors:  { row: number; code: string; message: string }[];
};

function downloadTemplate() {
  // Génère un CSV exemple à télécharger
  const rows = [
    ["code", "designation", "shortDesignation", "category", "brand", "family", "unit", "taxRate", "purchasePrice", "salePrice", "minStock", "maxStock"],
    ["ART-001", "Exemple de produit", "Ex. produit", "Électronique", "Samsung", "Smartphones", "pce", "20", "100", "149.99", "5", "50"],
    ["ART-002", "Deuxième exemple", "", "Vêtements", "Nike", "Sport", "pce", "20", "40", "79.99", "2", "30"],
  ];
  const csv  = rows.map((r) => r.join(";")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "modele_import_articles.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function ImportForm() {
  const [file,      setFile]      = useState<File | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [result,    setResult]    = useState<ImportResult | null>(null);
  const [error,     setError]     = useState<string | null>(null);
  const [dragging,  setDragging]  = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    setFile(f);
    setResult(null);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/articles/import", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erreur serveur");
      } else {
        setResult(data);
      }
    } catch {
      setError("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-3">
        <h3 className="font-semibold text-blue-800 flex items-center gap-2">
          <FileSpreadsheet size={18} /> Format du fichier
        </h3>
        <p className="text-sm text-blue-700">
          Fichiers acceptés : <strong>.xlsx</strong>, <strong>.xls</strong>, <strong>.csv</strong> (max 20 Mo).
          La première ligne doit contenir les en-têtes de colonnes.
        </p>
        <div className="text-sm text-blue-700 space-y-1">
          <p className="font-medium">Colonnes reconnues :</p>
          <div className="flex flex-wrap gap-1.5">
            {["code *", "designation *", "shortDesignation", "category", "brand", "family", "unit", "taxRate", "purchasePrice", "salePrice", "minStock", "maxStock"].map((c) => (
              <Badge key={c} className={`text-xs ${c.endsWith("*") ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-700"}`}>
                {c}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-blue-600">* obligatoires — Les colonnes category, brand, family, unit doivent correspondre à des noms existants.</p>
        </div>
        <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-2 text-blue-700 border-blue-300">
          <Download size={14} /> Télécharger le modèle CSV
        </Button>
      </div>

      {/* Zone de dépôt */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Fichier à importer</h3>
        <Separator />

        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onClick={() => inputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
            ${dragging ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"}
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
          <Upload size={36} className="mx-auto mb-3 text-gray-400" />
          {file ? (
            <div>
              <p className="font-semibold text-gray-700">{file.name}</p>
              <p className="text-sm text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} Ko</p>
            </div>
          ) : (
            <div>
              <p className="font-medium text-gray-600">Glissez votre fichier ici</p>
              <p className="text-sm text-gray-400 mt-1">ou cliquez pour sélectionner</p>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
            <XCircle size={16} /> {error}
          </div>
        )}

        <div className="flex justify-end">
          <Button onClick={handleSubmit} disabled={!file || loading} className="gap-2">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {loading ? "Import en cours..." : "Lancer l'import"}
          </Button>
        </div>
      </div>

      {/* Résultats */}
      {result && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h3 className="font-semibold text-gray-800">Résultats de l&apos;import</h3>
          <Separator />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-800">{result.total}</p>
              <p className="text-sm text-gray-500">Lignes lues</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-700">{result.created}</p>
              <p className="text-sm text-green-600">Créés</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-700">{result.updated}</p>
              <p className="text-sm text-blue-600">Mis à jour</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-700">{result.errors.length}</p>
              <p className="text-sm text-red-600">Erreurs</p>
            </div>
          </div>

          {result.errors.length === 0 && (
            <div className="flex items-center gap-2 text-green-700 bg-green-50 px-4 py-3 rounded-lg">
              <CheckCircle2 size={18} /> Import terminé sans erreur.
            </div>
          )}

          <div className="flex justify-end">
            <Link href="/articles" className={buttonVariants({ variant: "outline" }) + " gap-2"}>
              Voir les articles <ArrowRight size={16} />
            </Link>
          </div>

          {result.errors.length > 0 && (
            <div className="space-y-2">
              <p className="font-medium text-red-700 flex items-center gap-2">
                <AlertTriangle size={16} /> Lignes en erreur
              </p>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {result.errors.map((e, i) => (
                  <div key={i} className="bg-red-50 border border-red-100 px-3 py-2 rounded text-sm flex gap-3">
                    <span className="text-red-400 font-mono whitespace-nowrap">Ligne {e.row}</span>
                    <span className="font-mono text-red-600">{e.code}</span>
                    <span className="text-red-700">{e.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
