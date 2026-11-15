import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
export function ReportButton({ userId, postId, messageId }: { userId: string; postId?: string; messageId?: string }) {
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  async function report() {
    setBusy(true);
    const { error } = await supabase.from("content_reports").insert({ user_id: userId, post_id: postId ?? null, message_id: messageId ?? null });
    setBusy(false);
    if (error && error.code !== "23505") { toast.error("Could not report this content"); return; }
    setReported(true); toast.success(error ? "You already reported this" : "Report received");
    qc.invalidateQueries({ queryKey: [postId ? "posts" : "night"] });
  }
  return <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full" aria-label="Report" title={reported ? "Reported" : "Report"} disabled={reported || busy} onClick={report}><Flag className="h-3.5 w-3.5" /></Button>;
}