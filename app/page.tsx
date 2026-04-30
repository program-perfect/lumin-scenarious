"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

// =====================================================================
// СЕТЕВОЙ АНАЛИЗАТОР // ДОСТУП — экранный реквизит для сериала.
// БЕЗОПАСНАЯ программа-болванка. Никаких реальных сетевых вызовов,
// сканирований, brute force или взлома. Все данные — фикция.
// Один файл, без alias-импортов, готов к Tauri/Vite/Next.js.
// =====================================================================

// ───────── ТИПЫ ─────────
type Section = "Сети" | "Подбор" | "Файлы" | "Устройства" | "Журнал" | "Настройки"

type Lang = "ru" | "en"

type ToastPos = "tl" | "tr" | "bl" | "br"

type PanelId = "nav" | "files" | "main" | "cracker" | "connection" | "actions"

type PanelState = "visible" | "hidden"

type CrackState = "idle" | "running" | "paused" | "done" | "stopped"

type Network = {
  id: string
  ssid: string
  bssid: string
  channel: number
  band: "2.4 ГГц" | "5 ГГц"
  encryption: "WPA2-PSK / AES" | "WPA3-PSK / SAE" | "WPA / TKIP" | "OPEN"
  signal: number // dBm
  vendor: string
  mask: string
  gateway: string
  dns: string
  password: string
  hidden?: boolean
}

type Device = {
  id: number
  name: string
  type: string
  ip: string
  status: "Онлайн" | "Офлайн"
  up: string
  down: string
  tag?: string
  tagTone?: "warn" | "danger"
  icon:
    | "router" | "pc" | "laptop" | "phone" | "tablet" | "headphones" | "speaker"
    | "smart" | "tv" | "printer" | "nas" | "iot" | "cam" | "linux" | "server"
    | "rec" | "console"
}

// ───────── ДАННЫЕ ─────────
const DEVICES: Device[] = [
  { id: 1, name: "Роутер / Шлюз", type: "Маршрутизатор", ip: "192.168.1.1", status: "Онлайн", up: "↑ 3.1 Мбит/с", down: "↓ 1.2 Мбит/с", icon: "router" },
  { id: 2, name: "ПК-01", type: "Компьютер (Windows)", ip: "192.168.1.10", status: "Онлайн", up: "↑ 0.6 Мбит/с", down: "↓ 0.3 Мбит/с", icon: "pc" },
  { id: 3, name: "MacBook-Pro", type: "Ноутбук (macOS)", ip: "192.168.1.11", status: "Онлайн", up: "↑ 1.4 Мбит/с", down: "↓ 0.8 Мбит/с", icon: "laptop" },
  { id: 4, name: "Ноутбук-GUEST", type: "Ноутбук (Windows)", ip: "192.168.1.12", status: "Онлайн", up: "↑ 0.2 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "laptop" },
  { id: 5, name: "iPhone / Иван", type: "Смартфон (iOS)", ip: "192.168.1.13", status: "Онлайн", up: "↑ 0.7 Мбит/с", down: "↓ 0.4 Мбит/с", icon: "phone" },
  { id: 6, name: "iPhone / Ольга", type: "Смартфон (iOS)", ip: "192.168.1.14", status: "Онлайн", up: "↑ 0.3 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "phone" },
  { id: 7, name: "Pixel 7", type: "Смартфон (Android)", ip: "192.168.1.15", status: "Онлайн", up: "↑ 0.2 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "phone" },
  { id: 8, name: "iPad / Дом", type: "Планшет", ip: "192.168.1.16", status: "Онлайн", up: "↑ 0.4 Мбит/с", down: "↓ 0.2 Мбит/с", icon: "tablet" },
  { id: 9, name: "AirPods Pro / Иван", type: "Наушники", ip: "192.168.1.20", status: "Онлайн", up: "—", down: "—", icon: "headphones" },
  { id: 10, name: "AirPods / Ольга", type: "Наушники", ip: "192.168.1.21", status: "Онлайн", up: "—", down: "—", icon: "headphones" },
  { id: 11, name: "Колонка JBL Flip 5", type: "Динамик", ip: "192.168.1.22", status: "Онлайн", up: "↑ 0.1 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "speaker" },
  { id: 12, name: "Яндекс Станция", type: "Умная колонка", ip: "192.168.1.23", status: "Онлайн", up: "↑ 0.2 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "smart" },
  { id: 13, name: "Smart TV / Гостиная", type: "Телевизор", ip: "192.168.1.24", status: "Онлайн", up: "↑ 1.8 Мбит/с", down: "↓ 0.9 Мбит/с", icon: "tv" },
  { id: 14, name: "Принтер HP LaserJet", type: "Принтер", ip: "192.168.1.25", status: "Онлайн", up: "—", down: "—", icon: "printer" },
  { id: 15, name: "NAS / Дом", type: "Сетевое хранилище", ip: "192.168.1.26", status: "Онлайн", up: "↑ 0.5 Мбит/с", down: "↓ 0.2 Мбит/с", icon: "nas" },
  { id: 16, name: "Робот-пылесос", type: "IoT устройство", ip: "192.168.1.30", status: "Онлайн", up: "↑ 0.1 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "iot" },
  { id: 17, name: "IP-камера / Вход", type: "Камера наблюдения", ip: "192.168.1.31", status: "Онлайн", up: "↑ 1.6 Мбит/с", down: "↓ 0.4 Мбит/с", icon: "cam", tag: "подозрительно", tagTone: "warn" },
  { id: 18, name: "IP-камера / Двор", type: "Камера наблюдения", ip: "192.168.1.32", status: "Онлайн", up: "↑ 1.7 Мбит/с", down: "↓ 0.4 Мбит/с", icon: "cam" },
  { id: 19, name: "Дверной звонок", type: "IoT устройство", ip: "192.168.1.33", status: "Онлайн", up: "↑ 0.1 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "iot" },
  { id: 20, name: "Рабочая станция-03", type: "Компьютер (Linux)", ip: "192.168.1.41", status: "Онлайн", up: "↑ 0.3 Мбит/с", down: "↓ 0.2 Мбит/с", icon: "linux", tag: "комната без окон", tagTone: "danger" },
  { id: 21, name: "ARCHIVE-SRV", type: "Сервер", ip: "192.168.1.42", status: "Онлайн", up: "↑ 0.4 Мбит/с", down: "↓ 0.2 Мбит/с", icon: "server" },
  { id: 22, name: "CAM-RECORDER", type: "Видеорегистратор", ip: "192.168.1.43", status: "Онлайн", up: "↑ 2.4 Мбит/с", down: "↓ 0.3 Мбит/с", icon: "rec", tag: "скрытый узел", tagTone: "danger" },
  { id: 23, name: "Xbox Series S", type: "Игровая консоль", ip: "192.168.1.50", status: "Онлайн", up: "↑ 1.1 Мбит/с", down: "↓ 0.7 Мбит/с", icon: "console" },
  { id: 24, name: "PlayStation 5", type: "Игровая консоль", ip: "192.168.1.51", status: "Онлайн", up: "↑ 0.9 Мбит/с", down: "↓ 0.6 Мбит/с", icon: "console" },
  { id: 25, name: "Switch (Nintendo)", type: "Игровая консоль", ip: "192.168.1.52", status: "Онлайн", up: "↑ 0.3 Мбит/с", down: "↓ 0.1 Мбит/с", icon: "console" },
  { id: 26, name: "Термостат Nest", type: "IoT устройство", ip: "192.168.1.60", status: "Онлайн", up: "—", down: "—", icon: "iot" },
  { id: 27, name: "Лампа Hue / Спальня", type: "IoT устройство", ip: "192.168.1.61", status: "Онлайн", up: "—", down: "—", icon: "iot" },
  { id: 28, name: "Будильник / Кухня", type: "IoT устройство", ip: "192.168.1.62", status: "Онлайн", up: "—", down: "—", icon: "iot" },
]

const FILES = [
  { label: "/storage/emulated/0/DCIM", root: true },
  { label: "Camera", indent: 1 },
  { label: "2026-05-01", indent: 2 },
  { label: "2026-05-02", indent: 2 },
  { label: "Screenshots", indent: 1 },
  { label: "Download", indent: 1 },
  { label: "Messenger", indent: 1 },
  { label: "WhatsApp Images", indent: 1 },
  { label: "Telegram", indent: 1 },
  { label: "Устройства", indent: 1 },
]

// Дефолтные сети для реквизита
const DEFAULT_NETWORKS: Network[] = [
  { id: "home", ssid: "Home_Network", bssid: "4C:5E:0C:12:7A:9B", channel: 11, band: "2.4 ГГц", encryption: "WPA2-PSK / AES", signal: -57, vendor: "TP-Link Technologies", mask: "255.255.255.0", gateway: "192.168.1.1", dns: "192.168.1.1, 8.8.8.8", password: "qwerty_2024!" },
  { id: "danilov", ssid: "DANILOV-WIFI", bssid: "A8:23:FE:09:5C:D1", channel: 6, band: "2.4 ГГц", encryption: "WPA2-PSK / AES", signal: -64, vendor: "ASUSTek Computer", mask: "255.255.255.0", gateway: "192.168.0.1", dns: "192.168.0.1, 1.1.1.1", password: "danilov_pro07" },
  { id: "neighbor", ssid: "Neighbor_2.4", bssid: "F0:9F:C2:3E:11:4B", channel: 1, band: "2.4 ГГц", encryption: "WPA / TKIP", signal: -71, vendor: "Ubiquiti Networks", mask: "255.255.255.0", gateway: "192.168.2.1", dns: "192.168.2.1", password: "summer2023" },
  { id: "tplink5", ssid: "TP-LINK_5G", bssid: "B0:4E:26:7A:9F:01", channel: 36, band: "5 ГГц", encryption: "WPA2-PSK / AES", signal: -48, vendor: "TP-Link Technologies", mask: "255.255.255.0", gateway: "192.168.1.1", dns: "192.168.1.1, 8.8.4.4", password: "tplink_admin12" },
  { id: "cafe", ssid: "Public_Cafe", bssid: "00:1A:2B:3C:4D:5E", channel: 11, band: "2.4 ГГц", encryption: "OPEN", signal: -82, vendor: "Mikrotik", mask: "255.255.255.0", gateway: "10.0.0.1", dns: "10.0.0.1, 8.8.8.8", password: "" },
  { id: "iot", ssid: "DOM-IOT-MESH", bssid: "AC:84:C6:55:11:F2", channel: 9, band: "2.4 ГГц", encryption: "WPA2-PSK / AES", signal: -76, vendor: "Xiaomi", mask: "255.255.255.0", gateway: "192.168.31.1", dns: "192.168.31.1", password: "iot_home2025" },
  { id: "hidden", ssid: "<скрытая сеть>", bssid: "DE:AD:BE:EF:00:11", channel: 11, band: "2.4 ГГц", encryption: "WPA3-PSK / SAE", signal: -69, vendor: "Неизвестно", mask: "255.255.255.0", gateway: "10.10.10.1", dns: "10.10.10.1", password: "secret_room_03", hidden: true },
]

// Палитра акцентов
const ACCENTS = [
  { id: "neon-green", name: "Неон зелёный", value: "#3cff9a" },
  { id: "cyan", name: "Кибер-голубой", value: "#5bd4ff" },
  { id: "amber", name: "Янтарь", value: "#ffb547" },
  { id: "magenta", name: "Магента", value: "#ff5cae" },
  { id: "red", name: "Алый", value: "#ff6363" },
  { id: "ice", name: "Ледяной", value: "#a8c5ff" },
] as const

// ───────── ЛОКАЛИ ─────────
const I18N: Record<Lang, Record<string, string>> = {
  ru: {
    title: "СЕТЕВОЙ АНАЛИЗАТОР // ДОСТУП",
    subtitle: "v2.7.1 / prop build",
    signal: "СИГНАЛ",
    channel: "КАНАЛ",
    time: "ВРЕМЯ",
    uptime: "АПТАЙМ",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "СЕТЕВАЯ АКТИВНОСТЬ",
    settings: "НАСТРОЙКИ",
    devices: "Устройства",
    networks: "Сети",
    crack: "Подбор",
    photos: "Файлы",
    journal: "Журнал",
    appSettings: "Настройки",
    fileMgr: "ФАЙЛОВЫЙ МЕНЕДЖЕР",
    devicesInNet: "УСТРОЙСТВА В СЕТИ",
    waiting: "ОЖИДАНИЕ",
    connected: "ПОДКЛЮЧЕНО",
    cracker: "ПОДБОР ПАРОЛЯ",
    quickActions: "БЫСТРЫЕ ДЕЙСТВИЯ",
    currentConn: "ТЕКУЩЕЕ СОЕДИНЕНИЕ",
    showConnect: "Показать окно подключения",
    openDevices: "Открыть «Устройства»",
    propSettings: "Настройки реквизита",
    cancel: "Отмена",
    connect: "Подключиться",
    matchTitle: "Совпадение паролей.",
    matchSub: "Подключиться к сети?",
    status: "СТАТУС",
    packets: "ПАКЕТОВ",
    errors: "ОШИБОК",
    folder: "ПАПКА",
    network: "СЕТЬ",
    netConnected: "СЕТЬ ПОДКЛЮЧЕНА",
    found: "Найдено: 28",
  },
  en: {
    title: "NETWORK ANALYZER // ACCESS",
    subtitle: "v2.7.1 / prop build",
    signal: "SIGNAL",
    channel: "CH",
    time: "TIME",
    uptime: "UPTIME",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "NETWORK ACTIVITY",
    settings: "SETTINGS",
    devices: "Devices",
    networks: "Networks",
    crack: "Crack",
    photos: "Files",
    journal: "Journal",
    appSettings: "Settings",
    fileMgr: "FILE MANAGER",
    devicesInNet: "DEVICES ON NETWORK",
    waiting: "STANDBY",
    connected: "CONNECTED",
    cracker: "PASSWORD CRACK",
    quickActions: "QUICK ACTIONS",
    currentConn: "CURRENT LINK",
    showConnect: "Show connect dialog",
    openDevices: "Open Devices",
    propSettings: "Prop settings",
    cancel: "Cancel",
    connect: "Connect",
    matchTitle: "Password match.",
    matchSub: "Connect to the network?",
    status: "STATUS",
    packets: "PACKETS",
    errors: "ERRORS",
    folder: "FOLDER",
    network: "NETWORK",
    netConnected: "NETWORK LINK ESTABLISHED",
    found: "Found: 28",
  },
}

// ───────── УТИЛИТЫ ─────────
const POOL_BASE = [
  "qwerty", "admin", "root", "guest", "password", "letmein", "iloveyou",
  "ivan", "olga", "danilov", "yulia", "home", "wifi", "family", "moscow",
  "starwars", "monkey", "dragon", "shadow", "master", "summer", "winter",
  "october", "alpha", "beta", "test", "secret", "private", "wireless",
  "router", "linksys", "tplink", "asus", "mikrotik", "ubiquiti",
]
const POOL_SUFFIX = ["", "1", "12", "123", "1234", "_", "!", "?", "_2024", "_2025", "2024", "2025", "007", "_pro", "_home", "_admin", "*", "#", "_dom", "@"]

function randomCandidate(seedNet?: string): string {
  const a = POOL_BASE[Math.floor(Math.random() * POOL_BASE.length)]
  const b = POOL_SUFFIX[Math.floor(Math.random() * POOL_SUFFIX.length)]
  const useNet = seedNet && Math.random() < 0.18 ? seedNet.toLowerCase().replace(/[^a-z0-9_]/g, "") : null
  if (useNet) return useNet + b
  if (Math.random() < 0.18) {
    const n = Math.floor(Math.random() * 9000 + 1000).toString()
    return a + n
  }
  if (Math.random() < 0.5) return a + b
  const c = POOL_BASE[Math.floor(Math.random() * POOL_BASE.length)]
  return a + b + c
}

function fakeHash(seed: number): string {
  const HEX = "0123456789ABCDEF"
  let s = ""
  let x = (seed * 2654435761) >>> 0
  for (let i = 0; i < 8; i++) {
    x = ((x ^ (x << 13)) >>> 0) ^ ((x >>> 17) >>> 0) ^ ((x << 5) >>> 0)
    s += HEX[(x >>> (i * 3)) & 0xf]
  }
  return s
}

function pad(n: number) {
  return n.toString().padStart(2, "0")
}

function nowStamp(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// ───────── ИКОНКИ (inline svg) ─────────
function Icon({ name, size = 14, className = "" }: { name: Device["icon"] | "wifi" | "menu" | "search" | "lock" | "camera" | "monitor" | "doc" | "gear" | "folder" | "chip" | "x" | "min" | "max" | "drag" | "play" | "pause" | "stop" | "fast"; size?: number; className?: string }) {
  const s = size
  const stroke = "currentColor"
  const sw = 1.4
  switch (name) {
    case "wifi":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}>
          <path d="M2 8.5C8 3.5 16 3.5 22 8.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d="M5 12C9 8.5 15 8.5 19 12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d="M8 15.5C10 13.5 14 13.5 16 15.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <circle cx="12" cy="19" r="1.4" fill={stroke} />
        </svg>
      )
    case "menu": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M4 6h16M4 12h16M4 18h16" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "search": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><circle cx="11" cy="11" r="6.5" stroke={stroke} strokeWidth={sw} /><path d="M16 16l4 4" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "lock": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="5" y="11" width="14" height="9" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M8 11V8a4 4 0 1 1 8 0v3" stroke={stroke} strokeWidth={sw} /></svg>)
    case "camera": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="7" width="18" height="13" rx="2" stroke={stroke} strokeWidth={sw} /><path d="M8 7l2-3h4l2 3" stroke={stroke} strokeWidth={sw} /><circle cx="12" cy="14" r="3.5" stroke={stroke} strokeWidth={sw} /></svg>)
    case "monitor": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="4" width="18" height="13" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M8 21h8M12 17v4" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "doc": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M6 3h9l4 4v14H6z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" /><path d="M14 3v5h5" stroke={stroke} strokeWidth={sw} /></svg>)
    case "gear": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="3" stroke={stroke} strokeWidth={sw} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06A2 2 0 1 1 4.21 16.96l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9 1.65 1.65 0 0 0 4.27 7.18l-.06-.06A2 2 0 1 1 7.04 4.29l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09c0 .65.39 1.24 1 1.51.61.27 1.32.13 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9c.27.61.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.65 0-1.24.39-1.51 1z" stroke={stroke} strokeWidth={sw} /></svg>)
    case "folder": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2.5h9A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" stroke={stroke} strokeWidth={sw} /></svg>)
    case "chip": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="6" y="6" width="12" height="12" rx="1" stroke={stroke} strokeWidth={sw} /><path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" stroke={stroke} strokeWidth={sw} /></svg>)
    case "x": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M5 5l14 14M19 5L5 19" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" /></svg>)
    case "min": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M5 12h14" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" /></svg>)
    case "max": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M5 9V5h4M19 9V5h-4M5 15v4h4M19 15v4h-4" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" /></svg>)
    case "drag": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><circle cx="9" cy="6" r="1.2" fill={stroke} /><circle cx="15" cy="6" r="1.2" fill={stroke} /><circle cx="9" cy="12" r="1.2" fill={stroke} /><circle cx="15" cy="12" r="1.2" fill={stroke} /><circle cx="9" cy="18" r="1.2" fill={stroke} /><circle cx="15" cy="18" r="1.2" fill={stroke} /></svg>)
    case "play": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M7 5l12 7-12 7z" /></svg>)
    case "pause": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={className}><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>)
    case "stop": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={className}><rect x="6" y="6" width="12" height="12" /></svg>)
    case "fast": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M4 5l9 7-9 7z" /><path d="M13 5l9 7-9 7z" /></svg>)
    case "router": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="14" width="18" height="6" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M7 17h.01M10 17h.01M13 17h2" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" /><path d="M7 11a5 5 0 0 1 10 0M9.5 11a2.5 2.5 0 0 1 5 0M12 4v3" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "pc": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="4" y="4" width="16" height="11" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M9 19h6M12 15v4" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "laptop": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="5" y="5" width="14" height="9" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M3 18h18" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "phone": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="7" y="3" width="10" height="18" rx="2" stroke={stroke} strokeWidth={sw} /><path d="M11 18h2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "tablet": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="5" y="3" width="14" height="18" rx="2" stroke={stroke} strokeWidth={sw} /><path d="M11 18h2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "headphones": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M4 14a8 8 0 0 1 16 0" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /><rect x="3" y="14" width="4" height="6" rx="1" stroke={stroke} strokeWidth={sw} /><rect x="17" y="14" width="4" height="6" rx="1" stroke={stroke} strokeWidth={sw} /></svg>)
    case "speaker": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="6" y="3" width="12" height="18" rx="1.5" stroke={stroke} strokeWidth={sw} /><circle cx="12" cy="9" r="1.4" stroke={stroke} strokeWidth={sw} /><circle cx="12" cy="15" r="2.4" stroke={stroke} strokeWidth={sw} /></svg>)
    case "smart": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth={sw} /><circle cx="12" cy="12" r="3" stroke={stroke} strokeWidth={sw} /></svg>)
    case "tv": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="5" width="18" height="12" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M9 21h6" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "printer": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M7 9V4h10v5" stroke={stroke} strokeWidth={sw} /><rect x="4" y="9" width="16" height="8" rx="1" stroke={stroke} strokeWidth={sw} /><rect x="7" y="14" width="10" height="6" stroke={stroke} strokeWidth={sw} /></svg>)
    case "nas": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="4" y="4" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} /><rect x="4" y="14" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} /><circle cx="8" cy="7" r="0.7" fill={stroke} /><circle cx="8" cy="17" r="0.7" fill={stroke} /></svg>)
    case "iot": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="3" stroke={stroke} strokeWidth={sw} /><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "cam": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="7" width="13" height="10" rx="1.5" stroke={stroke} strokeWidth={sw} /><path d="M16 10l5-3v10l-5-3z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" /></svg>)
    case "linux": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><path d="M9 4c-1 2 0 4 0 6s-3 4-3 8 3 4 6 4 6 0 6-4-3-6-3-8 1-4 0-6c-1-1-5-1-6 0z" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" /></svg>)
    case "server": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="4" y="4" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} /><rect x="4" y="14" width="16" height="6" rx="1" stroke={stroke} strokeWidth={sw} /><circle cx="17" cy="7" r="0.8" fill={stroke} /><circle cx="17" cy="17" r="0.8" fill={stroke} /></svg>)
    case "rec": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="3" y="6" width="18" height="12" rx="1.5" stroke={stroke} strokeWidth={sw} /><circle cx="9" cy="12" r="2" stroke={stroke} strokeWidth={sw} /><path d="M14 12h5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    case "console": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" className={className}><rect x="2" y="8" width="20" height="9" rx="3" stroke={stroke} strokeWidth={sw} /><circle cx="17" cy="12.5" r="1" fill={stroke} /><circle cx="14" cy="12.5" r="1" fill={stroke} /><path d="M6 11v3M4.5 12.5h3" stroke={stroke} strokeWidth={sw} strokeLinecap="round" /></svg>)
    default: return null
  }
}

