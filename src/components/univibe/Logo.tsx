import { LOGO_SVG } from "./logo-svg";

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span
      role="img"
      aria-label="UniVibe"
      className="inline-block shrink-0 overflow-hidden rounded-2xl"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: LOGO_SVG.replace("<svg ", '<svg width="100%" height="100%" ') }}
    />
  );
}
