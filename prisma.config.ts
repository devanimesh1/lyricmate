import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

const rawUrl = process.env.DATABASE_URL ?? "file:./dev.db";
// Resolve relative sqlite paths against prisma/ so CLI + runtime agree.
const rawPath = rawUrl.replace(/^file:/, "");
const resolvedUrl = path.isAbsolute(rawPath)
  ? `file:${rawPath}`
  : `file:${path.join(process.cwd(), "prisma", rawPath)}`;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: resolvedUrl,
  },
});
