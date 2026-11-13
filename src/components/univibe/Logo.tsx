import logo from "@/assets/univibe-logo.png";

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <img
      src={logo}
      alt="UniVibe"
      width={size}
      height={size}
      draggable={false}
      className="shrink-0 rounded-2xl object-cover"
      style={{ width: size, height: size }}
    />
  );
}
