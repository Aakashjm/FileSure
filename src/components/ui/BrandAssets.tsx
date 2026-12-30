import Image from "next/image";

interface FileSureLogoProps {
  /** Selects the transparent asset prepared from the matching source background. */
  variant?: "dark" | "light";
  className?: string;
}

/**
 * Original supplied FileSure purple wordmark with transparent background.
 * Preserves exact original typography, proportions, aspect ratio, and color.
 */
export function FileSureLogo({
  variant = "dark",
  className = "h-7 w-auto",
}: FileSureLogoProps) {
  const isDark = variant === "dark";
  return (
    <Image
      src={
        isDark
          ? "/brand/filesure-logo-dark.png"
          : "/brand/filesure-logo-light.png"
      }
      alt="FileSure"
      width={isDark ? 172 : 173}
      height={isDark ? 36 : 45}
      priority={isDark}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

/**
 * Abstract corporate entity network illustration for the dark hero section.
 * Represents connected company records, CIN verification nodes, and discovery.
 */
export function HeroEntityGraphic() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative hidden h-[156px] w-[260px] shrink-0 select-none lg:block"
    >
      <svg
        viewBox="0 0 280 164"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        {/* Subtle faceted backdrop burst echoing the reference silhouette */}
        <polygon
          points="146,6 172,30 212,20 216,54 256,66 238,98 260,130 222,138 206,162 170,148 140,162 118,136 78,140 82,108 48,88 78,62 72,28 112,34"
          fill="#E2E8F0"
          fillOpacity="0.12"
        />
        <polygon
          points="148,18 170,38 204,30 208,58 242,68 226,96 244,122 212,128 198,150 168,138 142,150 124,128 90,132 94,104 66,88 92,66 86,38 120,42"
          fill="#F8FAFC"
          fillOpacity="0.09"
        />

        {/* Connection lines */}
        <path
          d="M78 52 L148 82 L222 46 M148 82 L212 122 M148 82 L88 118"
          stroke="#60A5FA"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />

        {/* Registry card mock 1 (back-left) */}
        <rect
          x="36"
          y="30"
          width="82"
          height="46"
          rx="10"
          fill="#1E293B"
          stroke="#334155"
          strokeWidth="1.25"
        />
        <rect x="46" y="42" width="14" height="14" rx="4" fill="#2563EB" fillOpacity="0.35" />
        <rect x="66" y="44" width="38" height="4" rx="2" fill="#CBD5E1" fillOpacity="0.65" />
        <rect x="66" y="52" width="26" height="3" rx="1.5" fill="#64748B" />
        <rect x="46" y="63" width="58" height="3" rx="1.5" fill="#334155" />

        {/* Registry card mock 2 (center hero) */}
        <rect
          x="96"
          y="58"
          width="104"
          height="56"
          rx="12"
          fill="#F8FAFC"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <rect x="108" y="70" width="18" height="18" rx="5" fill="#2563EB" />
        <path d="M113 79h8M117 75v8" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="132" y="72" width="54" height="5" rx="2.5" fill="#0F172A" fillOpacity="0.85" />
        <rect x="132" y="81" width="36" height="3.5" rx="1.75" fill="#64748B" fillOpacity="0.7" />
        <rect x="108" y="96" width="28" height="7" rx="3.5" fill="#DCFCE7" />
        <rect x="140" y="96" width="26" height="7" rx="3.5" fill="#DBEAFE" />
        <rect x="170" y="96" width="18" height="7" rx="3.5" fill="#E2E8F0" />

        {/* Registry card mock 3 (right) */}
        <rect
          x="182"
          y="24"
          width="74"
          height="42"
          rx="10"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth="1.25"
        />
        <rect x="192" y="34" width="12" height="12" rx="3.5" fill="#10B981" fillOpacity="0.35" />
        <rect x="210" y="36" width="34" height="4" rx="2" fill="#E2E8F0" fillOpacity="0.7" />
        <rect x="210" y="43" width="22" height="3" rx="1.5" fill="#64748B" />
        <rect x="192" y="54" width="52" height="3" rx="1.5" fill="#334155" />

        {/* Registry card mock 4 (bottom-right) */}
        <rect
          x="176"
          y="102"
          width="76"
          height="40"
          rx="10"
          fill="#1E293B"
          stroke="#334155"
          strokeWidth="1.25"
        />
        <circle cx="192" cy="118" r="6" fill="#3B82F6" fillOpacity="0.4" />
        <rect x="204" y="114" width="36" height="4" rx="2" fill="#CBD5E1" fillOpacity="0.7" />
        <rect x="204" y="121" width="24" height="3" rx="1.5" fill="#64748B" />
        <rect x="186" y="131" width="54" height="3" rx="1.5" fill="#334155" />

        {/* Connection nodes */}
        <circle cx="78" cy="52" r="3.5" fill="#60A5FA" />
        <circle cx="222" cy="46" r="3.5" fill="#34D399" />
        <circle cx="212" cy="122" r="3.5" fill="#60A5FA" />
        <circle cx="88" cy="118" r="3.5" fill="#94A3B8" />
      </svg>
    </div>
  );
}
