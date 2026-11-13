import logo from "@/assets/univibe-logo-v2.png.asset.json";

export function Logo({ size = 40 }: { size?: number }) {
  return <img src={logo.url} alt="UniVibe" width={size} height={size} className="rounded-2xl" />;
}
