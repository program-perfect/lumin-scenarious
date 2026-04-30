"use client"

import { useEffect, useMemo, useState } from "react"
import { type FsNode, type NetDevice, deviceIconName } from "@/lib/devices-data"
import { DeviceIcon } from "./device-icon"

export function FileManager({ devices, networkSsid }: { devices: NetDevice[]; networkSsid: string }) {
  const [activeId, setActiveId] = useState<string | null>(devices[0]?.id ?? null)
  const [path, setPath] = useState<string[]>([])

  // При смене сети — сбрасываем активное устройство и путь
  useEffect(() => {
    setActiveId(devices[0]?.id ?? null)
    setPath([])
  }, [devices])

  // При смене устройства — обнуляем путь
  useEffect(() => {
    setPath([])
  }, [activeId])

  const activeDevice = devices.find((d) => d.id === activeId) ?? devices[0] ?? null

  const currentNode = useMemo<FsNode[] | null>(() => {
    if (!activeDevice) return null
    let nodes: FsNode[] = activeDevice.fs
    for (const segment of path) {
      const dir = nodes.find((n) => n.kind === "dir" && n.name === segment) as Extract<FsNode, { kind: "dir" }> | undefined
      if (!dir) return null
      nodes = dir.children
    }
    return nodes
  }, [activeDevice, path])

  if (!activeDevice) {
    return (
      <div className="lock-view">
        <div className="text-[12px]" style={{ color: "var(--text-3)" }}>
          В сети «{networkSsid}» нет устройств для просмотра.
        </div>
      </div>
    )
  }

  return (
    <div className="fm-root">
      {/* SIDEBAR: список устройств в сети */}
      <aside className="fm-sidebar">
        <div className="fm-sidebar-header">
          <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-3)" }}>
            Устройства
          </span>
          <span className="text-[10px] tabnum" style={{ color: "var(--accent)" }}>{devices.length}</span>
        </div>
        <div className="fm-sidebar-list">
          {devices.map((d) => (
            <button
              key={d.id}
              className={`fm-device ${d.id === activeId ? "is-active" : ""}`}
              onClick={() => setActiveId(d.id)}
            >
              <span className="fm-device-icon">
                <DeviceIcon name={deviceIconName(d.kind) as any} size={14} />
              </span>
              <span className="fm-device-body">
                <span className="fm-device-name">{d.name}</span>
                <span className="fm-device-meta tabnum">{d.ip}</span>
              </span>
              <span className={`fm-device-dot ${d.status === "online" ? "ok" : d.status === "warn" ? "warn" : "off"}`} />
            </button>
          ))}
        </div>
        <div className="fm-sidebar-footer">
          <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--text-3)" }}>SSID</div>
          <div className="text-[12px]" style={{ color: "var(--accent)" }}>{networkSsid}</div>
        </div>
      </aside>

      {/* MAIN: файловая структура устройства */}
      <section className="fm-main">
        <Browser device={activeDevice} path={path} setPath={setPath} nodes={currentNode} />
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
    <div className="fm-browser">
      <div className="fm-toolbar">
        <button className="fm-btn" onClick={goUp} disabled={path.length === 0} title="Назад">
          <DeviceIcon name="back" size={12} />
        </button>
        <button className="fm-btn" onClick={goRoot} title="В корень">
          <DeviceIcon name="home" size={12} />
        </button>
        <Breadcrumbs device={device} path={path} setPath={setPath} />
      </div>

      <div className="fm-list">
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

      <div className="fm-statusbar">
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
    <div className="fm-breadcrumbs">
      <button className="fm-crumb" onClick={() => setPath([])} style={{ color: "var(--accent)" }}>
        {device.name}
      </button>
      <span className="fm-crumb-sep">/</span>
      {path.map((segment, idx) => (
        <span key={idx} className="fm-crumb-row">
          <button
            className="fm-crumb"
            onClick={() => setPath(path.slice(0, idx + 1))}
          >
            {segment}
          </button>
          {idx < path.length - 1 && <span className="fm-crumb-sep">/</span>}
        </span>
      ))}
    </div>
  )
}

function NodeRow({ node, onOpen }: { node: FsNode; onOpen: () => void }) {
  if (node.kind === "dir") {
    return (
      <button className="fm-row is-dir" onClick={onOpen}>
        <span className="fm-row-icon">
          <DeviceIcon name="folder" size={14} />
        </span>
        <span className="fm-row-name">{node.name}</span>
        <span className="fm-row-size">—</span>
        <span className="fm-row-date">папка</span>
      </button>
    )
  }
  const enc = !!node.encrypted
  return (
    <div className={`fm-row is-file ${enc ? "is-enc" : ""}`}>
      <span className="fm-row-icon">
        <DeviceIcon name={enc ? "file-lock" : "file"} size={14} />
      </span>
      <span className="fm-row-name">
        {node.name}
        {enc && <span className="fm-enc">enc</span>}
      </span>
      <span className="fm-row-size tabnum">{node.size}</span>
      <span className="fm-row-date tabnum">{node.date}</span>
    </div>
  )
}
