import { useEffect, useState } from "react";
import { Download, X, Share, PlusSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function InstallPrompt() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null); const [ios, setIos] = useState(false); const [hidden, setHidden] = useState(true); const [guide, setGuide] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS/.test(navigator.userAgent);
    setIos(isIos); setHidden(!!standalone || sessionStorage.getItem("univibe-install-dismissed") === "1");
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    const installed = () => { setHidden(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", capture); window.addEventListener("appinstalled", installed);
    return () => { window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", installed); };
  }, []);
  if (hidden || (!ios && !prompt)) return null;
  async function install() { if (ios) { setGuide(true); return; } if (prompt) { await prompt.prompt(); await prompt.userChoice; setPrompt(null); } }
  return <><div className="glass flex items-center gap-2 rounded-2xl px-3 py-2"><Button variant="ghost" className="flex-1 justify-start text-sm" onClick={install}><Download className="h-4 w-4 text-primary" />📲 Install UniVibe App</Button><Button size="icon" variant="ghost" aria-label="Dismiss install banner" onClick={() => { setHidden(true); sessionStorage.setItem("univibe-install-dismissed", "1"); }}><X className="h-4 w-4" /></Button></div><Dialog open={guide} onOpenChange={setGuide}><DialogContent className="glass max-w-sm rounded-3xl"><DialogHeader><DialogTitle>Install UniVibe</DialogTitle></DialogHeader><p className="flex items-center gap-3"><Share className="h-5 w-5 text-primary" />1. Tap Share in Safari.</p><p className="flex items-center gap-3"><PlusSquare className="h-5 w-5 text-primary" />2. Tap Add to Home Screen.</p></DialogContent></Dialog></>;
}