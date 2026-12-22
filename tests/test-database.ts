import "dotenv/config";

export function getTestDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Defina TEST_DATABASE_URL para rodar os testes (veja .env.example).");

  // Os testes apagam dados, então nunca devem tocar em um banco remoto.
  const { hostname } = new URL(url);
  if (!["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error(`TEST_DATABASE_URL precisa ser local, mas aponta para ${hostname}.`);
  }
  return url;
}
