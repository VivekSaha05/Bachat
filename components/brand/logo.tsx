import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The Bachat mark: a blue wallet-shaped "B" on a midnight tile (artwork: public/brand/bachat-logo.svg).
 * It carries its own background, so it looks the same in light and dark themes.
 * Size it with a `size-*` class; the default is 32px.
 */
export function LogoMark({ className }: { className?: string }) {
  // Every copy needs its own gradient ids. The app shell renders the mark twice (sidebar and phone
  // top bar), and url(#id) resolves to the first match on the page; when that copy is display:none
  // its gradients don't paint, and the visible logo would lose its colours.
  const uid = useId().replace(/[^\w-]/g, "");
  const ids = { bg: `${uid}-bg`, letter: `${uid}-letter`, wallet: `${uid}-wallet` };

  return (
    <svg
      viewBox="0 0 512 512"
      aria-hidden="true"
      focusable="false"
      className={cn("size-8 shrink-0", className)}
    >
      <defs>
        <linearGradient id={ids.bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#101B38" />
          <stop offset="100%" stopColor="#070D1D" />
        </linearGradient>
        <linearGradient id={ids.letter} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#70D9FF" />
          <stop offset="100%" stopColor="#3284FF" />
        </linearGradient>
        <linearGradient id={ids.wallet} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2769E8" />
          <stop offset="100%" stopColor="#1741A8" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#${ids.bg})`} />
      <path
        d="M151 128 Q151 104 177 104 H275 Q353 104 353 168 Q353 205 323 224 Q377 240 377 301 Q377 391 275 391 H177 Q151 391 151 365 Z"
        fill={`url(#${ids.letter})`}
      />
      <path d="M151 221 L261 188 Q294 179 302 202 Q310 225 285 235 L151 274 Z" fill="#0D1B3C" />
      <path
        d="M151 256 Q151 238 171 234 L286 214 Q315 209 322 232 L322 285 Q322 306 301 311 L151 345 Z"
        fill={`url(#${ids.wallet})`}
      />
      <circle cx="286" cy="263" r="10" fill="#F5FAFF" />
      <path
        d="M390 115 L399 139 L423 148 L399 157 L390 181 L381 157 L357 148 L381 139 Z"
        fill="#42D7F5"
      />
    </svg>
  );
}

/** Mark plus the "Bachat" wordmark. The wordmark uses the theme's text colour so it reads in both themes. */
export function Logo({
  className,
  showWordmark = true,
  stacked = false,
}: {
  className?: string;
  showWordmark?: boolean;
  /** Larger mark with the name underneath, for the sidebar. */
  stacked?: boolean;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-2.5", stacked && "flex-col gap-2", className)}
    >
      <LogoMark className={stacked ? "size-14" : undefined} />
      {showWordmark ? (
        <span className="text-[17px] font-extrabold tracking-[-0.04em]">Bachat</span>
      ) : (
        <span className="sr-only">Bachat</span>
      )}
    </span>
  );
}
