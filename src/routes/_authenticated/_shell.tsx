import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Flame, Trophy, UtensilsCrossed, Radar, LogOut, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/univibe/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { HOSTEL_GROUPS } from "@/lib/hostels";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_shell")({
  component: Shell,
});

const TABS = [
  { to: "/feed", label: "Feed", icon: Flame },
  { to: "/hostel-wars", label: "Hostel Wars", icon: Trophy },
  { to: "/night", label: "Mess & Night", icon: UtensilsCrossed },
  { to: "/crush", label: "Crush Radar", icon: Radar },
] as const;

function Shell() {
  const { data: profile, isLoading } = useProfile();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><Logo size={64} /></div>;
  if (!profile) return <div className="p-8 text-center text-muted-foreground">Couldn't load your profile. <button className="text-primary" onClick={signOut}>Sign out</button></div>;
  if (!profile.hostel) return <Onboarding handle={profile.handle} />;

  return (
    <div className="mx-auto min-h-screen max-w-md pb-28">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-background/70 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <Logo size={32} />
          <span className="font-display text-xl font-bold text-neon">UniVibe</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass rounded-full px-3 py-1 text-right leading-tight">
            <p className="text-xs font-semibold">{profile.handle}</p>
            <p className="text-[10px] text-muted-foreground">{profile.hostel}</p>
          </div>
          <button onClick={signOut} aria-label="Sign out" className="rounded-full p-2 text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" /></button>
        </div>
      </header>
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
        <div className="glass grid grid-cols-4 rounded-3xl p-1.5">
          {TABS.map((t) => (
            <Link key={t.to} to={t.to} className="group flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] text-muted-foreground" activeProps={{ className: "bg-accent text-foreground" }}>
              <t.icon className="h-5 w-5 group-data-[status=active]:text-primary" />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Onboarding({ handle }: { handle: string }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const groups = useMemo(
    () => HOSTEL_GROUPS.map((g) => ({ ...g, items: g.items.filter((h) => h.toLowerCase().includes(q.toLowerCase())) })).filter((g) => g.items.length),
    [q],
  );

  async function save() {
    if (!picked) return;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").update({ hostel: picked }).eq("id", u.user!.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Welcome to ${picked}!`);
    qc.invalidateQueries({ queryKey: ["profile"] });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-32 pt-10">
      <p className="text-sm text-muted-foreground">Your anonymous handle</p>
      <h1 className="text-3xl font-extrabold text-neon">{handle}</h1>
      <p className="mt-6 text-lg font-semibold">Where do you live?</p>
      <p className="text-sm text-muted-foreground">This decides your Hostel Wars team. You can't change it later.</p>
      <div className="relative mt-4">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search hostel…" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 rounded-xl pl-11" />
      </div>
      <div className="mt-5 space-y-6">
        {groups.map((g) => (
          <section key={g.label}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</p>
            <div className="flex flex-wrap gap-2">
              {g.items.map((h) => (
                <button key={h} onClick={() => setPicked(h)} className={cn("glass flex items-center gap-1 rounded-full px-4 py-2 text-sm transition", picked === h && "bg-neon border-transparent text-primary-foreground")}>
                  {picked === h && <Check className="h-3.5 w-3.5" />}{h}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md bg-background/80 p-5 backdrop-blur-xl">
        <Button variant="neon" size="xl" className="w-full" disabled={!picked || busy} onClick={save}>{picked ? `Join ${picked}` : "Pick your hostel"}</Button>
      </div>
    </main>
  );
}
