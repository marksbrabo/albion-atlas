"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult =
  | { ok: true; markerId?: string }
  | { ok: false; error: string };

export async function createMarker(input: {
  cluster_id: string;
  category_slug: string;
  title: string;
  description?: string;
  is_public: boolean;
  rel_x?: number;
  rel_y?: number;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autenticado" };

  if (!input.title.trim() || input.title.length > 80)
    return { ok: false, error: "Título inválido (1-80 caracteres)" };
  if (input.description && input.description.length > 500)
    return { ok: false, error: "Descrição muito longa (máx 500)" };

  const { data, error } = await supabase
    .from("markers")
    .insert({
      user_id: user.id,
      cluster_id: input.cluster_id,
      category_slug: input.category_slug,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      is_public: input.is_public,
      rel_x: input.rel_x ?? 0.5,
      rel_y: input.rel_y ?? 0.5,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/map");
  return { ok: true, markerId: data.id };
}

export async function updateMarker(input: {
  id: string;
  category_slug: string;
  title: string;
  description?: string;
  is_public: boolean;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autenticado" };

  const { error } = await supabase
    .from("markers")
    .update({
      category_slug: input.category_slug,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      is_public: input.is_public,
    })
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/map");
  return { ok: true };
}

export async function deleteMarker(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autenticado" };

  const { error } = await supabase
    .from("markers")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/map");
  return { ok: true };
}
