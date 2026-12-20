import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Only for the local "prisma dev" server. Keep app and migration URLs intact.
const url = new URL(env("DATABASE_URL"));
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
  throw new Error("db:studio requires a local DATABASE_URL.");
}
url.search = "?max=1&prepare=false";

export default defineConfig({
  datasource: { url: url.href },
});
