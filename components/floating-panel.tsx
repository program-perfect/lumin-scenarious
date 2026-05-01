"use client"

import { useEffect, useRef, useState } from "react"
import { DeviceIcon } from "./device-icon"

type Pos = { x: number; y: number }
type Size = { w: number; h: number }

export function FloatingPanel({
  title,
  accentIcon = "wifi",
  initialPos,
  initialSize,
  onPosChange,
  onSizeChange,
  onClose,
  onDock,
  children,
}: {
  title: string
  accentIcon?: "wifi"
  initialPos: Pos | null
  initialSize: Size
  onPosChange: (p: Pos) => void
  onSizeChange: (s: Size) => void
  onClose: () => void
  onDock: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Если позиция не задана — центрируем на экране при первом монтировании
  const [pos, setPos] = useState<Pos>(() => {
    if (initialPos) return initialPos
    if (typeof window !== "undefined") {
      return {
        x: Math.max(20, window.innerWidth / 2 - initialSize.w / 2),
        y: Math.max(60, window.innerHeight / 2 - initialSize.h / 2),
      }
    }
    return { x: 80, y: 80 }
  })
  const [size, setSize] = useState<Size>(initialSize)

  // Сообщаем наверх об изменениях
  useEffect(() => { onPosChange(pos) }, [pos.x, pos.y])
  useEffect(() => { onSizeChange(size) }, [size.w, size.h])

  // Перетаскивание за заголовок
  const dragRef = useRef<{ dx: number; dy: number; on: boolean }>({ dx: 0, dy: 0, on: false })
  const onHeaderMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, on: true }
    e.preventDefault()
    const move = (ev: MouseEvent) => {
      if (!dragRef.current.on) return
      const nx = ev.clientX - dragRef.current.dx
      const ny = ev.clientY - dragRef.current.dy
      // не даём улететь за пределы окна
      const maxX = window.innerWidth - 40
      const maxY = window.innerHeight - 40
      setPos({ x: Math.max(-size.w + 80, Math.min(maxX, nx)), y: Math.max(0, Math.min(maxY, ny)) })
    }
    const up = () => {
      dragRef.current.on = false
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", up)
    }
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", up)
  }

  // Resize за нижний правый угол
  const resizeRef = useRef<{ on: boolean; sx: number; sy: number; sw: number; sh: number }>({ on: false, sx: 0, sy: 0, sw: 0, sh: 0 })
  const onResizeMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    resizeRef.current = { on: true, sx: e.clientX, sy: e.clientY, sw: size.w, sh: size.h }
    const move = (ev: MouseEvent) => {
      if (!resizeRef.current.on) return
      const nw = Math.max(280, resizeRef.current.sw + (ev.clientX - resizeRef.current.sx))
      const nh = Math.max(220, resizeRef.current.sh + (ev.clientY - resizeRef.current.sy))
      setSize({ w: nw, h: nh })
    }
    const up = () => {
      resizeRef.current.on = false
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", up)
    }
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", up)
  }

  return (
    <div
      ref={ref}
      className="float-panel"
      style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
      role="dialog"
      aria-label={title}
    >
      <div className="float-panel-header" onMouseDown={onHeaderMouseDown}>
        <span style={{ color: "var(--accent)" }}>
          <DragHandleIcon />
        </span>
        <span className="float-panel-title">{title}</span>
        <span className="float-panel-actions">
          <button
            className="float-panel-act"
            onClick={onDock}
            title="Прикрепить к панели"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* dock icon: квадрат со стрелкой внутрь */}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="4" width="16" height="16" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8 12l4 4 4-4M12 6v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <button
            className="float-panel-act"
            onClick={onClose}
            title="Отключить и закрыть"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </span>
      </div>
      <div className="float-panel-body">{children}</div>
      <div className="float-panel-resize-handle" onMouseDown={onResizeMouseDown} />
    </div>
  )
}

function DragHandleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
      <circle cx="9" cy="6" r="1.2" fill="currentColor" />
      <circle cx="15" cy="6" r="1.2" fill="currentColor" />
      <circle cx="9" cy="12" r="1.2" fill="currentColor" />
      <circle cx="15" cy="12" r="1.2" fill="currentColor" />
      <circle cx="9" cy="18" r="1.2" fill="currentColor" />
      <circle cx="15" cy="18" r="1.2" fill="currentColor" />
    </svg>
  )
}
