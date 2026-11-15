import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { PostCard, type FeedPost } from "@/components/univibe/PostCard";
import { ComposeDialog } from "@/components/univibe/ComposeDialog";
import { cn } from "@/lib/utils";
import { DailyPoll } from "@/components/univibe/DailyPoll";
import { InstallPrompt } from "@/components/univibe/InstallPrompt";

export const Route = createFileRoute("/_authenticated/_shell/feed")({
  head: () => ({ meta: [{ title: "Campus Feed — UniVibe" }, { name: "description", content: "Anonymous CU campus feed." }, { property: "og:title", content: "Campus Feed — UniVibe" }, { property: "og:description", content: "Anonymous CU campus feed." }] }),
  component: Feed,
});

const FILTERS = [
  { id: "all", label: "All CU" },
  { id: "mine", label: "My Hostel" },
  { id: "sos", label: "Urgent SOS" },
  { id: "confession", label: "Confessions" },
  { id: "event", label: "Events/Fests" },
  { id: "afterhours", label: "After-Hours" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

function Feed() {
  const { data: profile } = useProfile();
  const [filter, setFilter] = useState<Filter>("all");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["posts", filter, profile?.hostel],
    enabled: !!profile,
    queryFn: async () => {
      let q = supabase.from("posts").select("id, body, category, hostel, score, comment_count, created_at, author_id, poll_options, author:profiles(handle)").order("created_at", { ascending: false }).limit(60);
      if (filter === "mine") q = q.eq("hostel", profile!.hostel!);
      else if (filter !== "all") q = q.eq("category", filter);
      const { data: posts, error } = await q;
      if (error) throw error;
      const ids = (posts ?? []).map((p) => p.id);
      const [votes, polls] = ids.length
        ? await Promise.all([
            supabase.from("post_votes").select("post_id, value").in("post_id", ids),
            supabase.from("poll_votes").select("post_id, user_id, option_idx").in("post_id", ids),
          ])
        : [{ data: [] }, { data: [] }];
      return { posts: (posts ?? []) as unknown as FeedPost[], votes: votes.data ?? [], polls: polls.data ?? [] };
    },
  });

  useEffect(() => {
    const ch = supabase.channel(`posts-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => qc.invalidateQueries({ queryKey: ["posts"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const sorted = useMemo(() => {
    if (!data) return [];
    const fresh = Date.now() - 48 * 3600 * 1000;
    const pinned = data.posts.filter((p) => p.category === "sos" && new Date(p.created_at).getTime() > fresh);
    return [...pinned, ...data.posts.filter((p) => !pinned.includes(p))];
  }, [data]);

  if (!profile) return null;
  return (
    <div className="px-4">
      <div className="space-y-3 py-2"><InstallPrompt /><DailyPoll userId={profile.id} /></div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-2">
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm transition", filter === f.id ? (f.id === "sos" ? "border-destructive bg-destructive text-destructive-foreground" : "bg-neon border-transparent font-semibold text-primary-foreground") : "glass text-muted-foreground")}>{f.label}</button>
        ))}
      </div>
      <div className="mt-2 space-y-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="glass h-32 animate-pulse rounded-3xl" />)}
        {!isLoading && sorted.length === 0 && (
          <div className="glass rounded-3xl p-8 text-center">
            <p className="text-lg font-semibold">It's quiet here…</p>
            <p className="mt-1 text-sm text-muted-foreground">Drop the first post and earn +10 pts for {profile.hostel}.</p>
          </div>
        )}
        {sorted.map((p) => {
          const pv = data!.polls.filter((v) => v.post_id === p.id);
          const counts = (p.poll_options ?? []).map((_, i) => pv.filter((v) => v.option_idx === i).length);
          const mine = pv.find((v) => v.user_id === profile.id)?.option_idx ?? null;
          return <PostCard key={p.id} post={p} myId={profile.id} myVote={data!.votes.find((v) => v.post_id === p.id)?.value ?? 0} poll={{ counts, mine }} />;
        })}
      </div>
      <ComposeDialog profile={profile} />
    </div>
  );
}
