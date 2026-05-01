"use client"

import { useEffect, useMemo, useState } from "react"
import { type FsNode, type NetDevice, deviceIconName } from "@/lib/devices-data"
import { DeviceIcon } from "./device-icon"

function unwrapDeviceRoot(fs: FsNode[]): { rootName: string | null; nodes: FsNode[] } {
  // Многие структуры в `devices-data` обёрнуты в единственный корневой каталог:
  // "/", "C:\\" или "/Users/owner". Для UI удобнее показывать содержимое сразу.
  const only = fs.length === 1 && fs[0]?.kind === "dir" ? fs[0] : null
  if (!only) return { rootName: null, nodes: fs }
  const n = only.name
  const looksLikeRoot = n === "/" || /^[A-Za-z]:\\$/.test(n) || n.startsWith("/")
  if (!looksLikeRoot) return { rootName: null, nodes: fs }
  return { rootName: n, nodes: only.children }
}

export function FileManager({
  devices,
  networkSsid,
  activeId,
  onActiveIdChange,
  path,
  onPathChange,
}: {
  devices: NetDevice[]
  networkSsid: string
  activeId?: string | null
  onActiveIdChange?: (id: string | null) => void
  path?: string[]
  onPathChange?: (p: string[]) => void
}) {
  const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(null)
  const [uncontrolledPath, setUncontrolledPath] = useState<string[]>([])

  const curActiveId = activeId !== undefined ? activeId : uncontrolledActiveId
  const setActiveId = (id: string | null) => {
    if (onActiveIdChange) onActiveIdChange(id)
    if (activeId === undefined) setUncontrolledActiveId(id)
  }
  const curPath = path !== undefined ? path : uncontrolledPath
  const setPath = (p: string[]) => {
    if (onPathChange) onPathChange(p)
    if (path === undefined) setUncontrolledPath(p)
  }

  // При смене сети — сбрасываем активное устройство и путь
  useEffect(() => {
    // В связке с левой панелью начинаем с "ничего не выбрано"
    setActiveId(null)
    setPath([])
  }, [devices])

  // При смене устройства — обнуляем путь
  useEffect(() => {
    setPath([])
  }, [curActiveId])

  const activeDevice = devices.find((d) => d.id === curActiveId) ?? null

  const currentNode = useMemo<FsNode[] | null>(() => {
    if (!activeDevice) return null
    const { rootName, nodes: startNodes } = unwrapDeviceRoot(activeDevice.fs)
    let nodes: FsNode[] = startNodes
    const normalizedPath =
      rootName && curPath[0] === rootName
        ? curPath.slice(1)
        : curPath
    for (const segment of normalizedPath) {
      const dir = nodes.find((n) => n.kind === "dir" && n.name === segment) as Extract<FsNode, { kind: "dir" }> | undefined
      if (!dir) return null
      nodes = dir.children
    }
    return nodes
  }, [activeDevice, curPath])

  if (!devices.length) {
    return (
      <div className="lock-view">
        <div className="text-[12px]" style={{ color: "var(--text-3)" }}>
          В сети «{networkSsid}» нет устройств для просмотра.
        </div>
      </div>
    )
  }

  return (
    <div className="h-full min-h-0 w-full overflow-hidden" style={{ display: "grid", gridTemplateColumns: "270px minmax(0,1fr)" }}>
      {/* SIDEBAR: список устройств в сети */}
      <aside className="flex min-h-0 flex-col border-r" style={{ borderColor: "var(--line-soft)", background: "rgba(7,16,24,0.35)" }}>
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2" style={{ borderColor: "var(--line-soft)" }}>
          <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-3)" }}>
            Устройства
          </span>
          <span className="text-[10px] tabnum" style={{ color: "var(--accent)" }}>{devices.length}</span>
        </div>
        <div className="min-h-0 flex flex-1 flex-col gap-1 overflow-auto p-1.5">
          {devices.map((d) => (
            <button
              key={d.id}
              className="flex w-full items-center gap-2 rounded-[2px] border px-2 py-2 text-left transition-colors"
              style={{
                borderColor: d.id === curActiveId ? "var(--accent-strong)" : "transparent",
                background: d.id === curActiveId ? "color-mix(in srgb, var(--accent) 8%, transparent)" : "transparent",
              }}
              onClick={() => setActiveId(d.id)}
            >
              <span className="inline-flex shrink-0" style={{ color: "var(--accent)" }}>
                <DeviceIcon name={deviceIconName(d.kind) as any} size={14} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[12px]" style={{ color: "var(--text)" }}>{d.name}</span>
                <span className="tabnum text-[10px]" style={{ color: "var(--text-3)" }}>{d.ip}</span>
              </span>
              <span
                className="ml-auto h-1.5 w-1.5 rounded-full"
                style={{
                  background:
                    d.status === "online" ? "var(--accent)" : d.status === "warn" ? "#ffd28a" : "var(--text-4)",
                  boxShadow:
                    d.status === "online" ? "0 0 6px var(--accent)" : d.status === "warn" ? "0 0 6px #ffd28a" : "none",
                }}
              />
            </button>
          ))}
        </div>
        <div className="border-t px-3 py-2" style={{ borderColor: "var(--line-soft)" }}>
          <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--text-3)" }}>SSID</div>
          <div className="text-[12px]" style={{ color: "var(--accent)" }}>{networkSsid}</div>
        </div>
      </aside>

      {/* MAIN: файловая структура устройства */}
      <section className="flex min-h-0 min-w-0 flex-col">
        {!activeDevice ? (
          <div className="lock-view">
            <div className="text-[12px]" style={{ color: "var(--text-3)" }}>
              Выберите устройство для просмотра содержимого.
            </div>
          </div>
        ) : (
          <Browser device={activeDevice} path={curPath} setPath={setPath} nodes={currentNode} />
        )}
      </section>
    </div>
  )
}

