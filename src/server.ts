import { buildApp } from "./app.js";

const PORT = 3001;
const HOST = "0.0.0.0";

async function start(): Promise<void> {
  const app = await buildApp();

  try {
    await app.listen({ port: PORT, host: HOST });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void start();
