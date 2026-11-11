import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, LockKeyhole } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso de gestores | Marmoraria Forte" },
      { name: "description", content: "Acesso reservado aos gestores da agenda de produção da Marmoraria Forte." },
      { property: "og:title", content: "Acesso de gestores | Marmoraria Forte" },
      { property: "og:description", content: "Área reservada da agenda de produção." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/gestao" });
  },
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (result.error) {
      setError("E-mail ou senha incorretos.");
      return;
    }
    await navigate({ to: "/gestao" });
  }

  async function signInWithGoogle() {
    setLoading(true);
    setError("");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) {
      setError("Não foi possível entrar com o Google.");
      setLoading(false);
      return;
    }
    if (!result.redirected) await navigate({ to: "/gestao" });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Voltar para a agenda
          </Link>
          <ThemeToggle />
        </div>
        <BrandMark />
        <div className="mt-10 border-t border-border pt-8">
          <div className="mb-7 flex items-start gap-3">
            <LockKeyhole className="mt-1 size-5 text-primary" />
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Acesso de gestores</h1>
              <p className="mt-1 text-sm text-muted-foreground">Entre para cadastrar e atualizar as produções.</p>
            </div>
          </div>
          <form className="space-y-4" onSubmit={signIn}>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" autoComplete="current-password" required minLength={6} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            {error && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}
            <Button className="h-11 w-full" disabled={loading} type="submit">
              {loading && <Loader2 className="animate-spin" />} Entrar
            </Button>
          </form>
          <div className="my-5 flex items-center gap-3 text-xs uppercase text-muted-foreground"><span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" /></div>
          <Button className="h-11 w-full" variant="outline" disabled={loading} onClick={signInWithGoogle}>Entrar com Google</Button>
          <p className="mt-6 text-center text-xs text-muted-foreground">Novas contas são criadas apenas pelo responsável da empresa.</p>
        </div>
      </div>
    </main>
  );
}