// ───────── TAURI / NOTIFICATIONS ─────────
async function tauriNotify(title: string, body: string): Promise<"tauri" | "web" | "none"> {
  if (typeof window === "undefined") return "none"
  const w = window as any
  // Tauri v2: window.__TAURI_INTERNALS__.invoke
  const invoke = w.__TAURI_INTERNALS__?.invoke || w.__TAURI__?.invoke
  if (invoke) {
    try {
      // Сначала плагин notification
      try {
        await invoke("plugin:notification|notify", { options: { title, body, sound: "default" } })
        return "tauri"
      } catch {}
      // Дополнительно — кастомный invoke handler "show_notification"
      try {
        await invoke("show_notification", { title, body })
        return "tauri"
      } catch {}
    } catch {}
  }
  // Динамический импорт @tauri-apps/api/notification (если установлен)
  try {
    // @ts-ignore — модуль может отсутствовать в Web-сборке
    const mod = await import(/* webpackIgnore: true */ "@tauri-apps/api/notification").catch(() => null as any)
    if (mod) {
      const granted = (await mod.isPermissionGranted?.()) || (await mod.requestPermission?.()) === "granted"
      if (granted) {
        mod.sendNotification({ title, body })
        return "tauri"
      }
    }
  } catch {}
  // Web Notifications fallback
  if ("Notification" in w) {
    try {
      let perm = w.Notification.permission as NotificationPermission
      if (perm === "default") perm = await w.Notification.requestPermission()
      if (perm === "granted") {
        new w.Notification(title, { body, silent: false })
        return "web"
      }
    } catch {}
  }
  return "none"
}

let _audioCtx: AudioContext | null = null
function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext
  if (!Ctor) return null
  if (!_audioCtx) _audioCtx = new Ctor()
  if (_audioCtx && _audioCtx.state === "suspended") _audioCtx.resume().catch(() => {})
  return _audioCtx
}

function playBeep() {
  const ctx = getAudioCtx()
  if (!ctx) return
  const t0 = ctx.currentTime
  const tone = (freq: number, start: number, dur: number, gain = 0.18) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = "square"
    osc.frequency.setValueAtTime(freq, t0 + start)
    g.gain.setValueAtTime(0, t0 + start)
    g.gain.linearRampToValueAtTime(gain, t0 + start + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur)
    osc.connect(g).connect(ctx.destination)
    osc.start(t0 + start)
    osc.stop(t0 + start + dur + 0.02)
  }
  tone(880, 0, 0.16)
  tone(1320, 0.18, 0.22, 0.16)
}

