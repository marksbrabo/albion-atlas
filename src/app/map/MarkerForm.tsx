"use client";

import { useEffect, useState } from "react";
import type { Category, Marker } from "@/lib/types";
import { createMarker, updateMarker } from "./actions";
import { getCluster } from "@/lib/map-data";

type CommonProps = {
  clusterId: string;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
};

type CreateProps = CommonProps & { mode: "create" };
type EditProps = CommonProps & { mode: "edit"; marker: Marker };
type Props = CreateProps | EditProps;

const GROUP_LABEL: Record<string, string> = {
  wood: "Madeira",
  ore: "Minério",
  fiber: "Fibra",
  stone: "Pedra",
  hide: "Couro",
  other: "Outros",
};

export default function MarkerForm(props: Props) {
  const isEdit = props.mode === "edit";
  const cluster = getCluster(props.clusterId);

  const initial: Marker | null = isEdit ? props.marker : null;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categorySlug, setCategorySlug] = useState(
    initial?.category_slug ?? props.categories[0]?.slug ?? ""
  );
  const [isPublic, setIsPublic] = useState(initial?.is_public ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") props.onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props]);

  const grouped = props.categories.reduce<Record<string, Category[]>>(
    (acc, c) => {
      (acc[c.group_name] ||= []).push(c);
      return acc;
    },
    {}
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Título obrigatório");
      return;
    }
    setSaving(true);
    setError(null);
    const res =
      props.mode === "create"
        ? await createMarker({
            cluster_id: props.clusterId,
            category_slug: categorySlug,
            title,
            description,
            is_public: isPublic,
          })
        : await updateMarker({
            id: props.marker.id,
            category_slug: categorySlug,
            title,
            description,
            is_public: isPublic,
          });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    props.onSaved();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-lg border border-zinc-800 bg-zinc-950 p-5"
      >
        <div>
          <h2 className="text-lg font-semibold">
            {isEdit ? "Editar marcador" : "Novo marcador"}
          </h2>
          <p className="text-xs text-zinc-500">em {cluster?.name ?? "?"}</p>
        </div>

        <div>
          <label
            htmlFor="title"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Título
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            required
            className="block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
            placeholder="Ex: Bom local pra farmar Cobre T3"
          />
        </div>

        <div>
          <label
            htmlFor="category"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Categoria
          </label>
          <select
            id="category"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
          >
            {Object.entries(grouped).map(([group, cats]) => (
              <optgroup key={group} label={GROUP_LABEL[group] ?? group}>
                {cats.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label_pt}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Descrição (opcional)
          </label>
          <textarea
            id="description"
            value={description ?? ""}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={500}
            className="block w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
            placeholder="Ex: muitas árvores T3 perto do canto NE, evitar à noite"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 text-amber-500 focus:ring-amber-500"
          />
          <span className="text-zinc-300">
            Compartilhar com a comunidade
            <span className="ml-1 text-xs text-zinc-500">
              (outros usuários poderão ver)
            </span>
          </span>
        </label>

        {error && (
          <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={props.onClose}
            className="rounded-md border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-900"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
          >
            {saving ? "Salvando..." : isEdit ? "Salvar" : "Criar"}
          </button>
        </div>
      </form>
    </div>
  );
}
