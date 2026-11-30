type BulkActionBarProps = {
  allSelected: boolean;
  selectedCount: number;
  onSelectAll: () => void;
  completeLabel: "Complete" | "Uncomplete";
  onComplete: () => void;
  onDelete: () => void;
  disabled?: boolean;
};

export function BulkActionBar({
  allSelected,
  selectedCount,
  onSelectAll,
  completeLabel,
  onComplete,
  onDelete,
  disabled,
}: BulkActionBarProps) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onSelectAll}
        className="rounded-md bg-zinc-800 px-1 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700 hover:text-white"
      >
        {allSelected ? "Deselect all" : "Select all"}
      </button>
      {selectedCount > 0 ? (
        <>
          <button
            type="button"
            onClick={onComplete}
            disabled={disabled}
            className="rounded-md bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700 hover:text-white disabled:opacity-60"
          >
            {completeLabel} selected ({selectedCount})
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={disabled}
            className="rounded-md bg-zinc-800 px-3 py-1.5 text-xs text-red-400 hover:bg-zinc-700 hover:text-red-300 disabled:opacity-60"
          >
            Delete selected ({selectedCount})
          </button>
        </>
      ) : null}
    </div>
  );
}
