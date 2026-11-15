import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Star, Moon, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, type Profile } from "@/hooks/use-profile";
import { useNow } from "@/hooks/use-now";
import { formatCountdown, isAfterHours, nextUnlock, nightCloses, timeAgo } from "@/lib/ist";
import { cn } from "@/lib/utils";
import { ReportButton } from "@/components/univibe/ReportButton";
import { contentSafetyError } from "@/lib/campus-safety";

export const Route = createFileRoute("/_authenticated/_shell/night")({
  head: () => ({ meta: [{ title: "Mess Pulse & After-Hours — UniVibe" }, { name: "description", content: "Rate today's mess food and join the 10 PM After-Hours room." }, { property: "og:title", content: "Mess Pulse & After-Hours — UniVibe" }, { property: "og:description", content: "Rate today's mess and join the 10 PM room." }] }),
  component: NightPage,
});

const MEALS = [
  { id: "breakfast", label: "Breakfast", emoji: "🍳" },
  { id: "lunch", label: "Lunch", emoji: "🍛" },
  { id: "snacks", label: "Snacks", emoji: "🥟" },
  { id: "dinner", label: "Dinner", emoji: "🍲" },
] as const;
const TAGS = ["Paneer Day 🔥", "Skip Today 💀", "Actually Good 😋", "Too Oily 🫠", "Rajma Chawal 🙌", "Maggi Instead 🍜"];

function NightPage() {
  const { data: profile } = useProfile();
  const [tab, setTab] = useState<"mess" | "night">(() => (isAfterHours() ? "night" : "mess"));
  if (!profile) return null;
  return (
    <div className="px-4 pt-2">
      <div className="glass grid grid-cols-2 rounded-2xl p-1">
        {(["mess", "night"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("rounded-xl py-2 text-sm font-semibold", tab === t ? "bg-neon text-primary-foreground" : "text-muted-foreground")}>{t === "mess" ? "Mess Pulse" : "10 PM After-Hours"}</button>
        ))}
      </div>
      <div className="mt-4">{tab === "mess" ? <MessPulse profile={profile} /> : <AfterHours profile={profile} />}</div>
    </div>
  );
}

function MessPulse({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const { data: pulse = [] } = useQuery({
    queryKey: ["mess", profile.hostel],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_mess_pulse", { _hostel: profile.hostel! });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: mine = [] } = useQuery({
    queryKey: ["mess-mine"],
    queryFn: async () => {
      const { data } = await supabase.from("mess_ratings").select("meal, stars, tag, day").eq("user_id", profile.id).order("day", { ascending: false }).limit(4);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
      return (data ?? []).filter((r) => r.day === today);
    },
  });

  async function rate(meal: string, stars: number, tag?: string | null) {
    const existing = mine.find((m) => m.meal === meal);
    const { error } = await supabase.from("mess_ratings").upsert(
      { user_id: profile.id, hostel: profile.hostel!, meal, stars, tag: tag === undefined ? existing?.tag ?? null : tag, day: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()) },
      { onConflict: "user_id,meal,day" },
    );
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["mess"] });
    qc.invalidateQueries({ queryKey: ["mess-mine"] });
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Today's live scores for <span className="text-foreground">{profile.hostel}</span></p>
      {MEALS.map((m) => {
        const p = pulse.find((x) => x.meal === m.id);
        const my = mine.find((x) => x.meal === m.id);
        return (
          <div key={m.id} className="glass rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{m.emoji} {m.label}</p>
              <p className="text-sm">{p ? <><span className="text-lg font-bold text-neon">{p.avg_stars}</span><span className="text-muted-foreground"> /5 · {p.votes} rating{Number(p.votes) === 1 ? "" : "s"}</span></> : <span className="text-muted-foreground">No ratings yet</span>}</p>
            </div>
            {p?.top_tag && <p className="mt-1 text-xs text-muted-foreground">Mood: {p.top_tag}</p>}
            <div className="mt-3 flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} aria-label={`${s} stars`} onClick={() => rate(m.id, s)}><Star className={cn("h-7 w-7", my && s <= my.stars ? "fill-warning text-warning" : "text-muted-foreground")} /></button>
              ))}
            </div>
            {my && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {TAGS.map((t) => (
                  <button key={t} onClick={() => rate(m.id, my.stars, my.tag === t ? null : t)} className={cn("shrink-0 rounded-full border px-3 py-1 text-xs", my.tag === t ? "bg-neon border-transparent text-primary-foreground" : "text-muted-foreground")}>{t}</button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type Msg = { id: string; body: string; created_at: string; author_id: string; author: { handle: string; hostel: string | null } | null };

function AfterHours({ profile }: { profile: Profile }) {
  const now = useNow();
  const open = isAfterHours(now);
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const { data: msgs = [] } = useQuery({
    queryKey: ["night", open],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("night_messages").select("id, body, created_at, author_id, author:profiles(handle, hostel)").order("created_at", { ascending: false }).limit(150);
      if (error) throw error;
      return (data as unknown as Msg[]).reverse();
    },
  });
  useEffect(() => {
    if (!open) return;
    const ch = supabase.channel(`night-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "night_messages" }, () => qc.invalidateQueries({ queryKey: ["night"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [open, qc]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);

  async function send() {
    const body = text.trim();
    if (!body) return undefined;
    const safety = contentSafetyError(body);
    if (safety) { toast.error(safety); return; }
    setText("");
    const { error } = await supabase.from("night_messages").insert({ body: body.slice(0, 400), author_id: profile.id });
    if (error) { setText(body); toast.error("Room is closed or message failed"); return; }
    qc.invalidateQueries({ queryKey: ["night"] });
  }

  if (!open) {
    return (
      <div className="glass flex flex-col items-center rounded-3xl p-10 text-center">
        <Lock className="h-10 w-10 text-primary" />
        <h2 className="mt-4 text-2xl font-bold">After-Hours is locked</h2>
        <p className="mt-1 text-sm text-muted-foreground">Opens every night 10:00 PM – 2:00 AM IST</p>
        <p className="mt-6 font-display text-4xl font-bold text-neon">{formatCountdown(nextUnlock(now).getTime() - now.getTime())}</p>
      </div>
    );
  }
  return (
    <div className="flex h-[calc(100vh-15rem)] flex-col">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Moon className="h-3.5 w-3.5 text-primary" /> Live · closes in {formatCountdown(nightCloses(now).getTime() - now.getTime())}</p>
      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto">
        {msgs.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">Room's empty. Say something unhinged 🌙</p>}
        {msgs.map((m) => {
          const me = m.author_id === profile.id;
          return (
            <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-3 py-2", me ? "bg-neon ml-auto text-primary-foreground" : "glass")}>
              {!me && <p className="text-[11px] font-semibold text-primary">{m.author?.handle} · {m.author?.hostel}</p>}
              <p className="break-words text-sm">{m.body}</p>
              <ReportButton userId={profile.id} messageId={m.id} />
              <p className={cn("text-right text-[10px]", me ? "opacity-70" : "text-muted-foreground")}>{timeAgo(m.created_at)}</p>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <div className="mt-3 flex gap-2">
        <Input value={text} maxLength={400} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Late night thoughts…" className="h-12 rounded-full" />
        <Button variant="neon" size="icon" className="h-12 w-12 rounded-full" onClick={send} aria-label="Send"><Send /></Button>
      </div>
    </div>
  );
}
