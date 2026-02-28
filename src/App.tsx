import { useState, useCallback, useEffect } from 'react';
import { TodoItem } from '../components/TodoItem';
import type { Todo, TodoPriority } from '../types/todo';

const STORAGE_KEY = 'vibe-todo';

const initialTodos: Todo[] = [
  {
    id: '1',
    title: '完成项目配置',
    completed: true,
    priority: 'high',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: '2',
    title: '写 TodoItem 组件',
    completed: true,
    priority: 'medium',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: '3',
    title: '添加暗色主题样式',
    completed: false,
    priority: 'low',
    createdAt: new Date().toISOString(),
  },
];

const PRIORITY_ORDER: Record<TodoPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getDateKey(isoString: string): string {
  return isoString.slice(0, 10);
}

function formatSectionDate(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) return '今天';
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }).replace('/', '.');
}

/** 按日期分组，组内按优先级 高→中→低 排序后的扁平列表 */
function getDisplayedTodos(todos: Todo[]): Todo[] {
  const byDate = new Map<string, Todo[]>();
  for (const t of todos) {
    const key = getDateKey(t.createdAt);
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key)!.push(t);
  }
  const sortedKeys = [...byDate.keys()].sort();
  const result: Todo[] = [];
  for (const key of sortedKeys) {
    const group = byDate.get(key)!;
    group.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
    result.push(...group);
  }
  return result;
}

/** 按日期分组，用于渲染日期标题 */
function getGroupsByDate(todos: Todo[]): { dateKey: string; label: string; items: Todo[] }[] {
  const displayed = getDisplayedTodos(todos);
  const groups: { dateKey: string; label: string; items: Todo[] }[] = [];
  let currentKey: string | null = null;
  let currentItems: Todo[] = [];
  for (const t of displayed) {
    const key = getDateKey(t.createdAt);
    if (key !== currentKey) {
      if (currentKey != null) groups.push({ dateKey: currentKey, label: formatSectionDate(currentKey + 'T12:00:00'), items: currentItems });
      currentKey = key;
      currentItems = [t];
    } else {
      currentItems.push(t);
    }
  }
  if (currentKey != null) groups.push({ dateKey: currentKey, label: formatSectionDate(currentKey + 'T12:00:00'), items: currentItems });
  return groups;
}

function moveTodo(todos: Todo[], fromIndex: number, toIndex: number): Todo[] {
  if (fromIndex === toIndex) return todos;
  const item = todos[fromIndex];
  if (item == null) return todos;
  const copy = todos.filter((_, i) => i !== fromIndex);
  const insertAt = fromIndex < toIndex ? toIndex - 1 : toIndex;
  copy.splice(insertAt, 0, item);
  return copy;
}

function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialTodos;
    const parsed = JSON.parse(raw) as Todo[];
    if (!Array.isArray(parsed) || parsed.length === 0) return initialTodos;
    return parsed;
  } catch {
    return initialTodos;
  }
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }, [todos]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  const handleToggle = useCallback((id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAdd = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = title.trim();
      if (!trimmed) return;
      setTodos((prev) => [
        ...prev,
        {
          id: generateId(),
          title: trimmed,
          completed: false,
          priority,
          createdAt: new Date().toISOString(),
        },
      ]);
      setTitle('');
    },
    [title, priority]
  );

  const handleDragStart = useCallback((e: React.DragEvent, id: string) => {
    setDraggingId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggingId(null);
    setDropTargetIndex(null);
  }, []);

  const handleDragOver = useCallback((_e: React.DragEvent, index: number) => {
    setDropTargetIndex(index);
  }, []);

  const displayedTodos = getDisplayedTodos(todos);
  const groups = getGroupsByDate(todos);

  const handleDrop = useCallback(
    (e: React.DragEvent, toIndex: number) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      if (!id) return;
      const fromIndex = displayedTodos.findIndex((t) => t.id === id);
      if (fromIndex === -1) return;
      setTodos(moveTodo(displayedTodos, fromIndex, toIndex));
      setDraggingId(null);
      setDropTargetIndex(null);
    },
    [todos]
  );

  return (
    <div className="app">
      <header className="appHeader">
        <h1>Vibe Todo</h1>
      </header>

      <form className="addForm" onSubmit={handleAdd}>
        <input
          type="text"
          className="addInput"
          placeholder="添加新任务…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="新任务标题"
        />
        <select
          className="addPriority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as TodoPriority)}
          aria-label="优先级"
        >
          <option value="low">低</option>
          <option value="medium">中</option>
          <option value="high">高</option>
        </select>
        <button type="submit" className="addBtn" disabled={!title.trim()}>
          添加
        </button>
      </form>

      <div className="todoSections">
        {groups.map(({ dateKey, label, items }) => (
          <section key={dateKey} className="todoSection">
            <h2 className="todoSectionDate">{label}</h2>
            <ul className="todoList">
              {items.map((todo) => {
                const flatIndex = displayedTodos.findIndex((t) => t.id === todo.id);
                return (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    dragHandleProps={{
                      onDragStart: (e) => handleDragStart(e, todo.id),
                      onDragEnd: handleDragEnd,
                    }}
                    isDragging={draggingId === todo.id}
                    isDropTargetBefore={dropTargetIndex === flatIndex}
                    onDragOver={(e) => handleDragOver(e, flatIndex)}
                    onDrop={(e) => handleDrop(e, flatIndex)}
                  />
                );
              })}
            </ul>
          </section>
        ))}
        {todos.length > 0 && (
          <ul className="todoList">
            <li
              className={`todoListDropAfter ${dropTargetIndex === displayedTodos.length ? 'todoListDropAfterActive' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setDropTargetIndex(displayedTodos.length);
              }}
              onDrop={(e) => handleDrop(e, displayedTodos.length)}
            />
          </ul>
        )}
      </div>
    </div>
  );
}
