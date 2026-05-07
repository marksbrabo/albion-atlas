import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/map");

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="max-w-xl space-y-6">
        <h1 className="text-5xl font-bold tracking-tight">
          Albion<span className="text-amber-400">Atlas</span>
        </h1>
        <p className="text-lg text-zinc-400">
          Marque locais de farm, dungeons, mobs de fama e qualquer ponto
          interessante no mapa do Royal Continent. Privado para você ou
          compartilhado com a comunidade.
        </p>
        <div className="flex justify-center gap-3 pt-4">
          <Link
            href="/signup"
            className="rounded-md bg-amber-500 px-6 py-3 font-medium text-zinc-950 hover:bg-amber-400 transition"
          >
            Criar conta
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-zinc-700 px-6 py-3 font-medium hover:bg-zinc-900 transition"
          >
            Entrar
          </Link>
        </div>
        <p className="pt-8 text-xs text-zinc-600">
          Dados do mapa: ao-data/ao-bin-dumps · Não afiliado à Sandbox
          Interactive
        </p>
      </div>
    </main>
  );
}
