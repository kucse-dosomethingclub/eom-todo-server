import type { FastifyPluginAsync } from "fastify";

const healthRoute: FastifyPluginAsync = async (app) => {
  app.get(
    "/health",
    {
      schema: {
        tags: ["Health"],
        summary: "헬스 체크",
        description: "서버 상태와 현재 타임스탬프를 반환합니다.",
        response: {
          200: {
            type: "object",
            properties: {
              ok: { type: "boolean" },
              timestamp: { type: "string", format: "date-time" }
            }
          }
        }
      }
    },
    async () => ({
      ok: true,
      timestamp: new Date().toISOString()
    })
  );
};

export default healthRoute;
