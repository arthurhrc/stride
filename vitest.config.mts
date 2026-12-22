import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    // Os testes de integração compartilham o mesmo banco.
    fileParallelism: false,
    // O hash de senha e a primeira conexão são lentos em máquinas ocupadas.
    testTimeout: 20_000,
  },
});
