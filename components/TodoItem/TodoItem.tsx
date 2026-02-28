import React from 'react';
import type { Todo } from '../../types/todo';
import styles from './TodoItem.module.css';

export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  /** 拖拽：把手事件，传入时显示拖拽把手 */
  dragHandleProps?: {
    onDragStart: (e: React.DragEvent) => void;
    onDragEnd: (e: React.DragEvent) => void;
  };
  isDragging?: boolean;
  /** 是否在当前项上方显示“放置”指示线 */
  isDropTargetBefore?: boolean;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}

const priorityClassMap = {
  low: styles.priorityLow,
  medium: styles.priorityMedium,
  high: styles.priorityHigh,
} as const;

function formatDateLabel(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) return '今天';
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }).replace('/', '.');
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TodoItem({
  todo,
  onToggle,
  onDelete,
  dragHandleProps,
  isDragging,
  isDropTargetBefore,
  onDragOver,
  onDrop,
}: TodoItemProps) {
  const priorityClass = priorityClassMap[todo.priority];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    onDragOver?.(e);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onDrop?.(e);
  };

  return (
    <li
      className={`${styles.item} ${isDragging ? styles.itemDragging : ''} ${isDropTargetBefore ? styles.itemDropTargetBefore : ''}`}
      onDragOver={onDragOver != null ? handleDragOver : undefined}
      onDrop={onDrop != null ? handleDrop : undefined}
    >
      {dragHandleProps && (
        <div
          className={styles.dragHandle}
          draggable
          onDragStart={dragHandleProps.onDragStart}
          onDragEnd={dragHandleProps.onDragEnd}
          title="拖拽排序"
          aria-label="拖拽排序"
        >
          <svg className={styles.dragIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <circle cx="9" cy="6" r="1.5" />
            <circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" />
            <circle cx="15" cy="18" r="1.5" />
          </svg>
        </div>
      )}
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
        aria-label={todo.completed ? '标记未完成' : '标记完成'}
      />
      <div className={styles.content}>
        <p
          className={`${styles.title} ${todo.completed ? styles.titleCompleted : ''}`}
        >
          {todo.title}
        </p>
        <div className={styles.meta}>
          <span className={`${styles.priority} ${priorityClass}`}>
            {todo.priority === 'low' ? '低' : todo.priority === 'medium' ? '中' : '高'}
          </span>
          <span className={styles.time}>{formatDateLabel(todo.createdAt)} {formatTime(todo.createdAt)}</span>
        </div>
      </div>
      <button
        type="button"
        className={styles.deleteBtn}
        onClick={() => onDelete(todo.id)}
        aria-label="删除"
      >
        <svg
          className={styles.deleteIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    </li>
  );
}
