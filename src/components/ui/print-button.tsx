"use client";

interface PrintButtonProps {
  label?: string;
  className?: string;
}

export function PrintButton({ label = "Imprimer / PDF", className = "bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium" }: PrintButtonProps) {
  return (
    <button onClick={() => window.print()} className={className}>
      {label}
    </button>
  );
}
