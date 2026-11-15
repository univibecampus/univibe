import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowBigUp, ArrowBigDown, MessageCircle, Siren, Trash2, CornerDownRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/hostels";
import { timeAgo } from "@/lib/ist";
import { cn } from "@/lib/utils";
import { ReportButton } from "./ReportButton";
import { contentSafetyError } from "@/lib/campus-safety";

export type FeedPost = {
  id: string; body: string; category: string; hostel: string; score: number; comment_count: number;
  created_at: string; author_id: string; poll_options: string[] | null; author: { handle: string } | null;
};

export function PostCard({ post, myVote, poll, myId }: { post: FeedPost; myVote: number; poll: { counts: number[]; mine: number | null }; myId: string }) {
  const qc = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const isSos = post.category === "sos";
  const catLabel = CATEGORIES.find((c) => c.id === post.category)?.label;

  async function vote(v: 1 | -1) {
    const res = myVote === v
      ? await supabase.from("post_votes").delete().eq("post_id", post.id).eq("user_id", myId)
      : await supabase.from("post_votes").upsert({ post_id: post.id, user_id: myId, value: v });
    if (res.error) { toast.error(res.error.message); return; }
    qc.invalidateQueries({ queryKey: ["posts"] });
  }
  async function votePoll(i: number) {
    if (poll.mine !== null) return;
    const { error } = await supabase.from("poll_votes").insert({ post_id: post.id, user_id: myId, option_idx: i });
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["posts"] });
  }
  async function remove() {
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["posts"] });
  }
  const total = poll.counts.reduce((a, b) => a + b, 0);

  return (
    <article className={cn("glass rounded-3xl p-4", isSos && "sos-pulse")}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold">{post.author?.handle ?? "anon"}</span>
          <span className="text-muted-foreground">· {post.hostel} · {timeAgo(post.created_at)}</span>
        </div>
        <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5", isSos ? "bg-destructive text-destructive-foreground" : "bg-accent text-accent-foreground")}>
          {isSos && <Siren className="h-3 w-3" />}{catLabel}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.body}</p>
      {post.poll_options && post.poll_options.length > 0 && (
        <div className="mt-3 space-y-2">
          {post.poll_options.map((o, i) => {
            const pct = total ? Math.round(((poll.counts[i] ?? 0) / total) * 100) : 0;
            return (
              <button key={i} onClick={() => votePoll(i)} disabled={poll.mine !== null} className="relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-sm">
                {poll.mine !== null && <span className="bg-neon absolute inset-y-0 left-0 opacity-30" style={{ width: `${pct}%` }} />}
                <span className="relative flex justify-between"><span>{o}{poll.mine === i && " ✓"}</span>{poll.mine !== null && <span>{pct}%</span>}</span>
              </button>
            );
          })}
          <p className="text-xs text-muted-foreground">{total} vote{total === 1 ? "" : "s"}</p>
        </div>
      )}
      <div className="mt-3 flex items-center gap-1 text-muted-foreground">
        <button aria-label="Upvote" onClick={() => vote(1)} className={cn("rounded-full p-1.5", myVote === 1 && "text-primary")}><ArrowBigUp className={cn("h-5 w-5", myVote === 1 && "fill-current")} /></button>
        <span className="min-w-6 text-center text-sm font-semibold text-foreground">{post.score}</span>
        <button aria-label="Downvote" onClick={() => vote(-1)} className={cn("rounded-full p-1.5", myVote === -1 && "text-secondary")}><ArrowBigDown className={cn("h-5 w-5", myVote === -1 && "fill-current")} /></button>
        <button onClick={() => setShowComments((s) => !s)} className="ml-3 flex items-center gap-1 rounded-full px-2 py-1.5 text-sm"><MessageCircle className="h-4 w-4" />{post.comment_count}</button>
        <ReportButton userId={myId} postId={post.id} />
        {post.author_id === myId && <button aria-label="Delete" onClick={remove} className="ml-auto p-1.5"><Trash2 className="h-4 w-4" /></button>}
      </div>
      {showComments && <Comments postId={post.id} myId={myId} />}
    </article>
  );
}

type Comment = { id: string; body: string; parent_id: string | null; created_at: string; author: { handle: string } | null };

function Comments({ postId, myId }: { postId: string; myId: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const { data = [] } = useQuery({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase.from("comments").select("id, body, parent_id, created_at, author:profiles(handle)").eq("post_id", postId).order("created_at");
      if (error) throw error;
      return data as unknown as Comment[];
    },
  });
  async function send() {
    const body = text.trim();
    if (!body) return undefined;
    const safety = contentSafetyError(body);
    if (safety) { toast.error(safety); return; }
    const { error } = await supabase.from("comments").insert({ post_id: postId, body: body.slice(0, 500), parent_id: replyTo?.id ?? null, author_id: myId });
    if (error) { toast.error(error.message); return; }
    setText(""); setReplyTo(null);
    qc.invalidateQueries({ queryKey: ["comments", postId] });
    qc.invalidateQueries({ queryKey: ["posts"] });
  }
  const roots = data.filter((c) => !c.parent_id);
  const kids = (id: string) => data.filter((c) => c.parent_id === id);
  const render = (c: Comment, depth: number): React.ReactNode => (
    <div key={c.id} className={cn(depth > 0 && "ml-4 border-l pl-3")}>
      <div className="py-1.5 text-sm">
        <span className="text-xs font-semibold text-primary">{c.author?.handle}</span>
        <span className="ml-2 text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
        <p className="break-words">{c.body}</p>
        {depth < 3 && <button onClick={() => setReplyTo(c)} className="text-xs text-muted-foreground">Reply</button>}
      </div>
      {kids(c.id).map((k) => render(k, depth + 1))}
    </div>
  );
  return (
    <div className="mt-3 border-t pt-3">
      {roots.length === 0 && <p className="text-xs text-muted-foreground">No comments yet. Be first (+1 pt).</p>}
      {roots.map((c) => render(c, 0))}
      {replyTo && <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><CornerDownRight className="h-3 w-3" />Replying to {replyTo.author?.handle} <button className="text-primary" onClick={() => setReplyTo(null)}>cancel</button></p>}
      <div className="mt-2 flex gap-2">
        <Input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Comment anonymously…" className="rounded-full" />
        <Button variant="neon" onClick={send} className="rounded-full">Send</Button>
      </div>
    </div>
  );
}