// ───────── ОСНОВНОЙ КОМПОНЕНТ ─────────
export default function App() {
  // Часы / метрики
  const [now, setNow] = useState<Date | null>(null)
  const [cpu, setCpu] = useState(18)
  const [ram, setRam] = useState(142)
  const [ramMax, setRamMax] = useState(1024) // МБ — настраиваемый максимум
  const [packets, setPackets] = useState(12_781_352)
  const [chartData, setChartData] = useState<number[]>(() => Array.from({ length: 56 }, (_, i) => 14 + Math.sin(i / 3) * 4 + ((i * 13) % 7)))
  // Динамические значения uplink/downlink в шапке
  const [linkUp, setLinkUp] = useState(8.6)
  const [linkDown, setLinkDown] = useState(1.3)

  // Язык / акцент
  const [lang, setLang] = useState<Lang>("ru")
  const [accent, setAccent] = useState<string>(ACCENTS[0].value)
  const t = I18N[lang]

  // Сети
  const [networks, setNetworks] = useState<Network[]>(DEFAULT_NETWORKS)
  const [selectedNetId, setSelectedNetId] = useState<string>("home")
  const selectedNet = useMemo(
    () => networks.find((n) => n.id === selectedNetId) || networks[0],
    [networks, selectedNetId],
  )

  // Раздел
  const [section, setSection] = useState<Section>("Устройства")

  // Поп-ап и подключение
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupAnimMs, setPopupAnimMs] = useState(280)
  const [popupOnStart, setPopupOnStart] = useState(false) // по умолчанию открывать ТОЛЬКО после подбора
  const [waitForCrack, setWaitForCrack] = useState(true)
  const [connected, setConnected] = useState(false)
  const [connInfoOpen, setConnInfoOpen] = useState(false)
  const [connNetId, setConnNetId] = useState<string | null>(null)
  // Доступ к разделу "Файлы" открывается только после подбора пароля
  const [filesUnlocked, setFilesUnlocked] = useState(false)
  const [filesNotifyDot, setFilesNotifyDot] = useState(false)

  // Тоасты
  const [toastPos, setToastPos] = useState<ToastPos>("br")
  const [toastDuration, setToastDuration] = useState(2600)
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const toastIdRef = useRef(1)
  const pushToast = useCallback((text: string) => {
    const id = toastIdRef.current++
    setToasts((cur) => [...cur, { id, text }])
    setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), toastDuration)
  }, [toastDuration])

  // Тайминги интерактива
  const [hoverMs, setHoverMs] = useState(160)
  const [bootDelayMs, setBootDelayMs] = useState(1100)
  // Подбор пароля
  const [scanRate, setScanRate] = useState(120) // п/с в ленте
  const [crackDurationMs, setCrackDurationMs] = useState(8000)
  const [crackState, setCrackState] = useState<CrackState>("idle")
  const [attempts, setAttempts] = useState(0)
  const [crackLines, setCrackLines] = useState<string[]>(() => buildIntroLines(DEFAULT_NETWORKS[0]))
  const crackStartRef = useRef<number>(0)
  const crackElapsedRef = useRef<number>(0) // сколько уже накоплено времени до текущей паузы
  const crackTickRef = useRef<number | null>(null)
  const crackFinalizeRef = useRef<number | null>(null)

  // Папка реквизита
  const [folder, setFolder] = useState("C:\\Users\\Public\\Documents")

  // ───── Layout панелей ─────
  const [panelStates, setPanelStates] = useState<Record<PanelId, PanelState>>({
    nav: "visible",
    files: "visible",
    main: "visible",
    cracker: "visible",
    connection: "visible",
    actions: "hidden", // по умолчанию скрыта
  })
  const [maximizedId, setMaximizedId] = useState<PanelId | null>(null)
  const [cols, setCols] = useState<PanelId[][]>([
    ["nav", "files"],
    ["main"],
    ["cracker", "connection", "actions"],
  ])
  const [draggingPanel, setDraggingPanel] = useState<PanelId | null>(null)
  const [dropTarget, setDropTarget] = useState<{ col: number; index: number } | null>(null)

  // Drawer настроек
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<"general" | "accent" | "network" | "popup" | "notify" | "timings">("general")

  // ───── загрузка из localStorage ─────
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = window.localStorage.getItem("prop_v2_state")
      if (!raw) return
      const o = JSON.parse(raw)
      if (typeof o.lang === "string") setLang(o.lang)
      if (typeof o.accent === "string") setAccent(o.accent)
      if (Array.isArray(o.networks)) setNetworks(o.networks)
      if (typeof o.selectedNetId === "string") setSelectedNetId(o.selectedNetId)
      if (typeof o.popupAnimMs === "number") setPopupAnimMs(o.popupAnimMs)
      if (typeof o.popupOnStart === "boolean") setPopupOnStart(o.popupOnStart)
      if (typeof o.waitForCrack === "boolean") setWaitForCrack(o.waitForCrack)
      if (typeof o.toastPos === "string") setToastPos(o.toastPos)
      if (typeof o.toastDuration === "number") setToastDuration(o.toastDuration)
      if (typeof o.hoverMs === "number") setHoverMs(o.hoverMs)
      if (typeof o.bootDelayMs === "number") setBootDelayMs(o.bootDelayMs)
      if (typeof o.scanRate === "number") setScanRate(o.scanRate)
      if (typeof o.crackDurationMs === "number") setCrackDurationMs(o.crackDurationMs)
      if (typeof o.ramMax === "number") setRamMax(o.ramMax)
      if (typeof o.filesUnlocked === "boolean") setFilesUnlocked(o.filesUnlocked)
      if (o.panelStates) setPanelStates({ ...{ nav: "visible", files: "visible", main: "visible", cracker: "visible", connection: "visible", actions: "hidden" }, ...o.panelStates })
      if (Array.isArray(o.cols)) setCols(o.cols)
      if (typeof o.folder === "string") setFolder(o.folder)
    } catch {}
  }, [])

  // сохранение
  useEffect(() => {
    if (typeof window === "undefined") return
    const blob = {
      lang, accent, networks, selectedNetId,
      popupAnimMs, popupOnStart, waitForCrack,
      toastPos, toastDuration, hoverMs, bootDelayMs,
      scanRate, crackDurationMs, ramMax, filesUnlocked,
      panelStates, cols, folder,
    }
    try { window.localStorage.setItem("prop_v2_state", JSON.stringify(blob)) } catch {}
  }, [lang, accent, networks, selectedNetId, popupAnimMs, popupOnStart, waitForCrack, toastPos, toastDuration, hoverMs, bootDelayMs, scanRate, crackDurationMs, ramMax, filesUnlocked, panelStates, cols, folder])

  // CSS-переменные для акцента и интерактивности
  useEffect(() => {
    if (typeof document === "undefined") return
    const root = document.documentElement
    root.style.setProperty("--accent", accent)
    const rgb = hexToRgb(accent)
    if (rgb) {
      root.style.setProperty("--accent-rgb", `${rgb.r}, ${rgb.g}, ${rgb.b}`)
      root.style.setProperty("--accent-soft", `rgba(${rgb.r},${rgb.g},${rgb.b},0.06)`)
      root.style.setProperty("--accent-strong", `rgba(${rgb.r},${rgb.g},${rgb.b},0.55)`)
    }
    root.style.setProperty("--hover-ms", `${hoverMs}ms`)
  }, [accent, hoverMs])

  // popup при старте — только если включено в настройках
  useEffect(() => {
    if (!popupOnStart) return
    const tm = setTimeout(() => setPopupOpen(true), bootDelayMs)
    return () => clearTimeout(tm)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // часы
  useEffect(() => {
    setNow(new Date())
    const tm = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(tm)
  }, [])

  // CPU/RAM/пакеты — реалистичная динамика, зависит от состояния подбора
  useEffect(() => {
    const baseRam = 138
    const tm = setInterval(() => {
      const isWorking = crackState === "running"
      const isCooling = crackState === "paused" || crackState === "done" || crackState === "stopped"
      // CPU: idle 14-22%, при подборе ползёт к 65-95%, в паузе/после — 30-48%
      const cpuTarget = isWorking
        ? 60 + Math.random() * 32
        : isCooling
        ? 30 + Math.random() * 18
        : 14 + Math.random() * 8
      // RAM: idle ~140МБ, при подборе ползёт к ramMax (60..95%), после — ниже
      const ramTarget = isWorking
        ? Math.round(baseRam + (ramMax - baseRam) * (0.6 + Math.random() * 0.35))
        : isCooling
        ? Math.round(baseRam + (ramMax - baseRam) * (0.20 + Math.random() * 0.18))
        : baseRam + Math.round(Math.random() * 16)
      setCpu((v) => Math.max(8, Math.min(99, Math.round(v + (cpuTarget - v) * 0.32 + (Math.random() - 0.5) * 4))))
      setRam((v) => Math.max(120, Math.min(ramMax, Math.round(v + (ramTarget - v) * 0.28 + (Math.random() - 0.5) * 8))))
      const inc = isWorking ? Math.floor(Math.random() * 1800 + 600) : Math.floor(Math.random() * 240 + 80)
      setPackets((v) => v + inc)
    }, 900)
    return () => clearInterval(tm)
  }, [crackState, ramMax])

  // График сетевой активности + динамика uplink/downlink в шапке
  useEffect(() => {
    const tm = setInterval(() => {
      setChartData((arr) => {
        const next = arr.slice(1)
        const last = arr[arr.length - 1] ?? 14
        const isWorking = crackState === "running"
        const noise = (Math.random() - 0.5) * (isWorking ? 18 : 5)
        const baseFloor = selectedNet.noiseFloor ?? 10
        let target: number
        if (isWorking) {
          target = 55 + Math.random() * 35 + (Math.random() < 0.15 ? 15 : 0)
        } else if (crackState === "paused" || crackState === "done") {
          target = 18 + Math.random() * 18
        } else {
          // idle: преимущественно низко вокруг noiseFloor с редкими всплесками
          target = Math.random() < 0.08 ? baseFloor + 18 + Math.random() * 18 : Math.max(2, baseFloor + (Math.random() - 0.5) * 6)
        }
        const v = Math.max(2, Math.min(99, last + (target - last) * 0.32 + noise))
        next.push(v)
        return next
      })
      // динамические значения линка
      const isWorking = crackState === "running"
      const v = selectedNet.variance ?? 0.5
      const upBoost = isWorking ? 1 + Math.random() * 4 : 1
      const downBoost = isWorking ? 1 + Math.random() * 1.6 : 1
      const upJitter = (Math.random() - 0.5) * 2 * v
      const downJitter = (Math.random() - 0.5) * 1.2 * v
      setLinkUp(Math.max(0.05, +(selectedNet.baseUp * upBoost + upJitter).toFixed(2)))
      setLinkDown(Math.max(0.02, +(selectedNet.baseDown * downBoost + downJitter).toFixed(2)))
    }, 500)
    return () => clearInterval(tm)
  }, [crackState, selectedNet.id, selectedNet.baseUp, selectedNet.baseDown, selectedNet.variance, selectedNet.noiseFloor])

  // ───── ПОДБОР ПАРОЛЯ ─────
  function buildIntroLinesFor(net: Network): string[] {
    const ts = "[22:41:02]"
    return [
      `${ts} Инициализация модуля подбора пароля...`,
      `${ts} Целевая сеть: ${net.ssid}`,
      `${ts} BSSID: ${net.bssid}`,
      `${ts} Канал: ${net.channel} / ${net.band}`,
      `${ts} Шифрование: ${net.encryption}`,
      `${ts} Метод: словарь + маска`,
      `${ts} Загружен словарь: common_passwords.txt`,
    ]
  }

  // когда меняется выбранная сеть — сбрасываем консоль (если не идёт работа)
  useEffect(() => {
    if (crackState === "idle" || crackState === "stopped") {
      setCrackLines(buildIntroLinesFor(selectedNet))
      setAttempts(0)
    }
  }, [selectedNetId])

  // основной таймер потока попыток
  useEffect(() => {
    if (crackState !== "running") {
      if (crackTickRef.current) {
        clearInterval(crackTickRef.current)
        crackTickRef.current = null
      }
      return
    }
    const intervalMs = 90
    const perTick = Math.max(1, Math.round((scanRate * intervalMs) / 1000))
    crackTickRef.current = window.setInterval(() => {
      setCrackLines((cur) => {
        const out = cur.slice()
        const tt = nowStamp(new Date())
        for (let i = 0; i < perTick; i++) {
          const cand = randomCandidate(selectedNet.ssid)
          const idx = (out.length + i) * 977
          out.push(`[${tt}] #${(out.length + 1).toString().padStart(7, "0")} → ${cand}  ::  0x${fakeHash(idx)}`)
        }
        // Ограничим длину буфера, чтобы не съедать память
        if (out.length > 240) return out.slice(out.length - 240)
        return out
      })
      setAttempts((a) => a + perTick)
    }, intervalMs)
    return () => {
      if (crackTickRef.current) {
        clearInterval(crackTickRef.current)
        crackTickRef.current = null
      }
    }
  }, [crackState, scanRate, selectedNet.ssid])

  // таймер финализации
  function scheduleFinalize(remainingMs: number) {
    if (crackFinalizeRef.current) clearTimeout(crackFinalizeRef.current)
    crackFinalizeRef.current = window.setTimeout(() => finalizeCrack(), Math.max(50, remainingMs))
  }

  function startCrack() {
    setCrackState("running")
    setCrackLines((cur) => {
      const introOnly = cur.length < 8
      const next = introOnly ? cur.slice() : buildIntroLinesFor(selectedNet)
      next.push(`[${nowStamp(new Date())}] СТАРТ ПОДБОРА → ${selectedNet.ssid}`)
      return next
    })
    crackStartRef.current = Date.now()
    crackElapsedRef.current = 0
    scheduleFinalize(crackDurationMs)
  }
  function pauseCrack() {
    if (crackState !== "running") return
    setCrackState("paused")
    crackElapsedRef.current += Date.now() - crackStartRef.current
    if (crackFinalizeRef.current) {
      clearTimeout(crackFinalizeRef.current)
      crackFinalizeRef.current = null
    }
    setCrackLines((cur) => [...cur, `[${nowStamp(new Date())}] ПАУЗА (попыток: ${attempts.toLocaleString("ru-RU")})`])
  }
  function resumeCrack() {
    if (crackState !== "paused") return
    setCrackState("running")
    crackStartRef.current = Date.now()
    const remaining = Math.max(50, crackDurationMs - crackElapsedRef.current)
    scheduleFinalize(remaining)
    setCrackLines((cur) => [...cur, `[${nowStamp(new Date())}] ВОЗОБНОВЛЕНИЕ`])
  }
  function stopCrack() {
    setCrackState("stopped")
    if (crackFinalizeRef.current) { clearTimeout(crackFinalizeRef.current); crackFinalizeRef.current = null }
    setCrackLines((cur) => [...cur, `[${nowStamp(new Date())}] ПОДБОР ПРЕРВАН (попыток: ${attempts.toLocaleString("ru-RU")})`])
  }
  function finalizeCrack() {
    setCrackState("done")
    if (crackFinalizeRef.current) { clearTimeout(crackFinalizeRef.current); crackFinalizeRef.current = null }
    const ts = nowStamp(new Date())
    const lines = [
      `[${ts}] Попыток: ${attempts.toLocaleString("ru-RU")}`,
      `[${ts}] Скорость: ${scanRate.toLocaleString("ru-RU")} п/с`,
      `[${ts}] ПОДБОР ПАРОЛЯ ЗАВЕРШЕН`,
      `[${ts}] СОВПАДЕНИЕ НАЙДЕНО`,
      `[${ts}] SSID: ${selectedNet.ssid}`,
      `[${ts}] ПАРОЛЬ: ${selectedNet.password || "(сеть открытая)"}`,
    ]
    setCrackLines((cur) => [...cur, ...lines])
    // Раздел "Файлы" теперь доступен + появляется индикатор уведомлений
    setFilesUnlocked(true)
    setFilesNotifyDot(true)
    // системное уведомление + звук
    const title = "Подбор пароля завершён"
    const body = `Сеть: ${selectedNet.ssid}\nПароль: ${selectedNet.password || "(открытая сеть)"}`
    tauriNotify(title, body).catch(() => {})
    playBeep()
    // открываем поп-ап только если разрешено
    if (waitForCrack) {
      setTimeout(() => setPopupOpen(true), 320)
    } else {
      pushToast(`Подбор завершён: ${selectedNet.ssid}`)
    }
  }

  // быстрая «финал-сцена» — мгновенно докрутить до результата
  function fastFinish() {
    if (crackFinalizeRef.current) { clearTimeout(crackFinalizeRef.current); crackFinalizeRef.current = null }
    setCrackState("running")
    crackStartRef.current = Date.now()
    crackElapsedRef.current = 0
    setTimeout(() => finalizeCrack(), 60)
  }

  // ───── ПОДКЛЮЧЕНИЕ ─────
  function handleConnect() {
    setPopupOpen(false)
    setConnected(true)
    setSection("Устройства")
    setConnNetId(selectedNetId)
    setConnInfoOpen(true)
    pushToast(`Открыта папка: ${t.devices}`)
    const tt = nowStamp(new Date())
    setCrackLines((cur) => [
      ...cur,
      `[${tt}] СОЕДИНЕНИЕ УСТАНОВЛЕНО → ${selectedNet.ssid}`,
      `[${tt}] IP: 192.168.1.142  GW: ${selectedNet.gateway}  MASK: ${selectedNet.mask}`,
      `[${tt}] DNS: ${selectedNet.dns}`,
      `[${tt}] Открыта папка: Устройства`,
      `[${tt}] Обнаружены камеры наблюдения`,
    ])
    // eslint-disable-next-line no-console
    console.log("[v0] CONNECTED", { ssid: selectedNet.ssid, bssid: selectedNet.bssid, gateway: selectedNet.gateway, mask: selectedNet.mask, dns: selectedNet.dns, password: selectedNet.password })
  }

  function handleCancel() {
    setPopupOpen(false)
    pushToast("Подключение отменено")
  }

  function disconnect() {
    setConnected(false)
    setConnInfoOpen(false)
    setConnNetId(null)
    setFilesUnlocked(false)
    setFilesNotifyDot(false)
    if (section === "Файлы") setSection("Устройства")
    pushToast("Соединение разорвано")
  }

  // ───── PANEL HIDE / MAXIMIZE / DRAG ─────
  function hidePanel(id: PanelId) {
    if (maximizedId === id) setMaximizedId(null)
    setPanelStates((s) => ({ ...s, [id]: "hidden" }))
  }
  function showPanel(id: PanelId) {
    setPanelStates((s) => ({ ...s, [id]: "visible" }))
  }
  function toggleMaximize(id: PanelId) {
    setMaximizedId((cur) => (cur === id ? null : id))
    setPanelStates((s) => ({ ...s, [id]: "visible" }))
  }
  function resetLayout() {
    setCols([["nav", "files"], ["main"], ["cracker", "connection", "actions"]])
    setPanelStates({ nav: "visible", files: "visible", main: "visible", cracker: "visible", connection: "visible", actions: "hidden" })
    setMaximizedId(null)
  }

  function startPanelDrag(id: PanelId) {
    if (maximizedId) return
    setDraggingPanel(id)
  }
  function endPanelDrag() {
    if (draggingPanel && dropTarget) {
      setCols((cur) => {
        const cleaned = cur.map((c) => c.filter((x) => x !== draggingPanel))
        let { col, index } = dropTarget
        col = Math.max(0, Math.min(cleaned.length - 1, col))
        const arr = cleaned[col].slice()
        index = Math.max(0, Math.min(arr.length, index))
        arr.splice(index, 0, draggingPanel)
        cleaned[col] = arr
        return cleaned
      })
    }
    setDraggingPanel(null)
    setDropTarget(null)
  }

  // ───── РЕНДЕР ─────
  const accentRgb = hexToRgb(accent)
  const heroAccent = `rgba(${accentRgb?.r ?? 60}, ${accentRgb?.g ?? 255}, ${accentRgb?.b ?? 154}, 0.85)`

  // Заголовки панелей
  const panelTitle: Record<PanelId, string> = {
    nav: "НАВИГАЦИЯ",
    files: t.fileMgr,
    main: section === "Устройства"
      ? `${t.devicesInNet} / ${DEVICES.length}`
      : section === "Сети"
      ? `СЕТИ В ЗОНЕ ВИДИМОСТИ / ${networks.length}`
      : section === "Подбор"
      ? `${t.cracker} / ${selectedNet.encryption}`
      : section === "Файлы"
      ? "АРХИВ ФАЙЛОВ ЦЕЛЕВОЙ СЕТИ"
      : section === "Журнал"
      ? "ЖУРНАЛ СОБЫТИЙ"
      : "НАСТРОЙКИ",
    cracker: `${t.cracker} (WPA/WPA2)`,
    connection: t.currentConn,
    actions: t.quickActions,
  }

  // Список скрытых панелей для нижнего bar
  const hiddenPanels: PanelId[] = (Object.keys(panelStates) as PanelId[]).filter((id) => panelStates[id] === "hidden")

  return (
    <div className="root-shell text-[12px] tracking-wide" style={{ color: "#d7e7ec" }}>
      {/* фон */}
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="bg-scanlines" />

      <div className="flex h-screen w-screen flex-col">
        {/* ───── ВЕРХНЯЯ ПАНЕЛЬ ───── */}
        <Header
          t={t}
          now={now}
          cpu={cpu}
          ram={ram}
          ramMax={ramMax}
          chart={chartData}
          accent={accent}
          net={selectedNet}
          linkUp={linkUp}
          linkDown={linkDown}
          crackState={crackState}
          onOpenSettings={() => setSettingsOpen(true)}
          uptimeStr={now ? `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` : "--:--:--"}
        />

        {/* ───── РАБОЧАЯ ОБЛАСТЬ ───── */}
        <div className="relative min-h-0 flex-1 overflow-hidden p-2">
          {maximizedId ? (
            <div className="h-full w-full">
              {renderPanel(maximizedId, true)}
            </div>
          ) : (
            <div className="grid h-full min-h-0 w-full gap-2" style={{ gridTemplateColumns: "minmax(220px, 240px) minmax(0, 1fr) minmax(320px, 380px)" }}>
              {cols.map((columnPanels, ci) => (
                <DropColumn
                  key={ci}
                  colIndex={ci}
                  panels={columnPanels}
                  visibleSet={panelStates}
                  draggingPanel={draggingPanel}
                  dropTarget={dropTarget}
                  setDropTarget={setDropTarget}
                  endDrag={endPanelDrag}
                  renderPanel={(id) => renderPanel(id, false)}
                />
              ))}
            </div>
          )}
        </div>

        {/* ───── НИЖНИЙ СТАТУСБАР ───── */}
        <Footer
          t={t}
          connected={connected}
          packets={packets}
          cpu={cpu}
          ram={ram}
          ramMax={ramMax}
          folder={folder}
          hiddenPanels={hiddenPanels}
          panelTitle={panelTitle}
          showPanel={showPanel}
        />
      </div>

      {/* ───── SETTINGS DRAWER ───── */}
      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          tab={settingsTab}
          setTab={setSettingsTab}
          // general
          lang={lang} setLang={setLang}
          // accent
          accent={accent} setAccent={setAccent}
          // network
          networks={networks} setNetworks={setNetworks}
          selectedNetId={selectedNetId} setSelectedNetId={setSelectedNetId}
          // popup
          popupOnStart={popupOnStart} setPopupOnStart={setPopupOnStart}
          waitForCrack={waitForCrack} setWaitForCrack={setWaitForCrack}
          popupAnimMs={popupAnimMs} setPopupAnimMs={setPopupAnimMs}
          // notify
          toastPos={toastPos} setToastPos={setToastPos}
          toastDuration={toastDuration} setToastDuration={setToastDuration}
          // timings
          hoverMs={hoverMs} setHoverMs={setHoverMs}
          bootDelayMs={bootDelayMs} setBootDelayMs={setBootDelayMs}
          scanRate={scanRate} setScanRate={setScanRate}
          crackDurationMs={crackDurationMs} setCrackDurationMs={setCrackDurationMs}
          ramMax={ramMax} setRamMax={setRamMax}
          // misc
          folder={folder} setFolder={setFolder}
          resetLayout={resetLayout}
          testNotify={async () => {
            const r = await tauriNotify("Тест уведомления", "Если вы это видите — звук и системное уведомление работают.")
            playBeep()
            pushToast(`Уведомление: ${r === "tauri" ? "Tauri" : r === "web" ? "Web" : "недоступно"}`)
          }}
        />
      )}

      {/* ───── POPUP ───── */}
      {popupOpen && (
        <ConnectPopup
          t={t}
          net={selectedNet}
          accent={accent}
          animMs={popupAnimMs}
          onCancel={handleCancel}
          onConnect={handleConnect}
        />
      )}

      {/* ───── CONN INFO CARD ───── */}
      {connected && connInfoOpen && connNetId && (
        <ConnectionInfoCard
          net={networks.find((n) => n.id === connNetId) || selectedNet}
          onClose={() => setConnInfoOpen(false)}
          onDisconnect={disconnect}
          accent={accent}
          t={t}
        />
      )}

      {/* ───── TOASTS ───── */}
      <ToastStack pos={toastPos} toasts={toasts} />
    </div>
  )

  // ──────────────── РЕНДЕР ПАНЕЛИ ────────────────
  function renderPanel(id: PanelId, isMax: boolean) {
    const dragHandlers = !isMax
      ? {
          onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; startPanelDrag(id) },
          onDragEnd: endPanelDrag,
          draggable: true,
        }
      : { draggable: false as const }

    return (
      <PanelShell
        key={id}
        title={panelTitle[id]}
        accent={accent}
        isDragging={draggingPanel === id}
        isMax={isMax}
        onHide={() => hidePanel(id)}
        onMaximize={() => toggleMaximize(id)}
        dragHandlers={dragHandlers}
      >
        {id === "nav" && (
          <NavPanel
            section={section}
            setSection={(s) => { setSection(s); if (s === "Файлы") setFilesNotifyDot(false) }}
            t={t}
            filesUnlocked={filesUnlocked}
            filesNotifyDot={filesNotifyDot}
            connected={connected}
          />
        )}
        {id === "files" && <FilesPanel folder={folder} />}
        {id === "main" && (
          <MainArea
            section={section}
            connected={connected}
            t={t}
            networks={networks}
            selectedNetId={selectedNetId}
            setSelectedNetId={setSelectedNetId}
            crackState={crackState}
            startCrack={startCrack}
            pauseCrack={pauseCrack}
            resumeCrack={resumeCrack}
            stopCrack={stopCrack}
            fastFinish={fastFinish}
            crackLines={crackLines}
            attempts={attempts}
            scanRate={scanRate}
            openSettings={() => setSettingsOpen(true)}
            folder={folder}
            setFolder={setFolder}
            pushToast={pushToast}
            filesUnlocked={filesUnlocked}
            setSection={(s) => { setSection(s); if (s === "Файлы") setFilesNotifyDot(false) }}
          />
        )}
        {id === "cracker" && (
          <CrackerPanel
            net={selectedNet}
            crackState={crackState}
            attempts={attempts}
            scanRate={scanRate}
            lines={crackLines}
            start={startCrack}
            pause={pauseCrack}
            resume={resumeCrack}
            stop={stopCrack}
            fast={fastFinish}
          />
        )}
        {id === "connection" && (
          <ConnectionPanel net={selectedNet} connected={connected} folder={folder} />
        )}
        {id === "actions" && (
          <ActionsPanel
            t={t}
            onShowPopup={() => setPopupOpen(true)}
            onOpenDevices={() => { setSection("Устройства"); pushToast("Открыта папка: Устройства") }}
            onOpenSettings={() => setSettingsOpen(true)}
            onTestNotify={async () => {
              const r = await tauriNotify("Тест", "Системное уведомление активно.")
              playBeep()
              pushToast(`Уведомление: ${r === "tauri" ? "Tauri" : r === "web" ? "Web" : "недоступно"}`)
            }}
          />
        )}
      </PanelShell>
    )
  }
}

