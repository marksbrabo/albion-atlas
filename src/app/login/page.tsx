import Link from "next/link";
import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <Link href="/" className="text-2xl font-bold">
            Albion<span className="text-amber-400">Atlas</span>
          </Link>
          <h2 className="mt-4 text-xl font-semibold">Entrar</h2>
        </div>
        <LoginForm next={sp.next} error={sp.error} />
        <p className="text-center text-sm text-zinc-400">
          Ainda não tem conta?{" "}
          <Link href="/signup" className="text-amber-400 hover:underline">
            Cadastre-se
          </Link>
        </p>
      </div>
    </main>
  );
}
