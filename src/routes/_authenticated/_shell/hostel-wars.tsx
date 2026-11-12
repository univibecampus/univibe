import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { useNow } from "@/hooks/use-now";
import { ALL_HOSTELS } from "@/lib/hostels";
import { formatCountdown, nextWeeklyReset } from "@/lib/ist";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_shell/hostel-wars")({
  head: () => ({ meta: [{ title: "Hostel Wars — UniVibe" }, { name: "description", content: "Weekly CU hostel leaderboard." }, { property: "og:title", content: "Hostel Wars — UniVibe" }, { property: "og:description", content: "Weekly CU hostel leaderboard." }] }),
  component: HostelWars,
});

function HostelWars() {
  const { data: profile } = useProfile();
  const now = useNow();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["leaderboard"],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_hostel_leaderboard");
      if (error) throw error;
      const map = new Map((data ?? []).map((r) => [r.hostel, Number(r.points)]));
      return ALL_HOSTELS.map((h) => ({ hostel: h, points: map.get(h) ?? 0 })).sort((a, b) => b.points - a.points);
    },
  });
  useEffect(() => {
    const ch = supabase.channel(`lb-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => qc.invalidateQueries({ queryKey: ["leaderboard"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const max = Math.max(1, ...data.map((d) => d.points));
  const myRank = data.findIndex((d) => d.hostel === profile?.hostel) + 1;

  return (
    <div className="space-y-4 px-4 pt-2">
      <div className="glass rounded-3xl p-5">
        <h1 className="text-3xl font-extrabold">Hostel <span className="text-neon">Wars</span></h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Timer className="h-4 w-4" /> Resets in {formatCountdown(nextWeeklyReset(now).getTime() - now.getTime())} · Mon 12 AM IST</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-2xl bg-accent p-2"><p className="text-lg font-bold">+10</p>post</div>
          <div className="rounded-2xl bg-accent p-2"><p className="text-lg font-bold">+2</p>upvote</div>
          <div className="rounded-2xl bg-accent p-2"><p className="text-lg font-bold">+1</p>comment</div>
        </div>
        {myRank > 0 && <p className="mt-3 text-sm">{profile?.hostel} is <span className="font-bold text-primary">#{myRank}</span> this week</p>}
      </div>
      <ol className="space-y-2">
        {data.map((d, i) => (
          <li key={d.hostel} className={cn("glass relative overflow-hidden rounded-2xl px-4 py-3", d.hostel === profile?.hostel && "border-primary")}>
            <span className="bg-neon absolute inset-y-0 left-0 opacity-15" style={{ width: `${(d.points / max) * 100}%` }} />
            <div className="relative flex items-center gap-3">
              <span className={cn("w-7 text-center font-display text-lg font-bold", i < 3 && d.points > 0 ? "text-neon" : "text-muted-foreground")}>{i === 0 && d.points > 0 ? <Crown className="mx-auto h-5 w-5 text-warning" /> : i + 1}</span>
              <span className="flex-1 text-sm font-medium">{d.hostel}</span>
              <span className="font-semibold">{d.points}<span className="ml-1 text-xs text-muted-foreground">pts</span></span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
