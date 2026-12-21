import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const cache = globalThis as typeof globalThis & {
  burneeysPrisma?: PrismaClient;
};

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing.");

  const adapter = new PrismaPg({
    connectionString,
    max: process.env.NODE_ENV === "development" ? 1 : 5,
    connectionTimeoutMillis: 5000,
  });
  return new PrismaClient({ adapter });
}

// Reuse the client across development reloads. Initialize only on first use.
let client = cache.burneeysPrisma;
export function getPrisma(): PrismaClient {
  if (!client) {
    client = createClient();
    if (process.env.NODE_ENV !== "production") cache.burneeysPrisma = client;
  }
  return client;
}
