import type Database from "better-sqlite3";

function createIsoDateOffset(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function createDueDateOffset(days: number): string {
  return createIsoDateOffset(days).slice(0, 10);
}

export function seedTodos(db: Database.Database): void {
  const count = db.prepare("SELECT COUNT(*) as count FROM todos").get() as { count: number };

  if (count.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const todos = [
    {
      title: "React 공부",
      desc: "컴포넌트 구조와 상태 관리 정리",
      isDone: 0,
      dueDate: createDueDateOffset(3),
      createdAt: now,
      updatedAt: now
    },
    {
      title: "API 연결 연습",
      desc: "fetch와 에러 처리 흐름 연결",
      isDone: 1,
      dueDate: createDueDateOffset(-1),
      createdAt: now,
      updatedAt: now
    },
    {
      title: "TanStack Query 적용",
      desc: "캐시와 mutation 처리 연습",
      isDone: 0,
      dueDate: createDueDateOffset(7),
      createdAt: now,
      updatedAt: now
    },
    {
      title: "로딩 상태 처리 구현",
      desc: "skeleton과 empty state 정리",
      isDone: 1,
      dueDate: null,
      createdAt: now,
      updatedAt: now
    }
  ];

  const insert = db.prepare(`
    INSERT INTO todos (title, desc, is_done, due_date, created_at, updated_at)
    VALUES (@title, @desc, @isDone, @dueDate, @createdAt, @updatedAt)
  `);

  const transaction = db.transaction(() => {
    for (const todo of todos) {
      insert.run(todo);
    }
  });

  transaction();
}
