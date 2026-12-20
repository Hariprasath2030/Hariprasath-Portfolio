import "server-only";

import { neon } from "@neondatabase/serverless";

export function isContentStoreConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("Neon database connection is not configured.");
  }

  return neon(connectionString);
}
