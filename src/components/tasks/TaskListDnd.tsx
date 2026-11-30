"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState, useTransition } from "react";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import type { Tag } from "@/lib/tags";
import type { Task } from "@/lib/tasks";
import { TaskEntry } from "@/components/tasks/TaskEntry";
import { TaskEntryActions } from "@/components/tasks/TaskEntryActions";
import { TaskEditForm } from "@/components/tasks/TaskEditForm";
import { BulkActionBar } from "@/components/tasks/BulkActionBar";
import {
  deleteSelectedTasks,
  deleteTask,
  reorderPendingTasks,
  setSelectedTasksCompleted,
  setTaskCompleted,
} from "@/actions/tasks";

type TaskListDndProps = {
  tasks: Task[];
  allTags: Tag[];
};

export function TaskListDnd({ tasks, allTags }: TaskListDndProps) {
  const [optimisticTasks, setOptimisticTasks] = useState(tasks);
  const [isPending, startTransition] = useTransition();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOptimisticTasks(tasks);

    setExpandedIds((current) => {
      const next = new Set<string>();
      for (const task of tasks) {
        if (current.has(task.id)) next.add(task.id);
      }
      return next;
    });

    setSelectedIds((current) => {
      const next = new Set<string>();
      for (const task of tasks) {
        if (current.has(task.id)) next.add(task.id);
      }
      return next;
    });
  }, [tasks]);

  function toggleExpanded(taskId: string) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }

  function toggleSelected(taskId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }

  function handleSelectAll() {
    if (selectedIds.size === optimisticTasks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(optimisticTasks.map((t) => t.id)));
    }
  }

  function runBulkAction(label: string, action: (ids: string[]) => Promise<void>) {
    const selected = Array.from(selectedIds);
    if (selected.length === 0) return;
    const previous = optimisticTasks;
    setOptimisticTasks((current) => current.filter((t) => !selectedIds.has(t.id)));
    setSelectedIds(new Set());

    startTransition(async () => {
      try {
        await action(selected);
      } catch (error) {
        console.error(`${label} failed`, error);
        setOptimisticTasks(previous);
      }
    });
  }

  const ids = optimisticTasks.map((t) => t.id);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over?.id ? String(event.over.id) : null;
    if (!overId || activeId === overId) return;

    const oldIndex = ids.indexOf(activeId);
    const newIndex = ids.indexOf(overId);
    if (oldIndex === -1 || newIndex === -1) return;

    const previous = optimisticTasks;
    const next = arrayMove(previous, oldIndex, newIndex);

    setOptimisticTasks(next);

    startTransition(async () => {
      try {
        await reorderPendingTasks(next.map((t) => t.id));
      } catch (error) {
        console.error("Reorder failed", error);
        setOptimisticTasks(previous);
      }
    });
  }

  function handleCompletedChange(taskId: string, completed: boolean) {
    const previous = optimisticTasks;
    setOptimisticTasks((current) =>
      current.map((t) => (t.id === taskId ? { ...t, completed } : t))
    );

    startTransition(async () => {
      try {
        await setTaskCompleted(taskId, completed);
      } catch (error) {
        console.error("Set completed failed", error);
        setOptimisticTasks(previous);
      }
    });
  }

  function handleEdit(taskId: string) {
    setEditingTaskId(taskId);
  }

  function handleDelete(taskId: string) {
    const previous = optimisticTasks;
    setOptimisticTasks((current) => current.filter((t) => t.id !== taskId));
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(taskId);
      return next;
    });

    startTransition(async () => {
      try {
        await deleteTask(taskId);
      } catch (error) {
        console.error("Delete failed", error);
        setOptimisticTasks(previous);
      }
    });
  }

  const allSelected = optimisticTasks.length > 0 && selectedIds.size === optimisticTasks.length;
  const selectedAllCompleted =
    selectedIds.size > 0 &&
    optimisticTasks.every((t) => !selectedIds.has(t.id) || t.completed);

  function renderRow(task: Task, index: number) {
    const isEven = index % 2 === 0;
    const bgVariant = isEven ? "zinc-700" : "zinc-800";

    if (editingTaskId === task.id) {
      return (
        <div
          className={`rounded-xl p-4 ${isEven ? "bg-zinc-700" : "bg-zinc-800"}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <TaskEditForm
            taskId={task.id}
            initialTitle={task.title}
            initialMessage={task.message}
            initialDueDate={task.dueDate}
            initialTags={task.tags}
            allTags={allTags}
            bgVariant={bgVariant}
            onCancel={() => setEditingTaskId(null)}
          />
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          aria-label={`Select ${task.title}`}
          checked={selectedIds.has(task.id)}
          onChange={() => toggleSelected(task.id)}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-4 w-4 shrink-0 accent-zinc-200"
        />
        <div className="min-w-0 flex-1">
          <TaskEntry
            index={index}
            title={task.title}
            message={task.message}
            dueDate={task.dueDate}
            tags={task.tags}
            completed={task.completed}
            expanded={expandedIds.has(task.id)}
            onToggleExpanded={() => toggleExpanded(task.id)}
            rightSlot={
              <TaskEntryActions
                completed={task.completed}
                onCompletedChange={(completed) =>
                  handleCompletedChange(task.id, completed)
                }
                onDelete={() => handleDelete(task.id)}
                onEdit={() => handleEdit(task.id)}
              />
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className={isPending ? "opacity-70" : undefined}>
      <BulkActionBar
        allSelected={allSelected}
        selectedCount={selectedIds.size}
        onSelectAll={handleSelectAll}
        completeLabel={selectedAllCompleted ? "Uncomplete" : "Complete"}
        onComplete={() =>
          runBulkAction("Bulk complete", (ids) =>
            setSelectedTasksCompleted(ids, !selectedAllCompleted)
          )
        }
        onDelete={() => runBulkAction("Bulk delete", deleteSelectedTasks)}
        disabled={isPending}
      />

      {mounted ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {optimisticTasks.map((task, index) => (
                <SortableTaskEntry key={task.id} taskId={task.id} isEditing={editingTaskId === task.id}>
                  {renderRow(task, index)}
                </SortableTaskEntry>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="space-y-2">
          {optimisticTasks.map((task, index) => (
            <div key={task.id}>{renderRow(task, index)}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function SortableTaskEntry({
  taskId,
  isEditing,
  children,
}: {
  taskId: string;
  isEditing: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: taskId });

  const style: CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isEditing ? "" : `cursor-default active:cursor-grabbing ${
        isDragging ? "opacity-60" : ""
      }`}
      {...attributes}
      {...(isEditing ? {} : listeners)}
    >
      {children}
    </div>
  );
}
