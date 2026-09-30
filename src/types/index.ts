export type ApiResponse<T = unknown> = {
  data?: T;
  error?: string;
  message?: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type Permission =
  | "articles:read" | "articles:create" | "articles:update" | "articles:delete" | "articles:import" | "articles:export"
  | "stock:read" | "stock:adjust" | "stock:inventory" | "stock:transfer" | "stock:validate"
  | "pos:sell" | "pos:cancel" | "pos:refund" | "pos:discount"
  | "customers:read" | "customers:create" | "customers:update" | "customers:delete"
  | "promotions:read" | "promotions:create" | "promotions:update" | "promotions:delete"
  | "purchases:read" | "purchases:create" | "purchases:validate" | "purchases:receive"
  | "admin:users" | "admin:roles" | "admin:permissions" | "admin:audit";
