import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

import { seedTodos } from "./seed.js";
import type { CreateTodoBody, TodoListQuery, UpdateTodoBody } from "./schemas/todo.schema.js";
import { mapTodoRow, type Todo, type TodoRow, type TodoSort } from "./types/todo.js";

const dataDir = path.resolve(process.cwd(), "data");
const dbPath = path.join(dataDir, "todo.db");

fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    desc TEXT NOT NULL DEFAULT '',
    is_done INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

seedTodos(db);

const getTodoByIdStatement = db.prepare(`
  SELECT id, title, desc, is_done, due_date, created_at, updated_at
  FROM todos
  WHERE id = ?
`);

const insertTodoStatement = db.prepare(`
  INSERT INTO todos (title, desc, is_done, due_date, created_at, updated_at)
  VALUES (@title, @desc, @isDone, @dueDate, @createdAt, @updatedAt)
`);

const deleteTodoStatement = db.prepare("DELETE FROM todos WHERE id = ?");

const sortMap: Record<TodoSort, string> = {
  latest: "created_at DESC",
  oldest: "created_at ASC",
  dueDateAsc: "due_date ASC",
  dueDateDesc: "due_date DESC"
};

type ListTodosResult = {
  data: Todo[];
  total: number;
};

type ListParams = {
  keyword?: string;
  isDone?: boolean;
};

function getTodoRowById(id: number): TodoRow | undefined {
  return getTodoByIdStatement.get(id) as TodoRow | undefined;
}

function buildWhereClause(params: ListParams): { where: string; bindings: Record<string, unknown> } {
  const conditions: string[] = [];
  const bindings: Record<string, unknown> = {};

  if (params.keyword) {
    conditions.push("(title LIKE @keyword OR desc LIKE @keyword)");
    bindings.keyword = `%${params.keyword}%`;
  }

  if (typeof params.isDone === "boolean") {
    conditions.push("is_done = @isDone");
    bindings.isDone = params.isDone ? 1 : 0;
  }

  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    bindings
  };
}

export function listTodos(query: TodoListQuery): ListTodosResult {
  const { where, bindings } = buildWhereClause({
    keyword: query.keyword,
    isDone: query.isDone
  });

  const countStatement = db.prepare(`SELECT COUNT(*) as total FROM todos ${where}`);
  const total = (countStatement.get(bindings) as { total: number }).total;
  const offset = (query.page - 1) * query.limit;
  const orderBy = sortMap[query.sort];

  const listStatement = db.prepare(`
    SELECT id, title, desc, is_done, due_date, created_at, updated_at
    FROM todos
    ${where}
    ORDER BY ${orderBy}
    LIMIT @limit OFFSET @offset
  `);

  const rows = listStatement.all({
    ...bindings,
    limit: query.limit,
    offset
  }) as TodoRow[];

  return {
    data: rows.map(mapTodoRow),
    total
  };
}

export function findTodoById(id: number): Todo | undefined {
  const row = getTodoRowById(id);
  return row ? mapTodoRow(row) : undefined;
}

export function createTodo(input: CreateTodoBody): Todo {
  const now = new Date().toISOString();
  const result = insertTodoStatement.run({
    title: input.title,
    desc: input.desc,
    isDone: input.isDone ? 1 : 0,
    dueDate: input.dueDate,
    createdAt: now,
    updatedAt: now
  });

  return findTodoById(Number(result.lastInsertRowid)) as Todo;
}

export function updateTodo(id: number, input: UpdateTodoBody): Todo | undefined {
  const existing = getTodoRowById(id);

  if (!existing) {
    return undefined;
  }

  const fields: string[] = [];
  const bindings: Record<string, unknown> = { id };

  if (input.title !== undefined) {
    fields.push("title = @title");
    bindings.title = input.title;
  }

  if (input.desc !== undefined) {
    fields.push("desc = @desc");
    bindings.desc = input.desc;
  }

  if (input.isDone !== undefined) {
    fields.push("is_done = @isDone");
    bindings.isDone = input.isDone ? 1 : 0;
  }

  if (input.dueDate !== undefined) {
    fields.push("due_date = @dueDate");
    bindings.dueDate = input.dueDate;
  }

  fields.push("updated_at = @updatedAt");
  bindings.updatedAt = new Date().toISOString();

  const statement = db.prepare(`
    UPDATE todos
    SET ${fields.join(", ")}
    WHERE id = @id
  `);

  statement.run(bindings);
  return findTodoById(id);
}

export function updateTodoDone(id: number, isDone: boolean): Todo | undefined {
  const statement = db.prepare(`
    UPDATE todos
    SET is_done = @isDone, updated_at = @updatedAt
    WHERE id = @id
  `);

  const result = statement.run({
    id,
    isDone: isDone ? 1 : 0,
    updatedAt: new Date().toISOString()
  });

  if (result.changes === 0) {
    return undefined;
  }

  return findTodoById(id);
}

export function removeTodo(id: number): boolean {
  const result = deleteTodoStatement.run(id);
  return result.changes > 0;
}