// ───────────────── HEADER ─────────────────
function Header({
  t, now, cpu, ram, ramMax, chart, accent, onOpenSettings, uptimeStr, net, linkUp, linkDown, crackState,
}: {
  t: Record<string, string>
  now: Date | null
  cpu: number
  ram: number
  ramMax: number
  chart: number[]
  accent: string
  onOpenSettings: () => void
  uptimeStr: string
  net: Network
  linkUp: number
  linkDown: number
  crackState: CrackState
}) {
  const timeStr = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` : "--:--:--"
  const ramPct = Math.min(100, Math.round((ram / Math.max(1, ramMax)) * 100))
  const cpuStrong = cpu >= 70
  const ramStrong = ramPct >= 70
  return (
    <header className="hud-header flex h-10 shrink-0 items-center gap-4 border-b px-4 text-[11px] tracking-[0.2em] uppercase">
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
        <span className="font-bold" style={{ color: "var(--text)" }}>{t.title}</span>
        <span style={{ color: "var(--text-3)" }}>{t.subtitle}</span>
      </div>
      <span className="hud-sep" />
      <div className="flex items-center gap-2">
        <span style={{ color: "var(--text-3)" }}>{t.signal}</span>
        <Bars n={signalBars(net.signal)} accent={accent} />
        <span className="neon-text tabnum">{net.signal} dBm</span>
      </div>
      <span className="hud-sep" />
      <div className="flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.channel}</span><span className="tabnum">{net.channel} / {net.band}</span></div>
      <span className="hud-sep" />
      <div className="flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.time}</span><span className="tabnum">{timeStr}</span></div>
      <span className="hud-sep" />
      <div className="flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.uptime}</span><span className="tabnum">{uptimeStr}</span></div>
      <span className="hud-sep" />
      <div className="flex items-center gap-2">
        <span style={{ color: "var(--text-3)" }}>{t.cpu}</span>
        <span className={`tabnum ${cpuStrong ? "neon-text" : ""}`} style={{ color: cpuStrong ? "var(--accent)" : "var(--text)" }}>{cpu}%</span>
        <Meter value={cpu} max={100} accent={accent} />
      </div>
      <div className="flex items-center gap-2">
        <span style={{ color: "var(--text-3)" }}>{t.ram}</span>
        <span className={`tabnum ${ramStrong ? "neon-text" : ""}`} style={{ color: ramStrong ? "var(--accent)" : "var(--text)" }} title={`${ram} / ${ramMax} МБ`}>
          {ram} / {ramMax >= 1024 ? `${(ramMax / 1024).toFixed(1)} ГБ` : `${ramMax} МБ`}
        </span>
        <Meter value={ramPct} max={100} accent={accent} />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <span className="text-[10px]" style={{ color: "var(--text-3)" }}>{t.netActivity}</span>
        <Sparkline data={chart} accent={accent} />
        <span className={`tabnum ${crackState === "running" ? "neon-text" : ""}`} style={{ color: crackState === "running" ? "var(--accent)" : "var(--text)" }}>
          ↑ {linkUp.toFixed(1)} Мбит/с
        </span>
        <span className="tabnum" style={{ color: "var(--text-2)" }}>↓ {linkDown.toFixed(1)} Мбит/с</span>
        <button
          onClick={onOpenSettings}
          className="hud-btn ml-2"
          title="Настройки"
          aria-label="Настройки"
        >
          <Icon name="gear" size={14} />
        </button>
      </div>
    </header>
  )
}

function Meter({ value, max, accent }: { value: number; max: number; accent: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  return (
    <span className="hud-meter" aria-hidden="true">
      <span className="hud-meter-fill" style={{ width: `${pct}%`, background: accent, boxShadow: `0 0 6px ${accent}` }} />
    </span>
  )
}

function Bars({ n, accent }: { n: number; accent: string }) {
  return (
    <span className="signal-bar">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={i < n ? "on" : ""} style={{ color: accent }} />
      ))}
    </span>
  )
}

function Sparkline({ data, accent }: { data: number[]; accent: string }) {
  const w = 120, h = 22
  const max = Math.max(...data, 1)
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * (h - 2) - 1}`).join(" ")
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={points} fill="none" stroke={accent} strokeWidth={1} style={{ filter: `drop-shadow(0 0 4px ${accent})` }} />
    </svg>
  )
}

