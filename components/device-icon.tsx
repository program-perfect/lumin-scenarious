"use client"

// Универсальная коллекция иконок для устройств. Имена соответствуют тем,
// что возвращает deviceIconName() из lib/devices-data.
export type DeviceIconName =
  | "router" | "chip" | "phone" | "tablet" | "laptop" | "pc"
  | "tv" | "cam" | "nas" | "printer" | "smart" | "console"
  | "folder" | "folder-open" | "file" | "file-lock" | "back" | "home"

export function DeviceIcon({ name, size = 14, className = "" }: { name: DeviceIconName; size?: number; className?: string }) {
  const sw = 1.4
  const stroke = "currentColor"
  const s = size
  switch (name) {
    case "router":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="3" y="13" width="18" height="6" rx="1.5" stroke={stroke} strokeWidth={sw} />
          <path d="M7 13V9M12 13V6M17 13V9" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <circle cx="7" cy="16" r="0.9" fill={stroke} />
          <circle cx="10" cy="16" r="0.9" fill={stroke} />
        </svg>
      )
    case "chip":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="6" y="6" width="12" height="12" rx="1" stroke={stroke} strokeWidth={sw} />
          <rect x="9" y="9" width="6" height="6" stroke={stroke} strokeWidth={sw} />
          <path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" stroke={stroke} strokeWidth={sw} />
        </svg>
      )
    case "phone":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="7" y="3" width="10" height="18" rx="2" stroke={stroke} strokeWidth={sw} />
          <path d="M11 18h2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "tablet":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="4" y="3" width="16" height="18" rx="2" stroke={stroke} strokeWidth={sw} />
          <path d="M11 18h2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "laptop":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="4" y="5" width="16" height="11" rx="1.5" stroke={stroke} strokeWidth={sw} />
          <path d="M2 19h20" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "pc":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="3" y="4" width="18" height="13" rx="1.5" stroke={stroke} strokeWidth={sw} />
          <path d="M8 21h8M12 17v4" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "tv":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="3" y="5" width="18" height="12" rx="1.5" stroke={stroke} strokeWidth={sw} />
          <path d="M8 21h8" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "cam":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M3 7h13l4 3-4 3H3z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <circle cx="9" cy="10" r="2" stroke={stroke} strokeWidth={sw} />
          <path d="M5 17h12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "nas":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="4" y="4" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} />
          <rect x="4" y="14" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} />
          <circle cx="17" cy="7" r="0.8" fill={stroke} />
          <circle cx="17" cy="17" r="0.8" fill={stroke} />
        </svg>
      )
    case "printer":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="6" y="3" width="12" height="6" stroke={stroke} strokeWidth={sw} />
          <rect x="3" y="9" width="18" height="9" rx="1" stroke={stroke} strokeWidth={sw} />
          <rect x="6" y="14" width="12" height="7" stroke={stroke} strokeWidth={sw} />
          <circle cx="17" cy="12" r="0.8" fill={stroke} />
        </svg>
      )
    case "smart":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="6" y="3" width="12" height="18" rx="6" stroke={stroke} strokeWidth={sw} />
          <circle cx="12" cy="9" r="2" stroke={stroke} strokeWidth={sw} />
          <path d="M9 15h6" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "console":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <rect x="3" y="7" width="18" height="11" rx="3" stroke={stroke} strokeWidth={sw} />
          <circle cx="8" cy="13" r="1.4" fill={stroke} />
          <path d="M14 12h4M16 10v4" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      )
    case "folder":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2.5h9A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" stroke={stroke} strokeWidth={sw} fill="none" />
        </svg>
      )
    case "folder-open":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h9A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" stroke={stroke} strokeWidth={sw} fill="currentColor" fillOpacity={0.08} />
          <path d="M5 18l3-7h13l-3 7z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        </svg>
      )
    case "file":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M6 3h9l4 4v14H6z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M14 3v5h5" stroke={stroke} strokeWidth={sw} />
        </svg>
      )
    case "file-lock":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M6 3h9l4 4v14H6z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M14 3v5h5" stroke={stroke} strokeWidth={sw} />
          <rect x="9" y="13" width="6" height="5" rx="1" stroke={stroke} strokeWidth={sw} />
          <path d="M10.5 13v-1.5a1.5 1.5 0 0 1 3 0V13" stroke={stroke} strokeWidth={sw} />
        </svg>
      )
    case "back":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M14 6l-6 6 6 6" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case "home":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M3 12l9-8 9 8M5 10v10h14V10" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        </svg>
      )
  }
}
