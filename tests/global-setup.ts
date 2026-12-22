import { execFileSync } from "node:child_process";
import { getTestDatabaseUrl } from "./test-database";

export default function setup() {
  const url = getTestDatabaseUrl();
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
