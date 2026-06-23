import { useEffect, useCallback } from "react";

interface UseQueueKeyboardOptions<T> {
  items: T[] | undefined;
  selected: T | null;
  onSelect: (item: T) => void;
  getId: (item: T) => string;
  onApprove?: () => void;
  onReject?: () => void;
}

export function useQueueKeyboard<T>({
  items,
  selected,
  onSelect,
  getId,
  onApprove,
  onReject,
}: UseQueueKeyboardOptions<T>) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!items || items.length === 0) return;

      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        if (!selected) {
          onSelect(items[0]);
          return;
        }
        const idx = items.findIndex((i) => getId(i) === getId(selected));
        if (idx < items.length - 1) onSelect(items[idx + 1]);
      }

      if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        if (!selected) {
          onSelect(items[items.length - 1]);
          return;
        }
        const idx = items.findIndex((i) => getId(i) === getId(selected));
        if (idx > 0) onSelect(items[idx - 1]);
      }

      if (e.key === "a" && selected && onApprove) {
        e.preventDefault();
        onApprove();
      }

      if (e.key === "r" && selected && onReject) {
        e.preventDefault();
        onReject();
      }
    },
    [items, selected, onSelect, getId, onApprove, onReject]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
