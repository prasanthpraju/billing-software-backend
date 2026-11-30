import "dotenv/config";
import path from "node:path";

import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";

const contractPath = path
  .resolve(process.cwd(), "src/prisma")
  .replace(/\\/g, "/");

export default definePrismaConfig({
  orm: ormConfig({
    contract: `${contractPath}/**/*.prisma`,
    db: {
      connection: process.env["DATABASE_URL"]!,
    },
  }),
});