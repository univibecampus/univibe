import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Heart,
  Radar,
  ShieldCheck,
  Trash2,
  Instagram,
  PartyPopper,
  Share2,
  Sparkles,
  Copy,
  Flame,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";

export const Route = createFileRoute("/_authenticated/_shell/crush")({
  head: () => ({
    meta: [
      { title: "Crush Radar — UniVibe" },
      { name: "description", content: "Secretly add up to 3 crushes. Only mutual matches are revealed." },
      { property: "og:title", content: "Crush Radar — UniVibe" },
      { property: "og:description", content: "Only mutual matches are revealed." },
    ],
  }),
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
  const [lastLocked, setLastLocked] = useState<string | null>(null);

  const { data: crushes = [] } = useQuery({
    queryKey: ["crushes"],
    queryFn: async () => (await supabase.rpc("my_crushes")).data ?? [],
  });
  const { data: matches = [] } = useQuery({
    queryKey: ["matches"],
    queryFn: async () => (await supabase.rpc("my_matches")).data ?? [],
  });
  const { data: hasInsta } = useQuery({
    queryKey: ["has-insta"],
    queryFn: async () => (await supabase.rpc("has_instagram")).data ?? false,
  });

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
    const ch = supabase
      .channel(`matches-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "crush_matches" },
        () => qc.invalidateQueries({ queryKey: ["matches"] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [profile, qc]);

  async function add() {
    const clean = target.trim();
    if (!clean) return;
    setBusy(true);
    const { error } = await supabase.rpc("add_crush", { _target: clean });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setLastLocked(clean);
    setTarget("");
    toast.success("Locked in! Drop an anonymous hint so they guess you back 🤫");
    qc.invalidateQueries({ queryKey: ["crushes"] });
    qc.invalidateQueries({ queryKey: ["matches"] });
  }

  async function remove(id: string) {
    await supabase.rpc("remove_crush", { _id: id });
    qc.invalidateQueries({ queryKey: ["crushes"] });
  }

  async function saveInsta() {
    const { error } = await supabase.rpc("set_instagram", { _handle: insta });
    if (error) {
      toast.error(error.message);
      return;
    }
    setInsta("");
    toast.success("Instagram linked privately");
    qc.invalidateQueries({ queryKey: ["has-insta"] });
    qc.invalidateQueries({ queryKey: ["matches"] });
  }

  function getViralHintText() {
    const appUrl = window.location.origin;
    return `👀 Someone from Chandigarh University just locked you in their Secret Crush Radar on UniVibe!\n\nYou get 3 secret guesses — if you add them back, it's an instant reveal 💘\n\nCheck before midnight: ${appUrl}/crush`;
  }

  async function shareHint() {
    const text = getViralHintText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Secret Crush Alert 👀 — UniVibe",
          text,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await navigator.clipboard.writeText(text);
    toast.success("Mystery hint copied! Paste it in WhatsApp / Insta DM 👀");
  }

  async function copyInstaStoryLink() {
    const appUrl = window.location.origin;
    await navigator.clipboard.writeText(`${appUrl}/crush`);
    toast.success("Link copied! Add it to your Insta Story with 'Add me to your 3 crushes 👀'");
  }

  return (
    <div className="space-y-4 px-4 pt-2 pb-6">
      {/* Live Campus Radar Pulse Banner */}
      <div className="glass flex items-center justify-between rounded-2xl border border-primary/20 px-4 py-2.5 text-xs">
        <span className="flex items-center gap-2 font-medium">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
          </span>
          CU Crush Radar is LIVE
        </span>
        <span className="flex items-center gap-1 font-semibold text-primary">
          <Flame className="h-3.5 w-3.5" /> {3 - crushes.length} slots left
        </span>
      </div>

      {/* Main Secret Crush Card */}
      <div className="glass relative overflow-hidden rounded-3xl p-5">
        <Radar className="absolute -right-6 -top-6 h-32 w-32 text-primary opacity-10" />
        <h1 className="text-3xl font-extrabold">
          Crush <span className="text-neon">Radar</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Lock up to 3 crushes by CU email or Instagram handle. Zero awkwardness — identities reveal <b>only</b> if both add each other.
        </p>

        <div className="mt-4 flex gap-2">
          <Input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="uid@cuchd.in or @insta"
            maxLength={100}
            className="h-12 rounded-xl"
            disabled={crushes.length >= 3}
          />
          <Button
            variant="neon"
            className="h-12 rounded-xl px-4"
            onClick={add}
            disabled={busy || crushes.length >= 3 || !target.trim()}
          >
            <Heart className="h-5 w-5" />
          </Button>
        </div>

        {/* 3 Secret Slots */}
        <div className="mt-4 flex gap-2">
          {[0, 1, 2].map((i) => {
            const c = crushes[i];
            return (
              <div
                key={i}
                className={`flex flex-1 items-center justify-between rounded-2xl border px-3 py-3 text-xs transition-all ${
                  c ? "border-primary/40 bg-primary/10 font-medium" : "border-border/60"
                }`}
              >
                {c ? (
                  <>
                    <span className="truncate">{c.label}</span>
                    <button
                      aria-label="Remove crush"
                      onClick={() => remove(c.id)}
                      className="ml-1 active:scale-90"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                    </button>
                  </>
                ) : (
                  <span className="text-muted-foreground">Slot {i + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Viral Trigger: Drop an Anonymous Hint */}
        {crushes.length > 0 && (
          <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/10 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  {lastLocked ? `Hint ready for ${lastLocked}` : "Want an instant match?"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Send a mystery hint without revealing your name so they check their radar!
                </p>
              </div>
            </div>
            <Button
              variant="neon"
              size="sm"
              className="mt-2.5 w-full rounded-xl font-semibold"
              onClick={shareHint}
            >
              <Share2 className="mr-1.5 h-3.5 w-3.5" /> Drop Anonymous Hint on WhatsApp / Insta
            </Button>
          </div>
        )}
      </div>

      {/* Instagram Link + Story Viral Card */}
      <div className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-semibold">
            <Instagram className="h-4 w-4 text-primary" /> Get found by your @insta
          </p>
          <button
            onClick={copyInstaStoryLink}
            className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary active:scale-95"
          >
            <Copy className="h-3 w-3" /> Story Link
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {hasInsta
            ? "Linked ✓ — anyone adding your Instagram handle will match with you."
            : "Most CU students search by Instagram handle! Link yours privately (one-way hashed)."}
        </p>
        <div className="mt-3 flex gap-2">
          <Input
            value={insta}
            onChange={(e) => setInsta(e.target.value)}
            placeholder="@yourhandle"
            maxLength={31}
            className="rounded-xl"
          />
          <Button variant="glass" onClick={saveInsta} disabled={!insta.trim()}>
            {hasInsta ? "Update" : "Link"}
          </Button>
        </div>
      </div>

      {/* Mutual Matches Section */}
      <div className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <p className="font-semibold">Mutual Matches ({matches.length})</p>
          {matches.length > 0 && (
            <span className="rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary">
              Revealed 💘
            </span>
          )}
        </div>
        {matches.length === 0 ? (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-muted-foreground">
              No mutual matches yet. Add your top 3 crushes & drop a hint in your class/hostel group!
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {matches.map((m) => (
              <li
                key={m.id}
                className="bg-neon flex items-center justify-between rounded-2xl px-4 py-3 text-primary-foreground"
              >
                <span className="flex items-center gap-2 text-sm">
                  <Heart className="h-4 w-4 fill-current" /> You & <b>{m.other_handle}</b> liked each other!
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="flex items-center justify-center gap-1.5 pb-4 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" /> One-way cryptographic hash. Even admins can't see your list.
      </p>

      {/* Fullscreen Mutual Match Celebration */}
      {celebrate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-md"
          onClick={() => setCelebrate(null)}
        >
          {Array.from({ length: 18 }).map((_, i) => (
            <Heart
              key={i}
              className="heart-float absolute bottom-0 fill-primary text-primary"
              style={{
                left: `${(i * 37) % 100}%`,
                animationDelay: `${(i % 6) * 0.25}s`,
                width: 20 + (i % 4) * 8,
                height: 20 + (i % 4) * 8,
              }}
            />
          ))}
          <div className="glass shadow-glow relative rounded-3xl p-8 text-center">
            <PartyPopper className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-3 text-4xl font-extrabold text-neon">Mutual Match!</h2>
            <p className="mt-2">
              You and <b>{celebrate}</b> both added each other 💘
            </p>
            <Button variant="neon" size="xl" className="mt-6 w-full" onClick={() => setCelebrate(null)}>
              Omg okay
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
