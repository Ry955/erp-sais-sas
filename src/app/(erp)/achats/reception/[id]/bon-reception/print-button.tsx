"use client";

import { buttonVariants } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className={cn(buttonVariants({ size: "sm" }), "gap-2")}
    >
      <Printer size={16} />
      Imprimer
    </button>
  );
}
