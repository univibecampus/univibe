import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Share2, Check, Flame } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNow } from "@/hooks/use-now";
import { formatCountdown } from "@/lib/ist";
import { POLL_OPTIONS, istPollDate, nextPollReset, pollPercent, pollVerdict } from "@/lib/daily-poll";
import { cn } from "@/lib/utils";
type Pulse = { poll_date: string; total: number; mine: number | null; counts: number[] | null };
export function DailyPoll({ userId }: { userId: string }) {
  const now = useNow(); const day = istPollDate(now); const qc = useQueryClient();
  const [busy, setBusy] = useState(false); const [shared, setShared] = useState(false);
  const { data, isPending, error } = useQuery({ queryKey: ["daily-poll", day, userId], refetchInterval: 10000, queryFn: async () => {
    const { data, error } = await supabase.rpc("daily_poll_pulse"); if (error) throw error; return data as unknown as Pulse;
  } });
  const { data: crushCount = 0 } = useQuery({ queryKey: ["crush-activity", day], refetchInterval: 30000, queryFn: async () => { const { data, error } = await supabase.rpc("crush_activity_today"); if (error) throw error; return Number(data); } });
  const voted = data?.mine !== null && data?.mine !== undefined;
  async function vote(option: number) {
    setBusy(true);
    const { error } = await supabase.from("campus_poll_votes").insert({ user_id: userId, poll_date: day, option_index: option });
    setBusy(false); if (error && error.code !== "23505") { toast.error("Vote didn’t save. Try again."); return; }
    qc.invalidateQueries({ queryKey: ["daily-poll"] });
  }
  async function share() {
    if (data?.mine === null || data?.mine === undefined) return;
    const text = `I picked ${POLL_OPTIONS[data.mine]} for CU’s after-5-PM hangout 👀 ${pollPercent(data.counts?.[data.mine] ?? 0, data.total)}% are on my vibe. Vote to reveal the campus verdict: https://univibe.club`;
    try { if (navigator.share) await navigator.share({ title: "UniVibe Daily Campus Pulse", text }); else { await navigator.clipboard.writeText(text); toast.success("Teaser copied"); } setShared(true); } catch { toast.error("Share cancelled or unavailable"); }
  }
  return <section className="glass rounded-3xl p-4">
    <div className="flex items-center justify-between gap-2"><h2 className="font-semibold text-neon">Daily Campus Pulse</h2><span className="text-xs tabular-nums text-muted-foreground">{formatCountdown(nextPollReset(now).getTime() - now.getTime())}</span></div>
    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Flame className="h-3.5 w-3.5 text-primary" />{data?.total ?? 0} CU Students Voted</p>
    <p className="mt-3 text-sm font-semibold">Best late-night hangout spot after 5 PM?</p>
    <div className="mt-3 space-y-2">{POLL_OPTIONS.map((option, i) => {
      const percent = voted ? pollPercent(data?.counts?.[i] ?? 0, data?.total ?? 0) : 0;
      return <Button key={option} variant="ghost" disabled={busy || voted || isPending || !!error} onClick={() => vote(i)} className={cn("relative h-11 w-full justify-between overflow-hidden rounded-xl border px-3 text-sm disabled:opacity-100", data?.mine === i && "border-primary")}>
        <span aria-hidden className="bg-neon absolute inset-y-0 left-0 opacity-25 transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
        <span className="relative flex items-center gap-1">{option}{data?.mine === i && <Check className="h-3 w-3" />}</span><span className="relative">{voted ? `${percent}%` : "—"}</span>
      </Button>;
    })}</div>
    {error && <p role="alert" className="mt-2 text-xs text-destructive">Couldn’t load today’s poll.</p>}
    {voted && <><p className="mt-3 rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">{pollVerdict(data?.counts?.[data?.mine ?? 0] ?? 0, data?.total ?? 0)}</p><Button variant="glass" size="sm" className="mt-3 w-full" onClick={share}><Share2 className="h-4 w-4" />Share Result & Unlock Hint</Button></>}
    {shared && <p className="mt-2 text-xs text-muted-foreground">Hint: Crush Radar only reveals mutual matches.</p>}
    <Link to="/crush" className="mt-3 block text-xs text-primary">👀 {crushCount > 0 ? `${crushCount} new crushes added today — Check if one is you` : "Secret Crush Radar — Check your mutual vibe"}</Link>
  </section>;
}