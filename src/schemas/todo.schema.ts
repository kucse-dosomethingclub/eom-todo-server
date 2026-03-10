import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value: string): boolean {
  if (!dateRegex.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeOptionalString(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    return String(value);
  }

  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function normalizeBoolean(value: unknown): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  return value as boolean;
}

const dueDateSchema = z
  .union([z.string(), z.null()])
  .refine((value) => value === null || isValidDateString(value), {
    message: "dueDate는 YYYY-MM-DD 형식의 유효한 날짜여야 합니다."
  });

export const todoIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("id는 1 이상의 정수여야 합니다.")
});

export const todoListQuerySchema = z.object({
  isDone: z.preprocess(normalizeBoolean, z.boolean().optional()),
  keyword: z.preprocess(normalizeOptionalString, z.string().max(100).optional()),
  sort: z.enum(["latest", "oldest", "dueDateAsc", "dueDateDesc"]).default("latest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export const createTodoBodySchema = z.object({
  title: z.string().trim().min(1, "제목은 필수입니다.").max(100, "제목은 100자 이하여야 합니다."),
  desc: z.string().default(""),
  isDone: z.boolean().default(false),
  dueDate: dueDateSchema.default(null)
});

export const updateTodoBodySchema = z
  .object({
    title: z.string().trim().min(1, "제목은 비워둘 수 없습니다.").max(100, "제목은 100자 이하여야 합니다.").optional(),
    desc: z.string().optional(),
    isDone: z.boolean().optional(),
    dueDate: dueDateSchema.optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "최소 한 개 이상의 필드를 보내야 합니다."
  });

export const updateTodoDoneBodySchema = z.object({
  isDone: z.boolean()
});

export type TodoIdParams = z.infer<typeof todoIdParamsSchema>;
export type TodoListQuery = z.infer<typeof todoListQuerySchema>;
export type CreateTodoBody = z.infer<typeof createTodoBodySchema>;
export type UpdateTodoBody = z.infer<typeof updateTodoBodySchema>;
export type UpdateTodoDoneBody = z.infer<typeof updateTodoDoneBodySchema>;