// ───────────────── PANEL SHELL ─────────────────
function PanelShell({
  title, children, accent, isDragging, isMax,
  onHide, onMaximize, dragHandlers,
}: {
  title: string
  children: React.ReactNode
  accent: string
  isDragging: boolean
  isMax: boolean
  onHide: () => void
  onMaximize: () => void
  dragHandlers: any
}) {
  return (
    <section
      className={`panel-shell flex min-h-0 flex-col rounded-[2px] border ${isDragging ? "panel-dragging" : ""}`}
      style={{
        borderColor: "rgba(126,172,190,0.22)",
        background: "rgba(5,13,20,0.84)",
        boxShadow: "inset 0 0 30px rgba(60,255,154,0.04)",
      }}
    >
      <div
        className="panel-header-drag flex h-8 shrink-0 items-center gap-2 border-b px-3 text-[11px] uppercase tracking-[0.18em]"
        style={{ borderColor: "rgba(126,172,190,0.18)", color: "#9ab0b8" }}
        {...dragHandlers}
      >
        <span style={{ color: "rgba(126,172,190,0.45)" }}>
          <Icon name="drag" size={12} />
        </span>
        <span className="truncate">› {title}</span>
        <div className="ml-auto flex items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
          <button className="panel-ctrl" onClick={(e) => { e.stopPropagation(); onHide() }} title="Скрыть"><Icon name="min" size={12} /></button>
          <button className="panel-ctrl" onClick={(e) => { e.stopPropagation(); onMaximize() }} title={isMax ? "Свернуть" : "Развернуть"}>
            <Icon name={isMax ? "x" : "max"} size={12} />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </section>
  )
}

