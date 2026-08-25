import Image from 'next/image';
import { shop } from '@/config/shop';

// The real logo, not a redrawn approximation. Explicit width/height keep the
// intrinsic 623x236 aspect ratio so the header never shifts while it loads.
// `priority` because it is above the fold on every page.
// An <img alt> gives a reliable accessible name -- more dependable across
// assistive tech than aria-label on an inline SVG.
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/logo.png"
      alt={shop.name}
      width={623}
      height={236}
      priority
      className={className}
    />
  );
}
