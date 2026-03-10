export type Todo = {
  id: number;
  title: string;
  desc: string;
  isDone: boolean;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TodoRow = {
  id: number;
  title: string;
  desc: string;
  is_done: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type TodoSort = "latest" | "oldest" | "dueDateAsc" | "dueDateDesc";

export function mapTodoRow(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    desc: row.desc,
    isDone: Boolean(row.is_done),
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
