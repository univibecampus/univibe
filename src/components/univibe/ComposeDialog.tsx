import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, X, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, type CategoryId } from "@/lib/hostels";
import type { Profile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";
import { contentSafetyError } from "@/lib/campus-safety";

export function ComposeDialog({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [cat, setCat] = useState<CategoryId>("general");
  const [poll, setPoll] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  async function submit() {
    const text = body.trim();
    if (!text) return;
    const options = poll?.map((o) => o.trim()).filter(Boolean) ?? null;
    if (poll && (!options || options.length < 2)) { toast.error("Polls need at least 2 options"); return; }
    const safety = contentSafetyError([text, ...(options ?? [])].join(" "));
    if (safety) { toast.error(safety); return; }
    if (!profile.hostel) return;
    setBusy(true);
    const { error } = await supabase.from("posts").insert({ body: text.slice(0, 1000), category: cat, hostel: profile.hostel, author_id: profile.id, poll_options: options });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Posted anonymously · +10 pts for " + profile.hostel);
    setBody(""); setPoll(null); setCat("general"); setOpen(false);
    qc.invalidateQueries({ queryKey: ["posts"] });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button aria-label="New post" className="bg-neon shadow-glow fixed bottom-28 right-[max(1rem,calc(50vw-14rem))] z-40 flex h-14 w-14 items-center justify-center rounded-full text-primary-foreground">
          <Plus className="h-6 w-6" />
        </button>
      </DialogTrigger>
      <DialogContent className="glass max-w-md rounded-3xl">
        <DialogHeader><DialogTitle>Post as {profile.handle}</DialogTitle></DialogHeader>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs", cat === c.id ? (c.id === "sos" ? "border-destructive bg-destructive text-destructive-foreground" : "bg-neon border-transparent text-primary-foreground") : "text-muted-foreground")}>{c.label}</button>
          ))}
        </div>
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={5} placeholder={cat === "sos" ? "Lost ID card near Block 3? Need B+ blood? Say it here…" : "What's the vibe?"} className="rounded-2xl" />
        {poll ? (
          <div className="space-y-2">
            {poll.map((o, i) => (
              <div key={i} className="flex gap-2">
                <Input value={o} maxLength={60} placeholder={`Option ${i + 1}`} onChange={(e) => setPoll(poll.map((p, j) => (j === i ? e.target.value : p)))} />
                {poll.length > 2 && <Button size="icon" variant="ghost" onClick={() => setPoll(poll.filter((_, j) => j !== i))}><X /></Button>}
              </div>
            ))}
            <div className="flex justify-between">
              {poll.length < 4 && <Button size="sm" variant="ghost" onClick={() => setPoll([...poll, ""])}>+ Option</Button>}
              <Button size="sm" variant="ghost" onClick={() => setPoll(null)}>Remove poll</Button>
            </div>
          </div>
        ) : (
          <Button variant="glass" size="sm" onClick={() => setPoll(["", ""])}><BarChart3 /> Add poll</Button>
        )}
        <Button variant="neon" size="xl" disabled={busy || !body.trim()} onClick={submit}>{busy ? "Posting…" : "Post anonymously"}</Button>
      </DialogContent>
    </Dialog>
  );
}
