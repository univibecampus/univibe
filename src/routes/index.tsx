import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Flame, Radar, Trophy, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/univibe/Logo";
import { supabase } from "@/integrations/supabase/client";
import { InstallPrompt } from "@/components/univibe/InstallPrompt";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UniVibe — Chandigarh University's anonymous campus radar" },
      { name: "description", content: "Confess, vote, rate the mess and find mutual crushes — anonymously, only for verified CU students." },
      { property: "og:title", content: "UniVibe — CU's anonymous campus radar" },
      { property: "og:description", content: "Confess, vote, rate the mess and find mutual crushes — anonymously, only for verified CU students." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Flame, title: "Campus Feed", text: "Confessions, SOS, fests & polls" },
  { icon: Trophy, title: "Hostel Wars", text: "Weekly rankings, Monday reset" },
  { icon: Moon, title: "After-Hours", text: "10 PM – 2 AM live room" },
  { icon: Radar, title: "Crush Radar", text: "Only mutual matches revealed" },
];

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/feed", replace: true });
    });
  }, [navigate]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16">
      <div className="flex flex-col items-center text-center">
        <div className="shadow-glow rounded-3xl"><Logo size={104} /></div>
        <h1 className="mt-8 text-5xl font-extrabold"><span className="text-neon">UniVibe</span></h1>
        <p className="mt-3 text-lg text-muted-foreground">An independent student community radar for CU campus.</p>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="glass rounded-2xl p-4">
            <f.icon className="h-5 w-5 text-primary" />
            <p className="mt-3 font-semibold">{f.title}</p>
            <p className="text-xs text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-auto pt-10">
        <div className="mb-3"><InstallPrompt /></div>
        <Button asChild variant="neon" size="xl" className="w-full">
          <Link to="/auth">Enter with your CU email</Link>
        </Button>
        <p className="mt-3 text-center text-xs text-muted-foreground">Only @cuchd.in and @cumail.in. Your name and email are never shown.</p>
        <footer className="mt-5 text-center text-xs text-muted-foreground">Not affiliated with, endorsed by, or officially connected to Chandigarh University.</footer>
      </div>
    </main>
  );
}
