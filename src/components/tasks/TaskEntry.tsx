import type { ReactNode } from "react";

type TaskEntryProps = {
  index: number;
  title: string;
  message?: string;
  dueDate?: Date;
  tags?: string[];
  completed?: boolean;
  expanded?: boolean;
  onToggleExpanded?: () => void;
  rightSlot?: ReactNode;
};

function formatDueDate(date: Date): string {
  return date.toLocaleDateString("fi-FI");
}

function isDueToday(date: Date): boolean {
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function isOverdue(date: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

export function TaskEntry({
  index,
  title,
  message,
  dueDate,
  tags,
  completed = false,
  expanded = false,
  onToggleExpanded,
  rightSlot,
}: TaskEntryProps) {
  const backgroundClass = index % 2 === 0 ? "bg-zinc-700" : "bg-zinc-800";

  const dueDateLabel = dueDate ? formatDueDate(dueDate) : null;
  const overdue = dueDate && !completed && isOverdue(dueDate);
  const dueToday = dueDate && !completed && isDueToday(dueDate);
  const hasMessage = !!message?.trim();
  const isOpen = expanded && hasMessage;

  return (
    <div
      className={`flex flex-col gap-1 rounded-md px-3 py-2 transition-shadow ${backgroundClass} ${
        isOpen ? "ring-1 ring-inset ring-zinc-500/50" : ""
      }`}
    >
      {/* Title row: title + actions on same line */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleExpanded}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-2">
            <span className="text-md text-gray-100">{title}</span>
            {hasMessage ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-4 w-4 shrink-0 transition-transform ${
                  expanded ? "rotate-180 text-zinc-200" : "text-zinc-400"
                }`}
                aria-hidden="true"
                data-testid="message-indicator"
              >
                <path d="M5 8l5 5 5-5" />
              </svg>
            ) : null}
            {dueDateLabel ? (
              <span
                className={`shrink-0 text-xs ${
                  overdue
                    ? "text-red-400"
                    : dueToday
                    ? "text-amber-400"
                    : "text-zinc-400"
                }`}
              >
                {overdue ? "⚠ " : ""}{dueDateLabel}
              </span>
            ) : null}
          </div>
        </button>
        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>
      {/* Tags and message: full width below */}
      {tags && tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-zinc-600 px-2 py-0.5 text-[10px] text-zinc-300"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {isOpen ? (
        <div className="mt-2 whitespace-pre-wrap rounded-r border-l-2 border-zinc-400 bg-black/20 px-3 py-2 text-xs text-zinc-100">
          {message}
        </div>
      ) : null}
    </div>
  );
}
