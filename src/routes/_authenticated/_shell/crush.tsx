import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Heart, Radar, ShieldCheck, Trash2, Instagram, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";

export const Route = createFileRoute("/_authenticated/_shell/crush")({
  head: () => ({ meta: [{ title: "Crush Radar — UniVibe" }, { name: "description", content: "Secretly add up to 3 crushes. Only mutual matches are revealed." }, { property: "og:title", content: "Crush Radar — UniVibe" }, { property: "og:description", content: "Only mutual matches are revealed." }] }),
  component: CrushRadar,
});

const SEEN_KEY = "univibe-seen-matches";

function CrushRadar() {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const [target, setTarget] = useState("");
  const [insta, setInsta] = useState("");
  const [busy, setBusy] = useState(false);
  const [celebrate, setCelebrate] = useState<string | null>(null);

  const { data: crushes = [] } = useQuery({ queryKey: ["crushes"], queryFn: async () => (await supabase.rpc("my_crushes")).data ?? [] });
  const { data: matches = [] } = useQuery({ queryKey: ["matches"], queryFn: async () => (await supabase.rpc("my_matches")).data ?? [] });
  const { data: hasInsta } = useQuery({ queryKey: ["has-insta"], queryFn: async () => (await supabase.rpc("has_instagram")).data ?? false });

  useEffect(() => {
    const seen: string[] = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
    const fresh = matches.find((m) => !seen.includes(m.id));
    if (fresh) {
      setCelebrate(fresh.other_handle);
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, ...matches.map((m) => m.id)]));
    }
  }, [matches]);

  useEffect(() => {
    if (!profile) return;
    const ch = supabase.channel(`matches-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "crush_matches" }, () => qc.invalidateQueries({ queryKey: ["matches"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [profile, qc]);

  async function add() {
    if (!target.trim()) return;
    setBusy(true);
    const { error } = await supabase.rpc("add_crush", { _target: target.trim() });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setTarget("");
    toast.success("Locked in. They'll never know… unless it's mutual 🤫");
    qc.invalidateQueries({ queryKey: ["crushes"] });
    qc.invalidateQueries({ queryKey: ["matches"] });
  }
  async function remove(id: string) {
    await supabase.rpc("remove_crush", { _id: id });
    qc.invalidateQueries({ queryKey: ["crushes"] });
  }
  async function saveInsta() {
    const { error } = await supabase.rpc("set_instagram", { _handle: insta });
    if (error) { toast.error(error.message); return; }
    setInsta("");
    toast.success("Instagram linked privately");
    qc.invalidateQueries({ queryKey: ["has-insta"] });
    qc.invalidateQueries({ queryKey: ["matches"] });
  }

  return (
    <div className="space-y-4 px-4 pt-2">
      <div className="glass relative overflow-hidden rounded-3xl p-5">
        <Radar className="absolute -right-6 -top-6 h-32 w-32 text-primary opacity-10" />
        <h1 className="text-3xl font-extrabold">Crush <span className="text-neon">Radar</span></h1>
        <p className="mt-1 text-sm text-muted-foreground">Add up to 3 crushes by CU email or Instagram handle. Nobody sees it — you only both get pinged if it's mutual.</p>
        <div className="mt-4 flex gap-2">
          <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="uid@cuchd.in or @insta" maxLength={100} className="h-12 rounded-xl" disabled={crushes.length >= 3} />
          <Button variant="neon" className="h-12 rounded-xl" onClick={add} disabled={busy || crushes.length >= 3}><Heart /></Button>
        </div>
        <div className="mt-4 flex gap-2">
          {[0, 1, 2].map((i) => {
            const c = crushes[i];
            return (
              <div key={i} className="flex flex-1 items-center justify-between rounded-2xl border px-3 py-3 text-xs">
                {c ? <><span className="truncate">{c.label}</span><button aria-label="Remove crush" onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5 text-muted-foreground" /></button></> : <span className="text-muted-foreground">Slot {i + 1}</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass rounded-3xl p-5">
        <p className="flex items-center gap-2 font-semibold"><Instagram className="h-4 w-4 text-primary" /> Let crushes find you by Instagram</p>
        <p className="mt-1 text-xs text-muted-foreground">{hasInsta ? "Linked ✓ — stored only as a scrambled fingerprint." : "Optional. Your CU email already works. Stored only as a scrambled fingerprint."}</p>
        <div className="mt-3 flex gap-2">
          <Input value={insta} onChange={(e) => setInsta(e.target.value)} placeholder="@yourhandle" maxLength={31} className="rounded-xl" />
          <Button variant="glass" onClick={saveInsta} disabled={!insta.trim()}>{hasInsta ? "Update" : "Link"}</Button>
        </div>
      </div>

      <div className="glass rounded-3xl p-5">
        <p className="font-semibold">Mutual matches</p>
        {matches.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No matches yet. The radar is scanning… 📡</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {matches.map((m) => (
              <li key={m.id} className="bg-neon flex items-center gap-2 rounded-2xl px-4 py-3 text-primary-foreground"><Heart className="h-4 w-4 fill-current" /> You & <b>{m.other_handle}</b> like each other</li>
            ))}
          </ul>
        )}
      </div>
      <p className="flex items-center justify-center gap-1.5 pb-4 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" /> Crushes are one-way hashed. Even admins can't read them.</p>

      {celebrate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-md" onClick={() => setCelebrate(null)}>
          {Array.from({ length: 18 }).map((_, i) => (
            <Heart key={i} className="heart-float absolute bottom-0 fill-primary text-primary" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.25}s`, width: 20 + (i % 4) * 8, height: 20 + (i % 4) * 8 }} />
          ))}
          <div className="glass shadow-glow relative rounded-3xl p-8 text-center">
            <PartyPopper className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-3 text-4xl font-extrabold text-neon">Mutual Match!</h2>
            <p className="mt-2">You and <b>{celebrate}</b> both added each other 💘</p>
            <Button variant="neon" size="xl" className="mt-6 w-full" onClick={() => setCelebrate(null)}>Omg okay</Button>
          </div>
        </div>
      )}
    </div>
  );
}
