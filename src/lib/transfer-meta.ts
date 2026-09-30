export const STATUS_META: Record<string, { label: string; badge: string }> = {
  DRAFT:     { label: "Brouillon",  badge: "bg-gray-100 text-gray-600"     },
  VALIDATED: { label: "Validé",     badge: "bg-blue-100 text-blue-700"     },
  SHIPPED:   { label: "Expédié",    badge: "bg-yellow-100 text-yellow-700" },
  RECEIVED:  { label: "Reçu",       badge: "bg-green-100 text-green-700"   },
  CANCELLED: { label: "Annulé",     badge: "bg-red-100 text-red-700"       },
};
