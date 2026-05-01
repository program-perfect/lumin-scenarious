"use client"

import { useEffect, useState } from "react"
import { type NetDevice, deviceIconName, deviceKindLabel } from "@/lib/devices-data"
import { DeviceIcon } from "./device-icon"

export type DevicesPhase = "scanning" | "connected" | "disconnected"

export function DevicesView({
  phase,
  networkSsid,
  devices,
}: {
  phase: DevicesPhase
  networkSsid: string
  devices: NetDevice[]
}) {
  if (phase === "scanning") return <ScanningView networkSsid={networkSsid} />
  if (phase === "disconnected") return <DisconnectedView />
  return <ConnectedDevicesTable devices={devices} networkSsid={networkSsid} />
}

// ─────────── Сканирование (идёт подбор пароля)
function ScanningView({ networkSsid }: { networkSsid: string }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 500)
    return () => clearInterval(id)
  }, [])
  // прогресс «сканирования», бесконечно ползёт 5 → 92%
  const pct = 5 + ((tick * 7) % 88)
  const messages = [
    "Отправка handshake-запросов",
    "Перебор словаря паролей",
    "Сверка хэшей…",
    "Анализ сетевого ответа",
    "Расшифровка кадров EAPoL",
    "Поиск активных клиентов",
  ]
  const msg = messages[tick % messages.length]
  return (
    <div className="lock-view">
      <div className="scan-ring">
        <div className="scan-ring-inner" />
        <div className="scan-ring-blip" />
      </div>
      <div className="text-[14px]" style={{ color: "var(--text)", letterSpacing: "0.04em" }}>
        Идёт подбор пароля
      </div>
      <div className="text-[12px]" style={{ color: "var(--text-3)" }}>
        Сеть: <span style={{ color: "var(--accent)" }}>{networkSsid}</span>
      </div>
      <div className="scan-progress">
        <div className="scan-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[11px] tabnum" style={{ color: "var(--text-2)" }}>
        {msg}
        <span className="blink"> _</span>
      </div>
      <div className="max-w-[460px] text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-3)" }}>
        Список устройств станет доступен после установления соединения
      </div>
    </div>
  )
}

// ─────────── В IDLE (нет подключения)
function DisconnectedView() {
  return (
    <div className="lock-view">
      <div className="lock-ring" style={{ borderColor: "rgba(126,172,190,0.25)", color: "rgba(126,172,190,0.55)" }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <path d="M2 8.5C8 3.5 16 3.5 22 8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M5 12C9 8.5 15 8.5 19 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M8 15.5C10 13.5 14 13.5 16 15.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12" cy="19" r="1.4" fill="currentColor" />
          <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
      <div
        className="text-[16px] tabnum"
        style={{
          color: "rgba(155, 175, 184, 0.85)",
          letterSpacing: "0.28em",
          fontWeight: 600,
        }}
      >
        НЕ&nbsp;ПОДКЛЮЧЕНО
      </div>
      <div
        className="max-w-[420px] text-[11px] leading-relaxed"
        style={{ color: "rgba(123, 145, 155, 0.85)" }}
      >
        Анализатор не подключён ни к одной сети. Выберите целевую сеть в разделе «Сети»
        и запустите подбор пароля, чтобы получить список устройств.
      </div>
    </div>
  )
}

// ─────────── Список устройств подключённой сети
function ConnectedDevicesTable({ devices, networkSsid }: { devices: NetDevice[]; networkSsid: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 items-center gap-3 border-b px-4 py-2 text-[10px] uppercase tracking-[0.2em]"
        style={{ borderColor: "var(--line-soft)", color: "var(--text-3)" }}
      >
        <span style={{ color: "var(--accent)" }}>●</span>
        <span>Найдено устройств в сети</span>
        <span className="tabnum" style={{ color: "var(--text)" }}>{devices.length}</span>
        <span className="ml-4">SSID</span>
        <span style={{ color: "var(--accent)" }}>{networkSsid}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="net-table w-full text-[12px]">
          <thead className="sticky top-0 z-10" style={{ background: "rgba(5, 13, 20, 0.96)" }}>
            <tr style={{ color: "var(--text-3)" }}>
              <Th>Имя устройства</Th>
              <Th>Тип</Th>
              <Th>Производитель / ОС</Th>
              <Th>IP</Th>
              <Th>MAC</Th>
              <Th>RSSI</Th>
              <Th>Статус</Th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.id} className="dev-row">
                <Td>
                  <span className="inline-flex items-center gap-2">
                    <span style={{ color: "var(--accent)" }}>
                      <DeviceIcon name={deviceIconName(d.kind) as any} size={14} />
                    </span>
                    <span style={{ color: "var(--text)" }}>{d.name}</span>
                  </span>
                </Td>
                <Td style={{ color: "var(--text-2)" }}>{deviceKindLabel(d.kind)}</Td>
                <Td style={{ color: "var(--text-2)" }}>
                  <div>{d.vendor}</div>
                  <div className="text-[10px]" style={{ color: "var(--text-3)" }}>{d.os}</div>
                </Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{d.ip}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{d.mac}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{d.rssi ?? "—"} dBm</Td>
                <Td>
                  <StatusPill status={d.status} />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th
      className="px-4 py-2 text-left text-[10px] font-normal uppercase tracking-[0.18em]"
      style={{ borderBottom: "1px solid var(--line-soft)" }}
    >
      {children}
    </th>
  )
}
function Td({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <td className={`px-4 py-2 ${className}`} style={{ borderBottom: "1px solid var(--line-soft)", ...style }}>
      {children}
    </td>
  )
}

function StatusPill({ status }: { status: NetDevice["status"] }) {
  const map = {
    online: { label: "Онлайн", color: "var(--accent)", bg: "var(--accent-soft)", border: "var(--accent-strong)" },
    warn: { label: "Подозрительно", color: "#ffd28a", bg: "rgba(255,210,138,0.08)", border: "rgba(255,210,138,0.45)" },
    off: { label: "Офлайн", color: "var(--text-3)", bg: "transparent", border: "var(--line)" },
  } as const
  const { label, color, bg, border } = map[status]
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border px-2 py-[2px] text-[10px] uppercase tracking-[0.18em]"
      style={{ color, background: bg, borderColor: border }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      {label}
    </span>
  )
}