function Browser({
  device, path, setPath, nodes,
}: {
  device: NetDevice
  path: string[]
  setPath: (p: string[]) => void
  nodes: FsNode[] | null
}) {
  const goUp = () => setPath(path.slice(0, -1))
  const goRoot = () => setPath([])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b px-2.5" style={{ borderColor: "var(--line-soft)" }}>
        <button className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-[2px] border" style={{ borderColor: "var(--line)", color: "var(--text-2)", background: "rgba(7,16,24,0.6)" }} onClick={goUp} disabled={path.length === 0} title="Назад">
          <DeviceIcon name="back" size={12} />
        </button>
        <button className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-[2px] border" style={{ borderColor: "var(--line)", color: "var(--text-2)", background: "rgba(7,16,24,0.6)" }} onClick={goRoot} title="В корень">
          <DeviceIcon name="home" size={12} />
        </button>
        <Breadcrumbs device={device} path={path} setPath={setPath} />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {nodes && nodes.length > 0 ? (
          nodes.map((node, i) => (
            <NodeRow
              key={`${node.kind}-${node.name}-${i}`}
              node={node}
              onOpen={() => {
                if (node.kind === "dir") setPath([...path, node.name])
              }}
            />
          ))
        ) : (
          <div className="px-4 py-4 text-[11px]" style={{ color: "var(--text-3)" }}>
            Папка пуста.
          </div>
        )}
      </div>

      <div className="flex h-7 shrink-0 items-center border-t px-2.5" style={{ borderColor: "var(--line-soft)" }}>
        <span className="text-[10px] tabnum" style={{ color: "var(--text-3)" }}>
          {device.os}
        </span>
        <span className="mx-2 text-[10px]" style={{ color: "var(--text-4)" }}>•</span>
        <span className="text-[10px] tabnum" style={{ color: "var(--text-3)" }}>
          {device.ip}
        </span>
        <span className="mx-2 text-[10px]" style={{ color: "var(--text-4)" }}>•</span>
        <span className="text-[10px] tabnum" style={{ color: "var(--text-2)" }}>
          {nodes?.length ?? 0} элементов
        </span>
      </div>
    </div>
  )
}

function Breadcrumbs({
  device, path, setPath,
}: {
  device: NetDevice
  path: string[]
  setPath: (p: string[]) => void
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 overflow-auto whitespace-nowrap">
      <button className="text-[11px]" onClick={() => setPath([])} style={{ color: "var(--accent)" }}>
        {device.name}
      </button>
      <span className="text-[10px]" style={{ color: "var(--text-4)" }}>/</span>
      {path.map((segment, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          <button
            className="text-[11px]"
            onClick={() => setPath(path.slice(0, idx + 1))}
            style={{ color: "var(--text-2)" }}
          >
            {segment}
          </button>
          {idx < path.length - 1 && <span className="text-[10px]" style={{ color: "var(--text-4)" }}>/</span>}
        </span>
      ))}
    </div>
  )
}

function NodeRow({ node, onOpen }: { node: FsNode; onOpen: () => void }) {
  if (node.kind === "dir") {
    return (
      <button className="fm-row is-dir" onClick={onOpen}>
        <span className="inline-flex" style={{ color: "var(--accent)" }}>
          <DeviceIcon name="folder" size={14} />
        </span>
        <span className="min-w-0 truncate" style={{ color: "var(--text)" }}>{node.name}</span>
        <span className="tabnum text-right text-[11px]" style={{ color: "var(--text-3)" }}>—</span>
        <span className="tabnum text-right text-[11px]" style={{ color: "var(--text-3)" }}>папка</span>
      </button>
    )
  }
  const enc = !!node.encrypted
  return (
    <div className={`fm-row is-file ${enc ? "is-enc" : ""}`}>
      <span className="inline-flex" style={{ color: "var(--accent)" }}>
        <DeviceIcon name={enc ? "file-lock" : "file"} size={14} />
      </span>
      <span className="min-w-0 truncate" style={{ color: "var(--text)" }}>
        {node.name}
        {enc && <span className="ml-1.5 rounded-[2px] border px-1 text-[9px]" style={{ borderColor: "rgba(255,210,138,0.45)", color: "#ffd28a" }}>enc</span>}
      </span>
      <span className="tabnum text-right text-[11px]" style={{ color: "var(--text-3)" }}>{node.size}</span>
      <span className="tabnum text-right text-[11px]" style={{ color: "var(--text-3)" }}>{node.date}</span>
    </div>
  )
}
