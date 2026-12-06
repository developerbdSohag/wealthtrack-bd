export type SupportedCurrency = "BDT" | "USD";
export type SupportedLanguage = "en" | "bn";
export type ExchangeCode = "DSE" | "CSE";

export type TransactionType = "income" | "expense" | "transfer";

export type MarketPriceSource =
  | "OFFICIAL_FEED"
  | "EXCHANGE_SNAPSHOT"
  | "MANUAL";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    timestamp: string;
  };
}

export interface HealthCheckPayload {
  app: string;
  phase: string;
  status: "ok" | "degraded";
  timestamp: string;
  runtime: {
    nodeVersion: string;
    environment: string;
  };
  database: {
    configured: boolean;
    state: "connected" | "connecting" | "disconnected" | "not_configured";
    message: string;
  };
  auth?: {
    databaseConfigured: boolean;
    authSecretConfigured: boolean;
    googleOAuthConfigured: boolean;
  };
  marketAdapters: {
    dseMode: string;
    cseMode: string;
  };
}
