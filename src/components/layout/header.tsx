"use client";

import { User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./notification-bell";
import Link from "next/link";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
      <div className="flex items-center gap-2">
        <NotificationBell />
        <Link href="/changer-mot-de-passe">
          <Button variant="ghost" size="icon" title="Mon profil">
            <User size={18} className="text-gray-500" />
          </Button>
        </Link>
      </div>
    </header>
  );
}
