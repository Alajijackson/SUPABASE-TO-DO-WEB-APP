export interface TodoList {
  id: string;
  name: string;
  created_at: string;
}

export interface TodoItem {
  id: string;
  list_id: string;
  title: string;
  is_done: boolean;
  created_at: string;
}

export interface ListItemRow extends TodoList {
  items: { is_done: boolean }[] | null;
}
