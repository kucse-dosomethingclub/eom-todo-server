import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import { ZodError, type ZodType } from "zod";

import {
  createTodo,
  findTodoById,
  listTodos,
  removeTodo,
  updateTodo,
  updateTodoDone
} from "../db.js";
import {
  createTodoBodySchema,
  todoIdParamsSchema,
  todoListQuerySchema,
  updateTodoBodySchema,
  updateTodoDoneBodySchema,
  type CreateTodoBody,
  type TodoIdParams,
  type TodoListQuery,
  type UpdateTodoBody,
  type UpdateTodoDoneBody
} from "../schemas/todo.schema.js";
import { HttpError } from "../utils/httpError.js";

function formatZodError(error: ZodError): Record<string, string[]> {
  const formatted: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "root";
    if (!formatted[key]) {
      formatted[key] = [];
    }

    formatted[key].push(issue.message);
  }

  return formatted;
}

function validateRequest<T>(schema: ZodType<T>, key: "body" | "params" | "query") {
  return async (request: FastifyRequest) => {
    const result = schema.safeParse(request[key]);

    if (!result.success) {
      throw new HttpError(400, "Validation failed", formatZodError(result.error));
    }

    (request as FastifyRequest & Record<typeof key, T>)[key] = result.data;
  };
}

const todoProperties = {
  id: { type: "integer" },
  title: { type: "string" },
  desc: { type: "string" },
  isDone: { type: "boolean" },
  dueDate: {
    anyOf: [
      { type: "string", format: "date" },
      { type: "null" }
    ]
  },
  createdAt: { type: "string", format: "date-time" },
  updatedAt: { type: "string", format: "date-time" }
} as const;

const errorResponseSchema = {
  type: "object",
  properties: {
    message: { type: "string" },
    errors: {
      type: "object",
      additionalProperties: {
        type: "array",
        items: { type: "string" }
      }
    }
  }
} as const;

const todosRoute: FastifyPluginAsync = async (app) => {
  app.get(
    "/todos",
    {
      preValidation: [validateRequest(todoListQuerySchema, "query")],
      schema: {
        tags: ["Todos"],
        summary: "Todo 목록 조회",
        description: "검색, 완료 여부 필터, 정렬, 페이지네이션을 적용해 Todo 목록을 반환합니다.",
        querystring: {
          type: "object",
          properties: {
            isDone: { type: "boolean" },
            keyword: { type: "string" },
            sort: {
              type: "string",
              enum: ["latest", "oldest", "dueDateAsc", "dueDateDesc"],
              default: "latest"
            },
            page: { type: "integer", minimum: 1, default: 1 },
            limit: { type: "integer", minimum: 1, maximum: 100, default: 10 }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: todoProperties
                }
              },
              meta: {
                type: "object",
                properties: {
                  page: { type: "integer" },
                  limit: { type: "integer" },
                  total: { type: "integer" },
                  hasNext: { type: "boolean" }
                }
              }
            }
          },
          400: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request) => {
      const query = request.query as TodoListQuery;
      const result = listTodos(query);

      return {
        data: result.data,
        meta: {
          page: query.page,
          limit: query.limit,
          total: result.total,
          hasNext: query.page * query.limit < result.total
        }
      };
    }
  );

  app.get(
    "/todos/:id",
    {
      preValidation: [validateRequest(todoIdParamsSchema, "params")],
      schema: {
        tags: ["Todos"],
        summary: "Todo 단건 조회",
        description: "id로 Todo 하나를 조회합니다.",
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "integer", minimum: 1 }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: todoProperties
              }
            }
          },
          400: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request) => {
      const params = request.params as TodoIdParams;
      const todo = findTodoById(params.id);

      if (!todo) {
        throw new HttpError(404, "Todo not found");
      }

      return { data: todo };
    }
  );

  app.post(
    "/todos",
    {
      preValidation: [validateRequest(createTodoBodySchema, "body")],
      schema: {
        tags: ["Todos"],
        summary: "Todo 생성",
        description: "새 Todo를 생성합니다.",
        body: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string", maxLength: 100 },
            desc: { type: "string", default: "" },
            isDone: { type: "boolean", default: false },
            dueDate: {
              anyOf: [
                { type: "string", format: "date" },
                { type: "null" }
              ],
              default: null
            }
          }
        },
        response: {
          201: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: todoProperties
              }
            }
          },
          400: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const body = request.body as CreateTodoBody;
      const todo = createTodo(body);
      reply.code(201);
      return { data: todo };
    }
  );

  app.patch(
    "/todos/:id",
    {
      preValidation: [
        validateRequest(todoIdParamsSchema, "params"),
        validateRequest(updateTodoBodySchema, "body")
      ],
      schema: {
        tags: ["Todos"],
        summary: "Todo 부분 수정",
        description: "title, desc, isDone, dueDate 필드를 부분 수정합니다.",
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "integer", minimum: 1 }
          }
        },
        body: {
          type: "object",
          properties: {
            title: { type: "string", maxLength: 100 },
            desc: { type: "string" },
            isDone: { type: "boolean" },
            dueDate: {
              anyOf: [
                { type: "string", format: "date" },
                { type: "null" }
              ]
            }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: todoProperties
              }
            }
          },
          400: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request) => {
      const params = request.params as TodoIdParams;
      const body = request.body as UpdateTodoBody;
      const todo = updateTodo(params.id, body);

      if (!todo) {
        throw new HttpError(404, "Todo not found");
      }

      return { data: todo };
    }
  );

  app.patch(
    "/todos/:id/done",
    {
      preValidation: [
        validateRequest(todoIdParamsSchema, "params"),
        validateRequest(updateTodoDoneBodySchema, "body")
      ],
      schema: {
        tags: ["Todos"],
        summary: "Todo 완료 상태 수정",
        description: "isDone 값만 수정합니다.",
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "integer", minimum: 1 }
          }
        },
        body: {
          type: "object",
          required: ["isDone"],
          properties: {
            isDone: { type: "boolean" }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: todoProperties
              }
            }
          },
          400: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request) => {
      const params = request.params as TodoIdParams;
      const body = request.body as UpdateTodoDoneBody;
      const todo = updateTodoDone(params.id, body.isDone);

      if (!todo) {
        throw new HttpError(404, "Todo not found");
      }

      return { data: todo };
    }
  );

  app.delete(
    "/todos/:id",
    {
      preValidation: [validateRequest(todoIdParamsSchema, "params")],
      schema: {
        tags: ["Todos"],
        summary: "Todo 삭제",
        description: "id로 Todo를 삭제합니다.",
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "integer", minimum: 1 }
          }
        },
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" }
            }
          },
          400: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema
        }
      }
    },
    async (request) => {
      const params = request.params as TodoIdParams;
      const removed = removeTodo(params.id);

      if (!removed) {
        throw new HttpError(404, "Todo not found");
      }

      return { message: "Todo deleted" };
    }
  );
};

export default todosRoute;