// ───────────────── DROP COLUMN ─────────────────
function DropColumn({
  colIndex, panels, visibleSet, draggingPanel, dropTarget, setDropTarget, endDrag, renderPanel,
}: {
  colIndex: number
  panels: PanelId[]
  visibleSet: Record<PanelId, PanelState>
  draggingPanel: PanelId | null
  dropTarget: { col: number; index: number } | null
  setDropTarget: (v: { col: number; index: number } | null) => void
  endDrag: () => void
  renderPanel: (id: PanelId) => React.ReactNode
}) {
  const visible = panels.filter((p) => visibleSet[p] === "visible")
  const isOver = !!draggingPanel && dropTarget?.col === colIndex
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (!draggingPanel) return
    const colEl = e.currentTarget as HTMLElement
    const rect = colEl.getBoundingClientRect()
    const y = e.clientY - rect.top
    const items = Array.from(colEl.querySelectorAll<HTMLElement>("[data-panel-item]"))
    let idx = items.length
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect()
      const mid = r.top - rect.top + r.height / 2
      if (y < mid) { idx = i; break }
    }
    setDropTarget({ col: colIndex, index: idx })
  }
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); endDrag() }
  const onDragLeave = (e: React.DragEvent) => {
    const rt = e.relatedTarget as Node | null
    if (rt && (e.currentTarget as Node).contains(rt)) return
    if (dropTarget?.col === colIndex) setDropTarget(null)
  }

  const showDividerAt = (i: number) =>
    !!draggingPanel &&
    dropTarget?.col === colIndex &&
    dropTarget?.index === i &&
    !(visible[i - 1] === draggingPanel || visible[i] === draggingPanel)

  return (
    <div
      className={`col-stack dock-slot ${isOver ? "over" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragLeave={onDragLeave}
    >
      {visible.length === 0 && (
        <div className="m-auto px-3 py-6 text-[10px] uppercase tracking-[0.25em]" style={{ color: "rgba(126,172,190,0.5)" }}>
          {draggingPanel ? "отпустите здесь" : "колонка пуста"}
        </div>
      )}
      {visible.map((p, i) => (
        <div key={p} style={{ display: "contents" }}>
          {showDividerAt(i) && <div className="drop-divider active" />}
          <div data-panel-item style={{ display: "flex", flexDirection: "column", flex: "1 1 0", minHeight: 0 }}>
            {renderPanel(p)}
          </div>
        </div>
      ))}
      {showDividerAt(visible.length) && <div className="drop-divider active" />}
    </div>
  )
}

// ───────────────── NAV PANEL ─────────────────
function NavPanel({
  section, setSection, t, filesUnlocked, filesNotifyDot, connected,
}: {
  section: Section
  setSection: (s: Section) => void
  t: Record<string, string>
  filesUnlocked: boolean
  filesNotifyDot: boolean
  connected: boolean
}) {
  const items: { key: Section; label: string; icon: any; locked?: boolean; notify?: boolean }[] = [
    { key: "Сети", label: t.networks, icon: "wifi" },
    { key: "Подбор", label: t.crack, icon: "lock" },
    { key: "Файлы", label: t.photos, icon: "folder", locked: !filesUnlocked, notify: filesNotifyDot },
    { key: "Устройства", label: t.devices, icon: "monitor", locked: !connected },
    { key: "Журнал", label: t.journal, icon: "doc" },
    { key: "Настройки", label: t.appSettings, icon: "gear" },
  ]
  return (
    <nav className="flex h-full flex-col py-2 text-[12px]">
      {items.map((it) => {
        const active = section === it.key
        const disabled = !!it.locked
        return (
          <button
            key={it.key}
            onClick={() => { if (!disabled) setSection(it.key) }}
            disabled={disabled}
            title={disabled ? "Доступно после подключения к сети" : it.label}
            className={`nav-item flex items-center gap-3 px-4 py-2 text-left ${active ? "nav-active" : ""}`}
          >
            <span style={{ position: "relative", display: "inline-flex" }}>
              <Icon name={disabled ? "lock" : it.icon} size={14} />
            </span>
            <span style={{ letterSpacing: "0.04em" }}>{it.label}</span>
            {it.notify && !active && <span className="ml-auto dot-badge" aria-label="новые данные" />}
          </button>
        )
      })}
    </nav>
  )
}

// ───────────────── FILES PANEL ─────────────────
function FilesPanel({ folder }: { folder: string }) {
  return (
    <div className="flex h-full flex-col gap-1 px-3 py-2 text-[11px]" style={{ color: "#9ab0b8" }}>
      <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(126,172,190,0.6)" }}>текущая папка</div>
      <div className="truncate" style={{ color: "#d7e7ec" }} title={folder}>{folder}</div>
      <div className="my-2 h-px" style={{ background: "rgba(126,172,190,0.18)" }} />
      <div className="overflow-auto pr-1">
        {FILES.map((f, i) => (
          <div
            key={i}
            className="flex items-center gap-2 py-1"
            style={{ paddingLeft: (f as any).indent ? (f as any).indent * 12 : 0, color: (f as any).root ? "#d7e7ec" : "#9ab0b8" }}
          >
            <Icon name="folder" size={12} />
            <span className="truncate">{f.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ───────────────── MAIN AREA ─────────────────
function MainArea(props: {
  section: Section
  connected: boolean
  t: Record<string, string>
  networks: Network[]
  selectedNetId: string
  setSelectedNetId: (id: string) => void
  crackState: CrackState
  startCrack: () => void
  pauseCrack: () => void
  resumeCrack: () => void
  stopCrack: () => void
  fastFinish: () => void
  crackLines: string[]
  attempts: number
  scanRate: number
  openSettings: () => void
  folder: string
  setFolder: (s: string) => void
  pushToast: (s: string) => void
  filesUnlocked: boolean
  setSection: (s: Section) => void
}) {
  const { section, t, connected, networks, selectedNetId, setSelectedNetId, openSettings, folder, setFolder, pushToast, filesUnlocked, setSection } = props
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between border-b px-3 text-[11px]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <div className="flex items-center gap-3">
          <span style={{ color: "#9ab0b8" }}>раздел:</span>
          <span style={{ color: "#d7e7ec" }}>{section}</span>
        </div>
        <span className="crack-badge" style={{ color: connected ? "var(--accent)" : "#9ab0b8", borderColor: connected ? "var(--accent-strong)" : "rgba(126,172,190,0.25)", background: connected ? "var(--accent-soft)" : "transparent" }}>
          {connected ? `Состояние: ${t.connected}` : `Состояние: ${t.waiting}`}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {section === "Устройства" && <DevicesTable />}
        {section === "Сети" && (
          <NetworksList
            networks={networks}
            selectedId={selectedNetId}
            setSelectedId={(id) => { setSelectedNetId(id); pushToast(`Выбрана сеть: ${networks.find((n) => n.id === id)?.ssid ?? id}`) }}
          />
        )}
        {section === "Подбор" && (
          <CrackTargetView
            networks={networks}
            selectedId={selectedNetId}
            setSelectedId={setSelectedNetId}
            crackState={props.crackState}
            attempts={props.attempts}
            scanRate={props.scanRate}
            start={props.startCrack}
            pause={props.pauseCrack}
            resume={props.resumeCrack}
            stop={props.stopCrack}
            fast={props.fastFinish}
          />
        )}
        {section === "Файлы" && (filesUnlocked ? <PhotosGrid /> : <FilesLockedView onGoNetworks={() => setSection("Сети")} onGoCrack={() => setSection("Подбор")} />)}
        {section === "Журнал" && <JournalView lines={props.crackLines} />}
        {section === "Настройки" && (
          <div className="px-4 py-4 text-[12px]" style={{ color: "#9ab0b8" }}>
            <div className="mb-3" style={{ color: "#d7e7ec" }}>Настройки реквизита открываются в боковой панели.</div>
            <div className="mb-2 flex items-center gap-3">
              <label className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "rgba(126,172,190,0.7)" }}>Папка</label>
              <input
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="flex-1 px-2 py-1 text-[12px]"
                style={{ background: "rgba(7,16,24,0.7)", border: "1px solid rgba(126,172,190,0.25)", color: "#d7e7ec" }}
              />
            </div>
            <button onClick={openSettings} className="rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]" style={{ borderColor: "var(--accent-strong)", color: "var(--accent)" }}>
              Открыть панель настроек
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ───────────────── DEVICES TABLE ─────────────────
function DevicesTable() {
  return (
    <div className="px-2 pb-2">
      <table className="w-full border-separate" style={{ borderSpacing: 0, fontSize: 12 }}>
        <thead className="sticky top-0 z-10" style={{ background: "rgba(5,13,20,0.95)" }}>
          <tr style={{ color: "#7b919b" }}>
            <Th>№</Th>
            <Th>Имя устройства</Th>
            <Th>Тип</Th>
            <Th>IP-адрес</Th>
            <Th>Статус</Th>
            <Th>Активность</Th>
            <Th>Метка</Th>
          </tr>
        </thead>
        <tbody>
          {DEVICES.map((d) => (
            <tr key={d.id} className="hover:bg-[rgba(60,255,154,0.04)]" style={{ borderColor: "rgba(126,172,190,0.12)" }}>
              <Td className="w-10 tabular-nums" style={{ color: "#7b919b" }}>{d.id.toString().padStart(2, "0")}</Td>
              <Td>
                <span className="inline-flex items-center gap-2">
                  <span style={{ color: "var(--accent)" }}><Icon name={d.icon} size={14} /></span>
                  <span style={{ color: "#d7e7ec" }}>{d.name}</span>
                </span>
              </Td>
              <Td style={{ color: "#9ab0b8" }}>{d.type}</Td>
              <Td className="tabular-nums" style={{ color: "#9ab0b8" }}>{d.ip}</Td>
              <Td><span className="neon-text-soft">{d.status}</span></Td>
              <Td className="tabular-nums" style={{ color: "#9ab0b8" }}><span className="mr-3">{d.up}</span>{d.down}</Td>
              <Td>
                {d.tag && (
                  <span
                    className="inline-block rounded-sm border px-2 py-[1px] text-[10px] uppercase tracking-[0.18em]"
                    style={{
                      borderColor: d.tagTone === "danger" ? "rgba(255,140,90,0.55)" : "rgba(255,200,80,0.55)",
                      color: d.tagTone === "danger" ? "#ffae8a" : "#ffd28a",
                      background: d.tagTone === "danger" ? "rgba(255,90,60,0.06)" : "rgba(255,200,80,0.06)",
                    }}
                  >
                    {d.tag}
                  </span>
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center gap-6 px-2 text-[11px]" style={{ color: "#9ab0b8" }}>
        <span>Всего устройств: {DEVICES.length}</span>
        <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)", boxShadow: "0 0 6px var(--accent)" }} />Онлайн: {DEVICES.filter((d) => d.status === "Онлайн").length}</span>
        <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: "rgba(126,172,190,0.4)" }} />Офлайн: {DEVICES.filter((d) => d.status === "Офлайн").length}</span>
        <span className="ml-auto" style={{ color: "rgba(126,172,190,0.7)" }}>Найдено: 28</span>
      </div>
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="border-b px-3 py-2 text-left text-[10px] font-normal uppercase tracking-[0.2em]" style={{ borderColor: "rgba(126,172,190,0.22)" }}>{children}</th>
}
function Td({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <td className={`border-b px-3 py-2 ${className}`} style={{ borderColor: "rgba(126,172,190,0.10)", ...style }}>{children}</td>
}

// ───────────────── NETWORKS LIST ─────────────────
function NetworksList({ networks, selectedId, setSelectedId }: { networks: Network[]; selectedId: string; setSelectedId: (id: string) => void }) {
  return (
    <div className="px-2 pb-2">
      <table className="w-full border-separate" style={{ borderSpacing: 0, fontSize: 12 }}>
        <thead className="sticky top-0 z-10" style={{ background: "rgba(5,13,20,0.95)" }}>
          <tr style={{ color: "var(--text-3)" }}>
            <Th>SSID</Th>
            <Th>BSSID</Th>
            <Th>Канал</Th>
            <Th>Шифрование</Th>
            <Th>Сигнал</Th>
            <Th>Производитель</Th>
            <Th>Шлюз</Th>
            <Th>Маска</Th>
            <Th>DNS</Th>
            <Th>Клиенты</Th>
            <Th>Активность</Th>
          </tr>
        </thead>
        <tbody>
          {networks.map((n) => {
            const sel = n.id === selectedId
            const bars = signalBars(n.signal)
            return (
              <tr key={n.id} className={`net-row ${sel ? "sel" : ""}`} onClick={() => setSelectedId(n.id)}>
                <Td>
                  <span className="inline-flex items-center gap-2">
                    <span style={{ color: sel ? "var(--accent)" : "var(--text-2)" }}><Icon name={n.encryption === "OPEN" ? "wifi" : "lock"} size={14} /></span>
                    <span style={{ color: sel ? "var(--accent)" : "var(--text)" }}>{n.ssid}{n.hidden ? " (скрытая)" : ""}</span>
                  </span>
                </Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.bssid}</Td>
                <Td className="tabnum">{n.channel} <span style={{ color: "var(--text-3)" }}>/ {n.band}</span></Td>
                <Td style={{ color: n.encryption === "OPEN" ? "#ffae8a" : "var(--text-2)" }}>{n.encryption}</Td>
                <Td className="tabnum">
                  <span className="inline-flex items-center gap-2">
                    <Bars n={bars} accent="var(--accent)" />
                    <span>{n.signal} dBm</span>
                  </span>
                </Td>
                <Td style={{ color: "var(--text-2)" }}>{n.vendor}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.gateway}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.mask}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.dns}</Td>
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.clients}</Td>
                <Td className="tabnum">
                  <span className="inline-flex items-center gap-2">
                    <span className="neon-text-soft">↑ {n.baseUp.toFixed(1)}</span>
                    <span style={{ color: "var(--text-3)" }}>↓ {n.baseDown.toFixed(1)}</span>
                  </span>
                </Td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="mt-2 px-2 text-[11px]" style={{ color: "rgba(126,172,190,0.7)" }}>Подсказка: клик по строке выбирает целевую сеть для подбора.</div>
    </div>
  )
}

function signalBars(dbm: number): number {
  if (dbm >= -55) return 4
  if (dbm >= -65) return 3
  if (dbm >= -75) return 2
  if (dbm >= -85) return 1
  return 0
}

// ───────────────── CRACK TARGET VIEW ─────────────────
function CrackTargetView({
  networks, selectedId, setSelectedId,
  crackState, attempts, scanRate,
  start, pause, resume, stop, fast,
}: {
  networks: Network[]; selectedId: string; setSelectedId: (id: string) => void
  crackState: CrackState; attempts: number; scanRate: number
  start: () => void; pause: () => void; resume: () => void; stop: () => void; fast: () => void
}) {
  const net = networks.find((n) => n.id === selectedId) || networks[0]
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_320px] gap-3 p-3">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="rounded-[2px] border px-3 py-3" style={{ borderColor: "rgba(126,172,190,0.22)" }}>
          <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(126,172,190,0.7)" }}>Целевая сеть</div>
          <div className="mt-1 flex items-center gap-3">
            <span style={{ color: "var(--accent)" }}><Icon name="lock" size={16} /></span>
            <div className="text-[14px]" style={{ color: "#d7e7ec" }}>{net.ssid}</div>
            <div className="ml-auto crack-badge run" style={{ color: "var(--accent)", borderColor: "var(--accent-strong)", background: "var(--accent-soft)" }}>
              {crackState.toUpperCase()}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
            <KV k="BSSID" v={net.bssid} />
            <KV k="Канал" v={`${net.channel} / ${net.band}`} />
            <KV k="Шифрование" v={net.encryption} />
            <KV k="Сигнал" v={`${net.signal} dBm`} />
            <KV k="Производитель" v={net.vendor} />
            <KV k="Шлюз" v={net.gateway} />
            <KV k="Маска" v={net.mask} />
            <KV k="DNS" v={net.dns} />
          </div>
        </div>
        <div className="rounded-[2px] border px-3 py-3" style={{ borderColor: "rgba(126,172,190,0.22)" }}>
          <div className="mb-2 flex items-center gap-3 text-[11px]">
            <span style={{ color: "#7b919b" }}>Управление подбором</span>
            <span className="ml-auto tabular-nums" style={{ color: "#9ab0b8" }}>попыток: {attempts.toLocaleString("ru-RU")}</span>
            <span className="tabular-nums" style={{ color: "#9ab0b8" }}>~ {scanRate.toLocaleString("ru-RU")} п/с</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <BigBtn onClick={start} disabled={crackState === "running"} icon="play">СТАРТ</BigBtn>
            {crackState === "running" ? (
              <BigBtn onClick={pause} icon="pause">ПАУЗА</BigBtn>
            ) : (
              <BigBtn onClick={resume} disabled={crackState !== "paused"} icon="play">ВОЗОБНОВИТЬ</BigBtn>
            )}
            <BigBtn onClick={stop} disabled={crackState === "idle" || crackState === "stopped"} icon="stop">ЗАВЕРШИТЬ</BigBtn>
            <BigBtn onClick={fast} icon="fast">ФИНАЛ</BigBtn>
          </div>
        </div>
      </div>
      <div className="rounded-[2px] border" style={{ borderColor: "rgba(126,172,190,0.22)" }}>
        <div className="border-b px-3 py-2 text-[10px] uppercase tracking-[0.2em]" style={{ borderColor: "rgba(126,172,190,0.18)", color: "rgba(126,172,190,0.7)" }}>Все цели</div>
        <div className="max-h-[60vh] overflow-auto py-1">
          {networks.map((n) => {
            const sel = n.id === selectedId
            return (
              <button key={n.id} onClick={() => setSelectedId(n.id)} className={`net-row flex w-full items-center gap-2 px-3 py-1.5 text-left ${sel ? "sel" : ""}`}>
                <Icon name={n.encryption === "OPEN" ? "wifi" : "lock"} size={12} />
                <span className="truncate" style={{ color: sel ? "var(--accent)" : "#d7e7ec" }}>{n.ssid}</span>
                <span className="ml-auto tabular-nums text-[10px]" style={{ color: "#7b919b" }}>{n.signal}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function KV({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b py-1" style={{ borderColor: "var(--line-soft)" }}>
      <span className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--text-3)" }}>{k}</span>
      <span className={`truncate tabnum ${accent ? "neon-text-soft" : ""}`} style={{ color: accent ? "var(--accent)" : "var(--text)" }}>{v}</span>
    </div>
  )
}

function BigBtn({ children, onClick, disabled, icon }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; icon: any }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]"
      style={{
        borderColor: disabled ? "rgba(126,172,190,0.20)" : "var(--accent-strong)",
        color: disabled ? "rgba(126,172,190,0.4)" : "var(--accent)",
        background: disabled ? "transparent" : "var(--accent-soft)",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all var(--hover-ms,160ms) ease",
      }}
    >
      <Icon name={icon} size={12} />
      <span>{children}</span>
    </button>
  )
}

// ───────────────── FILES LOCKED VIEW ─────────────────
function FilesLockedView({ onGoCrack, onGoNetworks }: { onGoCrack: () => void; onGoNetworks: () => void }) {
  return (
    <div className="lock-view">
      <div className="lock-ring"><Icon name="lock" size={28} /></div>
      <div className="text-[14px]" style={{ color: "var(--text)", letterSpacing: "0.04em" }}>
        Файлы недоступны
      </div>
      <div className="max-w-[460px] text-[12px] leading-relaxed" style={{ color: "var(--text-3)" }}>
        Чтобы получить доступ к файловому архиву устройств, необходимо подключиться
        к целевой сети. Запустите подбор пароля и дождитесь установления соединения.
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button onClick={onGoNetworks} className="jb-secondary"><Icon name="wifi" size={12} /> ВЫБРАТЬ СЕТЬ</button>
        <button onClick={onGoCrack} className="jb-secondary"><Icon name="lock" size={12} /> ПЕРЕЙТИ К ПОДБОРУ</button>
      </div>
    </div>
  )
}

// ───────────────── PHOTOS GRID ─────────────────
function PhotosGrid() {
  const photos = ["ЮЛЯ_001.jpg", "ЮЛЯ_002.jpg", "ДАНИЛОВ_АРХИВ.jpg", "СЦЕНА_1-10.jpg"]
  return (
    <div className="grid grid-cols-4 gap-3 p-4">
      {photos.map((p) => (
        <div key={p} className="rounded-[2px] border" style={{ borderColor: "var(--line)", background: "linear-gradient(180deg, rgba(7,16,24,0.7), rgba(5,13,20,0.85))" }}>
          <div className="aspect-video w-full" style={{
            background:
              "repeating-linear-gradient(45deg, rgba(126,172,190,0.08) 0 6px, transparent 6px 12px), radial-gradient(circle at 30% 30%, var(--accent-soft), transparent 60%)",
          }} />
          <div className="border-t px-3 py-2 text-[11px]" style={{ borderColor: "var(--line-soft)", color: "var(--text-2)" }}>
            <div style={{ color: "var(--text)" }}>{p}</div>
            <div className="text-[10px]" style={{ color: "var(--text-3)" }}>архив / зашифровано</div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ───────────────── JOURNAL VIEW ─────────────────
function JournalView({ lines }: { lines: string[] }) {
  return (
    <div className="px-3 py-3 font-mono text-[12px] leading-relaxed" style={{ color: "#9ab0b8" }}>
      {lines.map((l, i) => (
        <div key={i} className={l.includes("СОВПАДЕНИЕ") || l.includes("ПОДБОР ПАРОЛЯ ЗАВЕРШЕН") || l.includes("ПОДКЛЮЧЕНО") || l.includes("СОЕДИНЕНИЕ") ? "neon-text" : ""}>{l}</div>
      ))}
    </div>
  )
}

// ───────────────── CRACKER PANEL (RIGHT) ─────────────────
function CrackerPanel({
  net, crackState, attempts, scanRate, lines,
  start, pause, resume, stop, fast,
}: {
  net: Network; crackState: CrackState; attempts: number; scanRate: number; lines: string[]
  start: () => void; pause: () => void; resume: () => void; stop: () => void; fast: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [lines])
  const badge =
    crackState === "running" ? "run" :
    crackState === "paused" ? "pause" :
    crackState === "stopped" ? "stop" :
    crackState === "done" ? "done" : ""
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 items-center gap-2 border-b px-3 text-[11px]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: "#9ab0b8" }}>цель:</span>
        <span style={{ color: "#d7e7ec" }}>{net.ssid}</span>
        <span className={`crack-badge ${badge}`}>{crackState.toUpperCase()}</span>
        <div className="ml-auto flex items-center gap-1">
          <button className={`ctl-btn ${crackState === "running" ? "active" : ""}`} title="Старт" onClick={start} disabled={crackState === "running"}><Icon name="play" size={11} /></button>
          {crackState === "running"
            ? <button className="ctl-btn" title="Пауза" onClick={pause}><Icon name="pause" size={11} /></button>
            : <button className="ctl-btn" title="Возобновить" onClick={resume} disabled={crackState !== "paused"}><Icon name="play" size={11} /></button>}
          <button className="ctl-btn" title="Завершить" onClick={stop} disabled={crackState === "idle" || crackState === "stopped"}><Icon name="stop" size={11} /></button>
          <button className="ctl-btn" title="Финал" onClick={fast}><Icon name="fast" size={11} /></button>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 border-b px-3 py-2 text-[11px]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: "#7b919b" }}>попыток</span>
        <span className="tabular-nums" style={{ color: "#d7e7ec" }}>{attempts.toLocaleString("ru-RU")}</span>
        <span className="ml-3" style={{ color: "#7b919b" }}>скорость</span>
        <span className="tabular-nums" style={{ color: "#d7e7ec" }}>{scanRate.toLocaleString("ru-RU")} п/с</span>
        <span className="ml-auto neon-text-soft">{net.encryption}</span>
      </div>
      <div ref={ref} className="min-h-0 flex-1 overflow-auto px-3 py-2 font-mono text-[11px] leading-[1.5]" style={{ color: "#9ab0b8" }}>
        {lines.map((l, i) => {
          const isHit = l.includes("ПАРОЛЬ:") || l.includes("СОВПАДЕНИЕ") || l.includes("ПОДБОР ПАРОЛЯ ЗАВЕРШЕН")
          return <div key={i} className={isHit ? "neon-text" : ""}>{l}</div>
        })}
      </div>
    </div>
  )
}

// ───────────────── CONNECTION PANEL ─────────────────
function ConnectionPanel({ net, connected, folder }: { net: Network; connected: boolean; folder: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-auto px-3 py-3 text-[12px]">
      <KV k="Интерфейс" v="wlan0" />
      <KV k="Режим" v={connected ? "Активный" : "Мониторинг"} />
      <KV k="SSID" v={net.ssid} accent />
      <KV k="BSSID" v={net.bssid} />
      <KV k="Канал" v={`${net.channel} / ${net.band}`} />
      <KV k="Сигнал / RSSI" v={`${net.signal} dBm`} />
      <KV k="Шифрование" v={net.encryption} />
      <KV k="Производитель" v={net.vendor} />
      <KV k="IP клиента" v={connected ? net.ip : "—"} />
      <KV k="Шлюз" v={net.gateway} />
      <KV k="Маска" v={net.mask} />
      <KV k="DNS" v={net.dns} />
      <KV k="MAC клиента" v={net.mac} />
      <KV k="IPv6" v={net.ipv6} />
      <KV k="VLAN" v={`${net.vlan}`} />
      <KV k="Клиентов в сети" v={`${net.clients}`} />
      <KV k="Папка" v={folder} />
    </div>
  )
}

// ───────────────── ACTIONS PANEL ─────────────────
function ActionsPanel({ t, onShowPopup, onOpenDevices, onOpenSettings, onTestNotify }: {
  t: Record<string, string>; onShowPopup: () => void; onOpenDevices: () => void; onOpenSettings: () => void; onTestNotify: () => void
}) {
  const items = [
    { label: t.showConnect, onClick: onShowPopup, icon: "wifi" as const },
    { label: t.openDevices, onClick: onOpenDevices, icon: "monitor" as const },
    { label: t.propSettings, onClick: onOpenSettings, icon: "gear" as const },
    { label: "Тест уведомления", onClick: onTestNotify, icon: "chip" as const },
  ]
  return (
    <div className="flex h-full flex-col p-2">
      {items.map((it) => (
        <button
          key={it.label}
          onClick={it.onClick}
          className="flex items-center gap-3 rounded-sm border-l-2 border-transparent px-3 py-2 text-left text-[12px]"
          style={{ color: "#d7e7ec", transition: "all var(--hover-ms,160ms) ease" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--accent-soft)"; (e.currentTarget as HTMLButtonElement).style.borderLeftColor = "var(--accent)" }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; (e.currentTarget as HTMLButtonElement).style.borderLeftColor = "transparent" }}
        >
          <span style={{ color: "var(--accent)" }}><Icon name={it.icon} size={14} /></span>
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  )
}

// ───────────────── FOOTER ─────────────────
function Footer({ t, connected, packets, cpu, ram, ramMax, folder, hiddenPanels, panelTitle, showPanel }: {
  t: Record<string, string>; connected: boolean; packets: number; cpu: number; ram: number; ramMax: number; folder: string
  hiddenPanels: PanelId[]; panelTitle: Record<PanelId, string>; showPanel: (id: PanelId) => void
}) {
  const ramPct = Math.min(100, Math.round((ram / Math.max(1, ramMax)) * 100))
  return (
    <footer className="hud-footer flex h-[22px] shrink-0 items-center gap-4 border-t px-3 text-[10px] uppercase tracking-[0.18em]">
      <span><span style={{ color: "var(--text-3)" }}>{t.status}: </span><span className="neon-text">{connected ? t.connected : t.waiting}</span></span>
      <span className="tabnum"><span style={{ color: "var(--text-3)" }}>{t.packets}: </span>{packets.toLocaleString("ru-RU")}</span>
      <span className="tabnum"><span style={{ color: "var(--text-3)" }}>{t.errors}: </span>0</span>
      <span className="tabnum inline-flex items-center gap-1"><span style={{ color: "var(--text-3)" }}>{t.cpu}: </span>{cpu}% <Meter value={cpu} max={100} accent="var(--accent)" /></span>
      <span className="tabnum inline-flex items-center gap-1"><span style={{ color: "var(--text-3)" }}>{t.ram}: </span>{ram}/{ramMax >= 1024 ? `${(ramMax / 1024).toFixed(1)} ГБ` : `${ramMax} МБ`} <Meter value={ramPct} max={100} accent="var(--accent)" /></span>
      <span className="truncate"><span style={{ color: "var(--text-3)" }}>{t.folder}: </span>{folder}</span>
      <span className="ml-auto hidden-rail">
        {hiddenPanels.length > 0 && <span style={{ color: "var(--text-3)" }}>скрыто:</span>}
        {hiddenPanels.map((p) => (
          <button key={p} className="hidden-pill" onClick={() => showPanel(p)} title={`Показать: ${panelTitle[p]}`}>+ {panelTitle[p]}</button>
        ))}
      </span>
    </footer>
  )
}

// ───────────────── CONNECT POPUP ─────────────────
function ConnectPopup({ t, net, accent, animMs, onCancel, onConnect }: { t: Record<string, string>; net: Network; accent: string; animMs: number; onCancel: () => void; onConnect: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ animation: `popup-in ${animMs}ms ease-out`, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}>
      <div className="relative w-[380px] rounded-[2px] border p-6 text-center" style={{ borderColor: "rgba(126,172,190,0.32)", background: "rgba(5,13,20,0.96)", boxShadow: `0 0 24px rgba(${hexToRgb(accent)?.r ?? 60},${hexToRgb(accent)?.g ?? 255},${hexToRgb(accent)?.b ?? 154},0.18)` }}>
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full" style={{ border: `1px solid ${accent}`, color: accent, boxShadow: `0 0 20px ${accent}` }}>
          <Icon name="wifi" size={28} />
        </div>
        <div className="text-[14px]" style={{ color: "#d7e7ec" }}>{t.matchTitle}</div>
        <div className="text-[14px]" style={{ color: "#d7e7ec" }}>{t.matchSub}</div>
        <div className="mt-2 text-[10px] uppercase tracking-[0.2em]" style={{ color: "#7b919b" }}>SSID: {net.ssid} · {net.encryption}</div>
        <div className="mt-5 flex items-center justify-center gap-2">
          <button onClick={onCancel} className="min-w-[110px] rounded-sm border px-4 py-2 text-[11px] uppercase tracking-[0.2em]" style={{ borderColor: "rgba(126,172,190,0.32)", color: "#9ab0b8", transition: "all var(--hover-ms,160ms)" }}>{t.cancel}</button>
          <button onClick={onConnect} className="min-w-[140px] rounded-sm px-4 py-2 text-[11px] uppercase tracking-[0.2em]" style={{ background: accent, color: "#05090d", transition: "all var(--hover-ms,160ms)", boxShadow: `0 0 14px ${accent}` }}>{t.connect}</button>
        </div>
      </div>
    </div>
  )
}

// ───────────────── CONNECTION INFO CARD ─────────────────
function ConnectionInfoCard({ net, onClose, onDisconnect, accent, t }: { net: Network; onClose: () => void; onDisconnect: () => void; accent: string; t: Record<string, string> }) {
  return (
    <div className="slide-in-right fixed bottom-8 right-4 z-40 w-[340px] rounded-[2px] border" style={{ borderColor: "rgba(126,172,190,0.32)", background: "rgba(5,13,20,0.96)", boxShadow: `0 0 18px rgba(${hexToRgb(accent)?.r ?? 60},${hexToRgb(accent)?.g ?? 255},${hexToRgb(accent)?.b ?? 154},0.18)` }}>
      <div className="flex items-center gap-2 border-b px-3 py-2 text-[10px] uppercase tracking-[0.18em]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: accent }}><Icon name="wifi" size={12} /></span>
        <span style={{ color: accent }}>{t.netConnected}</span>
        <button className="panel-ctrl ml-auto" onClick={onClose} aria-label="Закрыть"><Icon name="x" size={11} /></button>
      </div>
      <div className="max-h-[60vh] overflow-auto px-3 py-3 text-[12px]">
        <KV k="SSID" v={net.ssid} accent />
        <KV k="BSSID" v={net.bssid} />
        <KV k="Шифрование" v={net.encryption} />
        <KV k="Канал" v={`${net.channel} / ${net.band}`} />
        <KV k="Сигнал" v={`${net.signal} dBm`} />
        <KV k="IP" v={net.ip} />
        <KV k="Шлюз" v={net.gateway} />
        <KV k="Маска" v={net.mask} />
        <KV k="DNS" v={net.dns} />
        <KV k="MAC клиента" v={net.mac} />
        <KV k="IPv6" v={net.ipv6} />
        <KV k="VLAN" v={`${net.vlan}`} />
        <KV k="Клиентов" v={`${net.clients}`} />
        <KV k="Производитель" v={net.vendor} />
        <KV k="Пароль" v={net.password || "(открытая сеть)"} accent />
      </div>
      <div className="flex items-center gap-2 border-t px-3 py-2" style={{ borderColor: "var(--line)" }}>
        <button className="rounded-sm border px-3 py-1 text-[10px] uppercase tracking-[0.18em]" style={{ borderColor: "rgba(255,140,90,0.45)", color: "#ffae8a" }} onClick={onDisconnect}>Отключить</button>
        <span className="ml-auto text-[10px] tabnum" style={{ color: "var(--text-3)" }}>latency 8 мс</span>
      </div>
    </div>
  )
}

// ───────────────── SETTINGS SHEET ─────────────────
function SettingsSheet(props: {
  onClose: () => void
  tab: "general" | "accent" | "network" | "popup" | "notify" | "timings"
  setTab: (t: any) => void
  lang: Lang; setLang: (l: Lang) => void
  accent: string; setAccent: (s: string) => void
  networks: Network[]; setNetworks: (n: Network[]) => void
  selectedNetId: string; setSelectedNetId: (s: string) => void
  popupOnStart: boolean; setPopupOnStart: (b: boolean) => void
  waitForCrack: boolean; setWaitForCrack: (b: boolean) => void
  popupAnimMs: number; setPopupAnimMs: (n: number) => void
  toastPos: ToastPos; setToastPos: (p: ToastPos) => void
  toastDuration: number; setToastDuration: (n: number) => void
  hoverMs: number; setHoverMs: (n: number) => void
  bootDelayMs: number; setBootDelayMs: (n: number) => void
  scanRate: number; setScanRate: (n: number) => void
  crackDurationMs: number; setCrackDurationMs: (n: number) => void
  ramMax: number; setRamMax: (n: number) => void
  folder: string; setFolder: (s: string) => void
  resetLayout: () => void
  testNotify: () => void
}) {
  const tabs: { id: typeof props.tab; label: string }[] = [
    { id: "general", label: "Общие" },
    { id: "accent", label: "Акцент" },
    { id: "network", label: "Сеть" },
    { id: "popup", label: "Поп-ап" },
    { id: "notify", label: "Уведомления" },
    { id: "timings", label: "Тайминги" },
  ]
  const net = props.networks.find((n) => n.id === props.selectedNetId) || props.networks[0]
  function patchNet(p: Partial<Network>) {
    props.setNetworks(props.networks.map((n) => (n.id === net.id ? { ...n, ...p } : n)))
  }
  return (
    <div className="settings-sheet text-[12px]">
      <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: "var(--accent)" }}><Icon name="gear" size={14} /></span>
        <span className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "#d7e7ec" }}>Настройки реквизита</span>
        <button className="panel-ctrl ml-auto" onClick={props.onClose} aria-label="Закрыть"><Icon name="x" size={12} /></button>
      </div>
      <div className="flex shrink-0 gap-1 border-b px-3 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <div className="seg flex-wrap">
          {tabs.map((tt) => (
            <button key={tt.id} className={props.tab === tt.id ? "on" : ""} onClick={() => props.setTab(tt.id)}>{tt.label}</button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
        {props.tab === "general" && (
          <div className="flex flex-col gap-4">
            <Section title="Язык интерфейса">
              <div className="seg">
                <button className={props.lang === "ru" ? "on" : ""} onClick={() => props.setLang("ru")}>Русский</button>
                <button className={props.lang === "en" ? "on" : ""} onClick={() => props.setLang("en")}>English</button>
              </div>
            </Section>
            <Section title="Папка реквизита">
              <input type="text" value={props.folder} onChange={(e) => props.setFolder(e.target.value)} />
            </Section>
            <Section title="Компоновка панелей">
              <button onClick={props.resetLayout} className="rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]" style={{ borderColor: "var(--accent-strong)", color: "var(--accent)" }}>Сбросить компоновку</button>
            </Section>
          </div>
        )}
        {props.tab === "accent" && (
          <Section title="Акцентный цвет">
            <div className="flex flex-wrap items-center gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  className={`swatch ${props.accent === a.value ? "on" : ""}`}
                  style={{ background: a.value, color: a.value }}
                  title={a.name}
                  onClick={() => props.setAccent(a.value)}
                />
              ))}
              <input type="text" value={props.accent} onChange={(e) => props.setAccent(e.target.value)} className="ml-2 w-[120px]" />
            </div>
          </Section>
        )}
        {props.tab === "network" && (
          <div className="flex flex-col gap-3">
            <Section title="Целевая сеть">
              <div className="flex flex-col gap-1">
                {props.networks.map((n) => (
                  <button key={n.id} onClick={() => props.setSelectedNetId(n.id)} className={`net-row ${n.id === net.id ? "sel" : ""} flex items-center gap-2 px-2 py-1.5 text-left`}>
                    <Icon name={n.encryption === "OPEN" ? "wifi" : "lock"} size={12} />
                    <span style={{ color: n.id === net.id ? "var(--accent)" : "#d7e7ec" }}>{n.ssid}</span>
                    <span className="ml-auto text-[10px]" style={{ color: "#7b919b" }}>{n.signal} dBm</span>
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Параметры выбранной сети">
              <div className="grid grid-cols-2 gap-2">
                <Field k="SSID"><input type="text" value={net.ssid} onChange={(e) => patchNet({ ssid: e.target.value })} /></Field>
                <Field k="BSSID"><input type="text" value={net.bssid} onChange={(e) => patchNet({ bssid: e.target.value })} /></Field>
                <Field k="Канал"><input type="number" value={net.channel} onChange={(e) => patchNet({ channel: parseInt(e.target.value) || 0 })} /></Field>
                <Field k="Диапазон">
                  <div className="seg">
                    <button className={net.band === "2.4 ГГц" ? "on" : ""} onClick={() => patchNet({ band: "2.4 ГГц" })}>2.4 ГГц</button>
                    <button className={net.band === "5 ГГц" ? "on" : ""} onClick={() => patchNet({ band: "5 ГГц" })}>5 ГГц</button>
                  </div>
                </Field>
                <Field k="Шифрование">
                  <div className="seg flex-wrap">
                    {(["WPA2-PSK / AES", "WPA3-PSK / SAE", "WPA / TKIP", "OPEN"] as Network["encryption"][]).map((enc) => (
                      <button key={enc} className={net.encryption === enc ? "on" : ""} onClick={() => patchNet({ encryption: enc })}>{enc}</button>
                    ))}
                  </div>
                </Field>
                <Field k="Сигнал, dBm"><input type="number" value={net.signal} onChange={(e) => patchNet({ signal: parseInt(e.target.value) || -60, rssi: parseInt(e.target.value) || -60 })} /></Field>
                <Field k="Производитель"><input type="text" value={net.vendor} onChange={(e) => patchNet({ vendor: e.target.value })} /></Field>
                <Field k="IP при подключении"><input type="text" value={net.ip} onChange={(e) => patchNet({ ip: e.target.value })} /></Field>
                <Field k="Шлюз"><input type="text" value={net.gateway} onChange={(e) => patchNet({ gateway: e.target.value })} /></Field>
                <Field k="Маска"><input type="text" value={net.mask} onChange={(e) => patchNet({ mask: e.target.value })} /></Field>
                <Field k="DNS"><input type="text" value={net.dns} onChange={(e) => patchNet({ dns: e.target.value })} /></Field>
                <Field k="MAC клиента"><input type="text" value={net.mac} onChange={(e) => patchNet({ mac: e.target.value })} /></Field>
                <Field k="IPv6"><input type="text" value={net.ipv6} onChange={(e) => patchNet({ ipv6: e.target.value })} /></Field>
                <Field k="Клиентов в сети"><input type="number" value={net.clients} onChange={(e) => patchNet({ clients: parseInt(e.target.value) || 0 })} /></Field>
                <Field k="VLAN"><input type="number" value={net.vlan} onChange={(e) => patchNet({ vlan: parseInt(e.target.value) || 0 })} /></Field>
                <Field k="Найденный пароль"><input type="text" value={net.password} onChange={(e) => patchNet({ password: e.target.value })} /></Field>
              </div>
            </Section>
            <Section title="Уникальная активность сети">
              <div className="grid grid-cols-2 gap-3">
                <Field k="Базовый ↑ (Мбит/с)">
                  <input type="number" step="0.1" value={net.baseUp} onChange={(e) => patchNet({ baseUp: parseFloat(e.target.value) || 0 })} />
                </Field>
                <Field k="Базовый ↓ (Мбит/с)">
                  <input type="number" step="0.1" value={net.baseDown} onChange={(e) => patchNet({ baseDown: parseFloat(e.target.value) || 0 })} />
                </Field>
                <Field k="Уровень шума (0..1)">
                  <input type="number" step="0.05" min={0} max={1} value={net.variance} onChange={(e) => patchNet({ variance: Math.max(0, Math.min(1, parseFloat(e.target.value) || 0)) })} />
                </Field>
                <Field k="Базовый уровень графика (0..50)">
                  <input type="number" step="1" min={0} max={50} value={net.noiseFloor} onChange={(e) => patchNet({ noiseFloor: Math.max(0, Math.min(50, parseInt(e.target.value) || 0)) })} />
                </Field>
              </div>
              <div className="text-[10px]" style={{ color: "var(--text-3)" }}>
                Базовые значения — уровень трафика в IDLE. При активном подборе график получает всплески
                и значения растут пропорционально. Каждая сеть имеет уникальный паттерн.
              </div>
            </Section>
          </div>
        )}
        {props.tab === "popup" && (
          <div className="flex flex-col gap-4">
            <Section title="Когда показывать поп-ап «Совпадение паролей»">
              <Toggle label="Открывать сразу при запуске" value={props.popupOnStart} setValue={props.setPopupOnStart} />
              <Toggle label="Автоматически показать после завершения подбора" value={props.waitForCrack} setValue={props.setWaitForCrack} />
            </Section>
            <Section title="Анимация поп-апа, мс">
              <Range min={80} max={800} step={10} value={props.popupAnimMs} setValue={props.setPopupAnimMs} />
            </Section>
          </div>
        )}
        {props.tab === "notify" && (
          <div className="flex flex-col gap-4">
            <Section title="Положение всплывающих уведомлений">
              <div className="grid grid-cols-2 gap-2">
                {(["tl", "tr", "bl", "br"] as ToastPos[]).map((p) => (
                  <button key={p} onClick={() => props.setToastPos(p)} className={`rounded-sm border px-3 py-2 text-[11px] uppercase tracking-[0.18em] ${props.toastPos === p ? "neon-text" : ""}`} style={{ borderColor: props.toastPos === p ? "var(--accent-strong)" : "rgba(126,172,190,0.25)", color: props.toastPos === p ? "var(--accent)" : "#9ab0b8", background: props.toastPos === p ? "var(--accent-soft)" : "transparent" }}>
                    {p === "tl" ? "Сверху-слева" : p === "tr" ? "Сверху-справа" : p === "bl" ? "Снизу-слева" : "Снизу-справа"}
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Длительность тоста, мс">
              <Range min={800} max={6000} step={100} value={props.toastDuration} setValue={props.setToastDuration} />
            </Section>
            <Section title="Системные уведомления (Tauri)">
              <div className="text-[11px]" style={{ color: "#9ab0b8" }}>
                Программа пытается отправить уведомление через Tauri invoke-handler (<code style={{ color: "var(--accent)" }}>plugin:notification|notify</code> или <code style={{ color: "var(--accent)" }}>show_notification</code>). Если запущено вне Tauri — fallback на Web Notifications. Уведомление приходит со звуком после завершения подбора пароля.
              </div>
              <button onClick={props.testNotify} className="mt-2 inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.18em]" style={{ borderColor: "var(--accent-strong)", color: "var(--accent)" }}>
                <Icon name="chip" size={12} /> Тестовое уведомление
              </button>
            </Section>
          </div>
        )}
        {props.tab === "timings" && (
          <div className="flex flex-col gap-4">
            <Section title="Задержка автопоказа поп-апа, мс">
              <Range min={0} max={5000} step={100} value={props.bootDelayMs} setValue={props.setBootDelayMs} />
            </Section>
            <Section title="Скорость потока попыток, п/с">
              <Range min={20} max={400} step={10} value={props.scanRate} setValue={props.setScanRate} />
            </Section>
            <Section title="Длительность подбора, мс">
              <Range min={1000} max={20000} step={500} value={props.crackDurationMs} setValue={props.setCrackDurationMs} />
            </Section>
            <Section title="Максимум потребления памяти при подборе, МБ">
              <div className="seg flex-wrap">
                {[256, 512, 1024, 2048, 4096, 8192].map((p) => (
                  <button key={p} className={props.ramMax === p ? "on" : ""} onClick={() => props.setRamMax(p)}>
                    {p >= 1024 ? `${p / 1024} ГБ` : `${p} МБ`}
                  </button>
                ))}
              </div>
              <Range min={128} max={16384} step={64} value={props.ramMax} setValue={props.setRamMax} />
              <div className="text-[10px]" style={{ color: "var(--text-3)" }}>
                В IDLE расход памяти держится около 130–160 МБ. Во время подбора плавно подходит к выбранному максимуму.
              </div>
            </Section>
            <Section title="Hover-задержка интерактивных элементов, мс">
              <Range min={40} max={500} step={10} value={props.hoverMs} setValue={props.setHoverMs} />
            </Section>
          </div>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(126,172,190,0.7)" }}>{title}</div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}

function Field({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "#7b919b" }}>{k}</div>
      {children}
    </div>
  )
}

function Toggle({ label, value, setValue }: { label: string; value: boolean; setValue: (b: boolean) => void }) {
  return (
    <button onClick={() => setValue(!value)} className="flex items-center gap-3 text-left">
      <span className="relative inline-block h-[14px] w-[28px] rounded-full" style={{ background: value ? "var(--accent-soft)" : "rgba(126,172,190,0.18)", border: `1px solid ${value ? "var(--accent-strong)" : "rgba(126,172,190,0.25)"}`, transition: "all var(--hover-ms,160ms)" }}>
        <span className="absolute top-[1px] h-[10px] w-[10px] rounded-full" style={{ left: value ? 14 : 2, background: value ? "var(--accent)" : "#9ab0b8", boxShadow: value ? "0 0 6px var(--accent)" : "none", transition: "all var(--hover-ms,160ms)" }} />
      </span>
      <span style={{ color: "#d7e7ec" }}>{label}</span>
    </button>
  )
}

function Range({ min, max, step, value, setValue }: { min: number; max: number; step: number; value: number; setValue: (n: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => setValue(parseInt(e.target.value))} className="neon-range flex-1" />
      <span className="w-[64px] text-right tabular-nums" style={{ color: "var(--accent)" }}>{value}</span>
    </div>
  )
}

// ───────────────── TOAST STACK ─────────────────
function ToastStack({ pos, toasts }: { pos: ToastPos; toasts: { id: number; text: string }[] }) {
  return (
    <div className={`toast-stack ${pos}`}>
      {toasts.map((t) => (
        <div key={t.id} className="toast-card">{t.text}</div>
      ))}
    </div>
  )
}

// ───────────────── HELPERS ─────────────────
function buildIntroLines(net: Network): string[] {
  return [
    `[22:41:02] Инициализация модуля подбора пароля...`,
    `[22:41:02] Целевая сеть: ${net.ssid}`,
    `[22:41:02] BSSID: ${net.bssid}`,
    `[22:41:02] Канал: ${net.channel} / ${net.band}`,
    `[22:41:02] Шифрование: ${net.encryption}`,
    `[22:41:02] Метод: словарь + маска`,
    `[22:41:02] Загружен словарь: common_passwords.txt`,
  ]
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-fA-F0-9]{6})$/.exec(hex.trim())
  if (!m) return null
  const i = parseInt(m[1], 16)
  return { r: (i >> 16) & 255, g: (i >> 8) & 255, b: i & 255 }
}
