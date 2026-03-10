import Fastify, { type FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

import healthRoute from "./routes/health.js";
import todosRoute from "./routes/todos.js";
import { delay, randomInt } from "./utils/delay.js";
import { HttpError } from "./utils/httpError.js";
import { shouldSimulateRandomError } from "./utils/randomError.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: true
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Todo API Server",
        version: "1.0.0",
        description: "프론트엔드 연습용 로컬 Todo API 서버"
      },
      tags: [
        { name: "Health", description: "서버 상태 확인" },
        { name: "Todos", description: "Todo CRUD API" }
      ]
    }
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: false
    }
  });

  app.addHook("preHandler", async (request) => {
    if (request.routeOptions.url === "/health") {
      return;
    }

    await delay(randomInt(200, 800));

    if (shouldSimulateRandomError()) {
      throw new HttpError(500, "Random server error (simulated)");
    }
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send({
      message: "Route not found",
      errors: {}
    });
  });

  app.setErrorHandler((error, _request, reply) => {
    const statusCode = typeof (error as { statusCode?: number }).statusCode === "number"
      ? (error as { statusCode: number }).statusCode
      : 500;

    const errors = error instanceof HttpError ? error.errors ?? {} : {};
    const message = error instanceof Error ? error.message : "Internal server error";

    reply.status(statusCode).send({
      message,
      errors
    });
  });

  await app.register(healthRoute);
  await app.register(todosRoute);

  return app;
}
