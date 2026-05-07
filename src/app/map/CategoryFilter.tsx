"use client";

import type { Category } from "@/lib/types";

export type ViewMode = "all" | "mine" | "community";

const GROUP_LABEL: Record<string, string> = {
  wood: "Madeira",
  ore: "Minério",
  fiber: "Fibra",
  stone: "Pedra",
  hide: "Couro",
  other: "Outros",
};

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "mine", label: "Meus" },
  { value: "community", label: "Comunidade" },
];

type Props = {
  categories: Category[];
  active: Set<string>;
  onToggle: (slug: string) => void;
  onSetAll: (all: boolean) => void;
  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;
  totalShown: number;
  totalAll: number;
};

export default function CategoryFilter({
  categories,
  active,
  onToggle,
  onSetAll,
  viewMode,
  onViewModeChange,
  totalShown,
  totalAll,
}: Props) {
  const grouped = categories.reduce<Record<string, Category[]>>((acc, c) => {
    (acc[c.group_name] ||= []).push(c);
    return acc;
  }, {});

  const groupOrder = ["wood", "ore", "fiber", "stone", "hide", "other"];

  return (
    <aside className="w-64 shrink-0 overflow-y-auto border-r border-zinc-800 bg-zinc-950 p-3">
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Visualização
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-md border border-zinc-800 p-1">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onViewModeChange(opt.value)}
              className={
                "rounded-sm px-2 py-1 text-xs transition " +
                (viewMode === opt.value
                  ? "bg-amber-500 text-zinc-950 font-medium"
                  : "text-zinc-300 hover:bg-zinc-900")
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          {totalShown} de {totalAll} marcadores
        </p>
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
          Categorias
        </h2>
        <div className="flex gap-1 text-xs">
          <button
            onClick={() => onSetAll(true)}
            className="text-zinc-400 hover:text-amber-400"
          >
            todas
          </button>
          <span className="text-zinc-700">/</span>
          <button
            onClick={() => onSetAll(false)}
            className="text-zinc-400 hover:text-amber-400"
          >
            nenhuma
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {groupOrder.map((g) =>
          grouped[g] ? (
            <div key={g}>
              <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {GROUP_LABEL[g] ?? g}
              </h3>
              <ul className="space-y-1">
                {grouped[g].map((cat) => {
                  const on = active.has(cat.slug);
                  return (
                    <li key={cat.slug}>
                      <button
                        onClick={() => onToggle(cat.slug)}
                        className={
                          "flex w-full items-center gap-2 rounded-sm px-2 py-1 text-xs transition " +
                          (on
                            ? "bg-zinc-900 text-zinc-100"
                            : "text-zinc-500 hover:bg-zinc-900")
                        }
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm border border-black/40"
                          style={{
                            backgroundColor: on ? cat.color : "transparent",
                            outline: on ? "none" : `1px solid ${cat.color}`,
                          }}
                        />
                        <span className="truncate text-left">
                          {cat.label_pt}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null
        )}
      </div>
    </aside>
  );
}
