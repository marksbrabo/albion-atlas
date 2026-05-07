import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { worldMap } from "@/lib/map-data";
import type { Category, Marker } from "@/lib/types";
import MapView from "./MapView";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/map");

  const [categoriesRes, markersRes, profileRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("markers")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("username").eq("id", user.id).single(),
  ]);

  const categories = (categoriesRes.data ?? []) as Category[];
  const markers = (markersRes.data ?? []) as Marker[];
  const username = profileRes.data?.username ?? user.email ?? "user";

  return (
    <MapView
      worldMap={worldMap}
      categories={categories}
      initialMarkers={markers}
      currentUserId={user.id}
      username={username}
    />
  );
}
