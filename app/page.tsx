"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { DevicesView, type DevicesPhase } from "@/components/devices-view"
import { FileManager } from "@/components/file-manager"
import { getNetworkDevices } from "@/lib/devices-data"
import type { FsNode, NetDevice } from "@/lib/devices-data"

// =====================================================================
// СЕТЕВОЙ АНАЛИЗАТОР // ДОСТУП — экранный реквизит для сериала.
// БЕЗОПАСНАЯ программа-болванка. Никаких реальных сетевых вызовов,
// сканирований, brute force или взлома. Все данные — фикция.
// Один файл, без alias-импортов, готов к Tauri/Vite/Next.js.
// =====================================================================

// ───────── ТИПЫ ─────────
type Section = "Сети" | "Подбор" | "Файлы" | "Устройства" | "Журнал" | "Настройки"

type Lang = "ru" | "en" | "es" | "de" | "fr" | "zh"

type ToastPos = "tl" | "tr" | "bl" | "br"

type PanelId = "nav" | "files" | "main" | "cracker" | "connection" | "actions" | "hud"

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
  rssi?: number
  vendor: string
  ip?: string
  mac?: string
  ipv6?: string
  vlan?: number
  mask: string
  gateway: string
  dns: string
  password: string
  clients?: number
  baseUp?: number
  baseDown?: number
  variance?: number
  noiseFloor?: number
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
type FileTreeItem = { label: string; indent?: number; root?: boolean }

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
  es: {
    title: "ANALIZADOR DE RED // ACCESO",
    subtitle: "v2.7.1 / prop build",
    signal: "SEÑAL",
    channel: "CANAL",
    time: "HORA",
    uptime: "UPTIME",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "ACTIVIDAD DE RED",
    settings: "AJUSTES",
    devices: "Dispositivos",
    networks: "Redes",
    crack: "Crack",
    photos: "Archivos",
    journal: "Registro",
    appSettings: "Ajustes",
    fileMgr: "GESTOR DE ARCHIVOS",
    devicesInNet: "DISPOSITIVOS EN RED",
    waiting: "EN ESPERA",
    connected: "CONECTADO",
    cracker: "PASSWORD CRACK",
    quickActions: "ACCIONES RÁPIDAS",
    currentConn: "ENLACE ACTUAL",
    showConnect: "Mostrar diálogo",
    openDevices: "Abrir dispositivos",
    propSettings: "Ajustes de utilería",
    cancel: "Cancelar",
    connect: "Conectar",
    matchTitle: "Coincidencia de contraseña.",
    matchSub: "¿Conectar a la red?",
    status: "ESTADO",
    packets: "PAQUETES",
    errors: "ERRORES",
    folder: "CARPETA",
    network: "RED",
    netConnected: "ENLACE DE RED ESTABLECIDO",
    found: "Encontrado: 28",
  },
  de: {
    title: "NETZWERK-ANALYSATOR // ZUGANG",
    subtitle: "v2.7.1 / prop build",
    signal: "SIGNAL",
    channel: "KANAL",
    time: "ZEIT",
    uptime: "UPTIME",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "NETZAKTIVITÄT",
    settings: "EINSTELLUNGEN",
    devices: "Geräte",
    networks: "Netzwerke",
    crack: "Crack",
    photos: "Dateien",
    journal: "Journal",
    appSettings: "Einstellungen",
    fileMgr: "DATEIMANAGER",
    devicesInNet: "GERÄTE IM NETZ",
    waiting: "BEREIT",
    connected: "VERBUNDEN",
    cracker: "PASSWORT-CRACK",
    quickActions: "SCHNELLAKTIONEN",
    currentConn: "AKTUELLE VERBINDUNG",
    showConnect: "Verbindungsdialog zeigen",
    openDevices: "Geräte öffnen",
    propSettings: "Prop-Einstellungen",
    cancel: "Abbrechen",
    connect: "Verbinden",
    matchTitle: "Passworttreffer.",
    matchSub: "Mit dem Netzwerk verbinden?",
    status: "STATUS",
    packets: "PAKETE",
    errors: "FEHLER",
    folder: "ORDNER",
    network: "NETZWERK",
    netConnected: "NETZVERBINDUNG HERGESTELLT",
    found: "Gefunden: 28",
  },
  fr: {
    title: "ANALYSEUR RÉSEAU // ACCÈS",
    subtitle: "v2.7.1 / prop build",
    signal: "SIGNAL",
    channel: "CANAL",
    time: "HEURE",
    uptime: "UPTIME",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "ACTIVITÉ RÉSEAU",
    settings: "PARAMÈTRES",
    devices: "Appareils",
    networks: "Réseaux",
    crack: "Crack",
    photos: "Fichiers",
    journal: "Journal",
    appSettings: "Paramètres",
    fileMgr: "GESTIONNAIRE DE FICHIERS",
    devicesInNet: "APPAREILS SUR LE RÉSEAU",
    waiting: "EN ATTENTE",
    connected: "CONNECTÉ",
    cracker: "PASSWORD CRACK",
    quickActions: "ACTIONS RAPIDES",
    currentConn: "LIEN ACTUEL",
    showConnect: "Afficher la connexion",
    openDevices: "Ouvrir appareils",
    propSettings: "Paramètres prop",
    cancel: "Annuler",
    connect: "Connecter",
    matchTitle: "Mot de passe trouvé.",
    matchSub: "Se connecter au réseau ?",
    status: "STATUT",
    packets: "PAQUETS",
    errors: "ERREURS",
    folder: "DOSSIER",
    network: "RÉSEAU",
    netConnected: "LIEN RÉSEAU ÉTABLI",
    found: "Trouvé: 28",
  },
  zh: {
    title: "网络分析器 // 访问",
    subtitle: "v2.7.1 / prop build",
    signal: "信号",
    channel: "信道",
    time: "时间",
    uptime: "运行时间",
    cpu: "CPU",
    ram: "RAM",
    netActivity: "网络活动",
    settings: "设置",
    devices: "设备",
    networks: "网络",
    crack: "破解",
    photos: "文件",
    journal: "日志",
    appSettings: "设置",
    fileMgr: "文件管理器",
    devicesInNet: "网络内设备",
    waiting: "待机",
    connected: "已连接",
    cracker: "密码破解",
    quickActions: "快速操作",
    currentConn: "当前连接",
    showConnect: "显示连接窗口",
    openDevices: "打开设备",
    propSettings: "道具设置",
    cancel: "取消",
    connect: "连接",
    matchTitle: "密码匹配。",
    matchSub: "连接到网络？",
    status: "状态",
    packets: "数据包",
    errors: "错误",
    folder: "文件夹",
    network: "网络",
    netConnected: "网络连接已建立",
    found: "已发现: 28",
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

function qualityBySignal(dbm: number): "LOW" | "MID" | "HIGH" {
  if (dbm >= -58) return "HIGH"
  if (dbm >= -72) return "MID"
  return "LOW"
}

function crackPhase(progress: number): "RECON" | "HANDSHAKE" | "KEYSPACE" | "BREACH" {
  if (progress < 0.25) return "RECON"
  if (progress < 0.55) return "HANDSHAKE"
  if (progress < 0.86) return "KEYSPACE"
  return "BREACH"
}

function cinematicEventLine(
  ts: string,
  phase: ReturnType<typeof crackPhase>,
  net: Network,
  attemptsBase: number,
): string {
  const eventsByPhase: Record<ReturnType<typeof crackPhase>, string[]> = {
    RECON: [
      `Скан beacon-кадров: ${net.bssid}`,
      `Калибровка шума эфира: ${Math.max(1, Math.abs(net.signal) - 40)} dB`,
      `Профиль точки: ${net.vendor}`,
      `Тепловая карта пакетов обновлена`,
      `Срез эфира (канал ${net.channel} / ${net.band})\n  • frames: ${(3800 + (attemptsBase % 900)).toLocaleString("ru-RU")}\n  • retries: ${(120 + (attemptsBase % 90)).toLocaleString("ru-RU")}\n  • beacons: ${(40 + (attemptsBase % 18)).toLocaleString("ru-RU")}\n  • noise floor: -${92 + (attemptsBase % 4)} dBm\n  • rssi avg: ${net.signal} dBm (${qualityBySignal(net.signal)})`,
    ],
    HANDSHAKE: [
      `Перехват EAPOL 4-way handshake... OK`,
      `Фильтр PMKID: ${fakeHash(attemptsBase + net.channel).slice(0, 6)}`,
      `Стабилизация канала ${net.channel} (${net.band})`,
      `Replay counter синхронизирован`,
      `Handshake trace (EAPOL)\n  [M1] nonce_ap=0x${fakeHash(attemptsBase + 11)}  replay=${(attemptsBase % 41) + 10}\n  [M2] nonce_sta=0x${fakeHash(attemptsBase + 17)}  mic=0x${fakeHash(attemptsBase + 19)}\n  [M3] gtk=•••  rsn=OK  keyver=2\n  [M4] ack=OK  status=COMPLETE`,
    ],
    KEYSPACE: [
      `GPU matrix online: ${600 + (attemptsBase % 280)} cores`,
      `Mask-engine: ?l?l?l?d?d?d + custom wordlist`,
      `Entropy window: ${(2.1 + (attemptsBase % 13) / 10).toFixed(1)} bits/symbol`,
      `Приоритет: ${net.ssid.toLowerCase().replace(/\s+/g, "_")}_****`,
      `Keyspace report\n  • candidates queued: ${(2200000 + (attemptsBase % 900000)).toLocaleString("ru-RU")}\n  • ruleset: hybrid(wordlist, mask)\n  • gpu: sm_${(70 + (attemptsBase % 12))}  mem=${(6 + (attemptsBase % 7))}GB  lanes=${(attemptsBase % 4) + 1}\n  • checkpoint: ${(attemptsBase % 97)}%  reject ${(attemptsBase % 15)}.${(attemptsBase % 9)}%`,
    ],
    BREACH: [
      `Финальный проход keyspace...`,
      `Collision rank: #${(attemptsBase % 19) + 1}`,
      `Сверка контрольной суммы: 0x${fakeHash(attemptsBase + 77)}`,
      `Декодирование результата...`,
      `Finalization\n  • verify: PMK/PMKID → OK\n  • checksum: 0x${fakeHash(attemptsBase + 77)}\n  • session: ${net.ssid}:${net.bssid.replace(/:/g, "")}:${net.channel}\n  • status: READY_TO_REPORT`,
    ],
  }
  const pool = eventsByPhase[phase]
  const event = pool[Math.floor(Math.random() * pool.length)]
  return `[${ts}] [${phase}] ${event}`
}

function cinematicAttemptLine(
  ts: string,
  net: Network,
  candidate: string,
  hash: string,
  phase: ReturnType<typeof crackPhase>,
  attemptNo: number,
): string {
  const signalTag = qualityBySignal(net.signal)
  const phasePrefix =
    phase === "RECON" ? "probe" :
    phase === "HANDSHAKE" ? "hs" :
    phase === "KEYSPACE" ? "gpu" : "final"
  const vector = (attemptNo % 7) + 1
  return `[${ts}] #${attemptNo.toString().padStart(7, "0")} | ${phasePrefix}:${vector} | ${signalTag} | ${candidate}  ::  0x${hash}`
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

// ───────── Cookies helpers ─────────
function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null
  const m = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1")}=([^;]*)`))
  return m ? decodeURIComponent(m[1]!) : null
}
function setCookie(name: string, value: string, days = 365) {
  if (typeof document === "undefined") return
  const maxAge = days * 24 * 60 * 60
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`
}
function deleteCookie(name: string) {
  if (typeof document === "undefined") return
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`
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

  // UI scale (html font-size)
  const [fontScale, setFontScale] = useState(1)

  // Сети
  const [networks, setNetworks] = useState<Network[]>(DEFAULT_NETWORKS)
  const [selectedNetId, setSelectedNetId] = useState<string>("home")
  const selectedNet = useMemo(
    () => networks.find((n) => n.id === selectedNetId) || networks[0],
    [networks, selectedNetId],
  )

  // Раздел (по умолчанию — первый пункт навигации)
  const [section, setSection] = useState<Section>("Сети")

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
  const [footerHeight, setFooterHeight] = useState(26)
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
  const [networkFiles, setNetworkFiles] = useState<Record<string, FileTreeItem[]>>(() =>
    Object.fromEntries(DEFAULT_NETWORKS.map((n) => [n.id, FILES.map((f) => ({ ...f }))])),
  )

  // ───── Layout панелей ─────
  // resize колонок (X) и панелей (Y)
  const [colLeftPx, setColLeftPx] = useState(240)
  const [colRightPx, setColRightPx] = useState(360)
  const [panelWeights, setPanelWeights] = useState<Record<PanelId, number>>(() => ({
    nav: 1,
    files: 1,
    main: 1,
    cracker: 1,
    connection: 1,
    hud: 1,
    actions: 1,
  }))

  const [panelStates, setPanelStates] = useState<Record<PanelId, PanelState>>({
    nav: "visible",
    files: "visible",
    main: "visible",
    cracker: "visible",
    connection: "visible",
    hud: "hidden",
    actions: "hidden", // по умолчанию скрыта
  })
  const [maximizedId, setMaximizedId] = useState<PanelId | null>(null)
  const [cols, setCols] = useState<PanelId[][]>([
    ["nav", "files"],
    ["main", "cracker"], // терминал по центру снизу
    ["connection", "hud", "actions"],
  ])
  const [draggingPanel, setDraggingPanel] = useState<PanelId | null>(null)
  const [dropTarget, setDropTarget] = useState<{ col: number; index: number } | null>(null)

  // ───── Bottom dock (как в IDE): "cracker" может уходить вниз во всю ширину ─────
  const dockDragRef = useRef<{ startY: number; startH: number } | null>(null)
  const dockedCrackerH = useMemo(() => {
    const raw = panelWeights.cracker ?? 1
    const base = raw < 60 ? 220 : raw
    return Math.max(140, Math.min(520, base))
  }, [panelWeights.cracker])

  // Drawer настроек
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<"general" | "accent" | "network" | "popup" | "notify" | "timings">("general")
  const networkDevices = useMemo(() => getNetworkDevices(selectedNetId), [selectedNetId])
  const devicesPhase: DevicesPhase = connected
    ? "connected"
    : crackState === "running" || crackState === "paused"
    ? "scanning"
    : "disconnected"
  const selectedNetworkFiles = networkFiles[selectedNetId] ?? FILES

  // ───── Связка "Файлы" (левая панель) ↔ FileManager ─────
  const [fmByNet, setFmByNet] = useState<Record<string, { deviceId: string | null; path: string[] }>>({})
  const fmDeviceId = fmByNet[selectedNetId]?.deviceId ?? null
  const fmPath = fmByNet[selectedNetId]?.path ?? []
  const setFmDeviceId = (id: string | null) =>
    setFmByNet((cur) => ({ ...cur, [selectedNetId]: { deviceId: id, path: [] } }))
  const setFmPath = (p: string[]) =>
    setFmByNet((cur) => ({ ...cur, [selectedNetId]: { deviceId: fmDeviceId, path: p } }))

  // ───── загрузка из localStorage ─────
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = getCookie("prop_state")
      if (!raw) return
      const o = JSON.parse(raw)
      if (typeof o.lang === "string") setLang(o.lang)
      if (typeof o.accent === "string") setAccent(o.accent)
      if (typeof o.fontScale === "number") setFontScale(o.fontScale)
      if (Array.isArray(o.networks)) setNetworks(o.networks)
      if (typeof o.selectedNetId === "string") setSelectedNetId(o.selectedNetId)
      if (typeof o.popupAnimMs === "number") setPopupAnimMs(o.popupAnimMs)
      if (typeof o.popupOnStart === "boolean") setPopupOnStart(o.popupOnStart)
      if (typeof o.waitForCrack === "boolean") setWaitForCrack(o.waitForCrack)
      if (typeof o.toastPos === "string") setToastPos(o.toastPos)
      if (typeof o.toastDuration === "number") setToastDuration(o.toastDuration)
      if (typeof o.hoverMs === "number") setHoverMs(o.hoverMs)
      if (typeof o.bootDelayMs === "number") setBootDelayMs(o.bootDelayMs)
      if (typeof o.footerHeight === "number") setFooterHeight(Math.max(20, Math.min(60, o.footerHeight)))
      if (typeof o.scanRate === "number") setScanRate(o.scanRate)
      if (typeof o.crackDurationMs === "number") setCrackDurationMs(o.crackDurationMs)
      if (typeof o.ramMax === "number") setRamMax(o.ramMax)
      if (typeof o.filesUnlocked === "boolean") setFilesUnlocked(o.filesUnlocked)
      if (o.panelStates) setPanelStates({ ...{ nav: "visible", files: "visible", main: "visible", cracker: "visible", connection: "visible", hud: "hidden", actions: "hidden" }, ...o.panelStates })
      if (Array.isArray(o.cols)) setCols(o.cols)
      if (typeof o.folder === "string") setFolder(o.folder)
      if (o.networkFiles && typeof o.networkFiles === "object") setNetworkFiles(o.networkFiles)
      if (typeof o.colLeftPx === "number") setColLeftPx(o.colLeftPx)
      if (typeof o.colRightPx === "number") setColRightPx(o.colRightPx)
      if (o.panelWeights && typeof o.panelWeights === "object") setPanelWeights((cur) => ({ ...cur, ...o.panelWeights }))
      if (o.fmByNet && typeof o.fmByNet === "object") setFmByNet(o.fmByNet)
    } catch {}
  }, [])

  // сохранение
  useEffect(() => {
    if (typeof window === "undefined") return
    const blob = {
      lang, accent, networks, selectedNetId,
      fontScale,
      popupAnimMs, popupOnStart, waitForCrack,
      toastPos, toastDuration, hoverMs, bootDelayMs, footerHeight,
      scanRate, crackDurationMs, ramMax, filesUnlocked,
      panelStates, cols, folder, networkFiles,
      colLeftPx, colRightPx, panelWeights,
      fmByNet,
    }
    try { setCookie("prop_state", JSON.stringify(blob)) } catch {}
  }, [lang, accent, networks, selectedNetId, fontScale, popupAnimMs, popupOnStart, waitForCrack, toastPos, toastDuration, hoverMs, bootDelayMs, footerHeight, scanRate, crackDurationMs, ramMax, filesUnlocked, panelStates, cols, folder, networkFiles, colLeftPx, colRightPx, panelWeights, fmByNet])

  useEffect(() => {
    if (typeof document === "undefined") return
    const px = Math.max(12, Math.min(20, 16 * fontScale))
    document.documentElement.style.fontSize = `${px}px`
  }, [fontScale])

  function resetAllSettings() {
    deleteCookie("prop_state")
    deleteCookie("prop_table_cols_devices")
    deleteCookie("prop_table_cols_networks")
    setLang("ru")
    setAccent(ACCENTS[0].value)
    setFontScale(1)
    setNetworks(DEFAULT_NETWORKS)
    setSelectedNetId("home")
    setPopupAnimMs(280)
    setPopupOnStart(false)
    setWaitForCrack(true)
    setToastPos("br")
    setToastDuration(2600)
    setHoverMs(160)
    setBootDelayMs(1100)
    setFooterHeight(26)
    setScanRate(120)
    setCrackDurationMs(8000)
    setRamMax(1024)
    setFilesUnlocked(false)
    resetLayout()
    setFolder("C:\\Users\\Public\\Documents")
    setNetworkFiles(Object.fromEntries(DEFAULT_NETWORKS.map((n) => [n.id, FILES.map((f) => ({ ...f }))])))
    setColLeftPx(240)
    setColRightPx(360)
    setPanelWeights({ nav: 1, files: 1, main: 1, cracker: 1, connection: 1, hud: 1, actions: 1 })
  }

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
      const baseUp = selectedNet.baseUp ?? 0.6
      const baseDown = selectedNet.baseDown ?? 0.3
      const upBoost = isWorking ? 1 + Math.random() * 4 : 1
      const downBoost = isWorking ? 1 + Math.random() * 1.6 : 1
      const upJitter = (Math.random() - 0.5) * 2 * v
      const downJitter = (Math.random() - 0.5) * 1.2 * v
      setLinkUp(Math.max(0.05, +(baseUp * upBoost + upJitter).toFixed(2)))
      setLinkDown(Math.max(0.02, +(baseDown * downBoost + downJitter).toFixed(2)))
    }, 500)
    return () => clearInterval(tm)
  }, [crackState, selectedNet.id, selectedNet.baseUp, selectedNet.baseDown, selectedNet.variance, selectedNet.noiseFloor])

  // ───── ПОДБОР ПАРОЛЯ ─────
  function buildIntroLinesFor(net: Network): string[] {
    const ts = `[${nowStamp(new Date())}]`
    return [
      `${ts} ─────────────────────────────────────────────────────────────────────────────`,
      `${ts}  TERMINAL :: WPA/WPA2 access module`,
      `${ts}  target: ${net.ssid}    bssid: ${net.bssid}    ch: ${net.channel}/${net.band}    enc: ${net.encryption}`,
      `${ts} ─────────────────────────────────────────────────────────────────────────────`,
      `${ts} Инициализация модуля подбора пароля...`,
      `${ts} Целевая сеть: ${net.ssid}`,
      `${ts} BSSID: ${net.bssid}`,
      `${ts} Канал: ${net.channel} / ${net.band}`,
      `${ts} Шифрование: ${net.encryption}`,
      `${ts} Уровень сигнала: ${net.signal} dBm (${qualityBySignal(net.signal)})`,
      `${ts} Производитель AP: ${net.vendor}`,
      `${ts} Метод: словарь + маска`,
      `${ts} Загружен словарь: common_passwords.txt`,
      `${ts} Загружено слов: ${(1800000 + (net.channel * 47000)).toLocaleString("ru-RU")}`,
      `${ts} Правила: leet-subst, append-year, append-suffix, ssid-hint`,
      `${ts} Поток: ${Math.max(1, Math.round(scanRate / 40))} worker threads  |  буфер: ring(512)`,
      `${ts} Режим: MINIMAL IMPACT TRACE`,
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
        const elapsedNow = crackElapsedRef.current + Math.max(0, Date.now() - crackStartRef.current)
        const progress = Math.min(1, elapsedNow / Math.max(1, crackDurationMs))
        const phase = crackPhase(progress)
        for (let i = 0; i < perTick; i++) {
          const cand = randomCandidate(selectedNet.ssid)
          const idx = (out.length + i + attempts + 1) * 977
          const attemptNo = attempts + i + 1
          // чаще подмешиваем "широкие" блоки как в реальном терминале
          const shouldEmitEvent = i === 0 && Math.random() < 0.48
          if (shouldEmitEvent) {
            out.push(cinematicEventLine(tt, phase, selectedNet, attempts + out.length))
          }
          // периодически вставляем большой диагностический блок (ширина + многострочность)
          if (i === 0 && attemptNo % 140 === 0) {
            const q = qualityBySignal(selectedNet.signal)
            out.push(
              `[${tt}] [DIAG] snapshot\n` +
              `  ssid=${selectedNet.ssid}  bssid=${selectedNet.bssid}  ch=${selectedNet.channel}  band=${selectedNet.band}  enc=${selectedNet.encryption}\n` +
              `  rssi=${selectedNet.signal} dBm (${q})  noise=-${92 + (attemptNo % 4)} dBm  snr=${Math.max(6, 20 + (attemptNo % 12))} dB\n` +
              `  pipeline: recon → handshake → keyspace → breach\n` +
              `  wordlist: common_passwords.txt  + rules(leetsubst, year, suffix, ssid-hint)\n` +
              `  io: ring(512)  flush=on  checkpoint=${attemptNo.toString().padStart(7, "0")}`,
            )
          }
          out.push(cinematicAttemptLine(tt, selectedNet, cand, fakeHash(idx), phase, attemptNo))
        }
        // Ограничим длину буфера, чтобы не съедать память (учитываем большие блоки)
        if (out.length > 420) return out.slice(out.length - 420)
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
      next.push(`[${nowStamp(new Date())}] [RECON] Запуск trace / phase=RECON`)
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
    setCols([["nav", "files"], ["main", "cracker"], ["connection", "hud", "actions"]])
    setPanelStates({ nav: "visible", files: "visible", main: "visible", cracker: "visible", connection: "visible", hud: "hidden", actions: "hidden" })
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
    hud: "ДОП. МЕТРИКИ",
  }

  // Список скрытых панелей для нижнего bar
  const hiddenPanels: PanelId[] = (Object.keys(panelStates) as PanelId[]).filter((id) => panelStates[id] === "hidden")

  const [headerHiddenKeys, setHeaderHiddenKeys] = useState<string[]>([])
  const [footerOverflow, setFooterOverflow] = useState(false)
  const hudShouldShow = headerHiddenKeys.length > 0 || footerOverflow

  useEffect(() => {
    // при переполнении HUD — показываем правую панель автоматически
    if (hudShouldShow) setPanelStates((s) => (s.hud === "visible" ? s : { ...s, hud: "visible" }))
  }, [hudShouldShow])

  // ресайз высоты нижнего dock-панеля (cracker)
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dockDragRef.current
      if (!d) return
      const dy = d.startY - e.clientY
      const next = Math.max(140, Math.min(520, d.startH + dy))
      setPanelWeights((cur) => ({ ...cur, cracker: next }))
    }
    const onUp = () => {
      if (!dockDragRef.current) return
      dockDragRef.current = null
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [])

  return (
    <div className="root-shell text-[12px] tracking-wide" style={{ color: "#d7e7ec" }}>
      {/* фон */}
      <div className="bg-grid" />
      <div className="bg-vignette" />
      <div className="bg-scanlines" />

      <div className="app-viewport flex h-[100dvh] w-[100dvw] flex-col">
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
          onHudKeysChange={setHeaderHiddenKeys}
        />

        {/* ───── РАБОЧАЯ ОБЛАСТЬ ───── */}
        <div className="relative min-h-0 flex-1 overflow-hidden p-2">
          {maximizedId ? (
            <div className="h-full w-full">
              {renderPanel(maximizedId, true)}
            </div>
          ) : (
            <div className="relative flex h-full min-h-0 w-full flex-col">
              {(() => {
                const active = cols.map((panels, idx) => ({ idx, panels })).filter(({ panels }) => panels.some((p) => panelStates[p] === "visible"))
                const template =
                  active.length === 3
                    ? `${Math.max(180, Math.min(520, colLeftPx))}px minmax(0, 1fr) ${Math.max(260, Math.min(640, colRightPx))}px`
                    : `repeat(${Math.max(1, active.length)}, minmax(0, 1fr))`

                // "как в IDE": нижняя панель (cracker) перекрывает боковые, растягиваясь на всю ширину,
                // но только если есть обе боковые колонки и "cracker" реально находится снизу по центру.
                const dockCracker =
                  active.length === 3 &&
                  panelStates.cracker === "visible" &&
                  cols[1]?.includes("cracker") &&
                  cols[1]?.some((p) => p !== "cracker" && panelStates[p] === "visible")

                const colsForGrid: { idx: number; panels: PanelId[] }[] = dockCracker
                  ? active.map(({ idx, panels }) => ({
                      idx,
                      panels: idx === 1 ? panels.filter((p) => p !== "cracker") : panels,
                    }))
                  : active

                return (
                  <>
                    <div className="relative min-h-0 flex-1">
                      <div className="grid h-full min-h-0 w-full" style={{ gridTemplateColumns: template, gap: "var(--panel-gap)" }}>
                        {colsForGrid.map(({ idx, panels }) => (
                        <DropColumn
                          key={idx}
                          colIndex={idx}
                          panels={panels}
                          visibleSet={panelStates}
                          draggingPanel={draggingPanel}
                          dropTarget={dropTarget}
                          setDropTarget={setDropTarget}
                          endDrag={endPanelDrag}
                          renderPanel={(id) => renderPanel(id, false)}
                          weights={panelWeights}
                          setWeights={setPanelWeights}
                        />
                      ))}
                      </div>
                      {active.length === 3 && (
                        <GridColumnResizers
                          leftPx={colLeftPx}
                          rightPx={colRightPx}
                          setLeftPx={setColLeftPx}
                          setRightPx={setColRightPx}
                        />
                      )}
                    </div>

                    {dockCracker && (
                      <div className="relative mt-[var(--panel-gap)] w-full" style={{ height: `${dockedCrackerH}px` }}>
                        {/* ручка ресайза dock-панели */}
                        <div
                          className="absolute left-0 right-0 -top-[6px] h-3 cursor-row-resize"
                          onMouseDown={(e) => {
                            dockDragRef.current = { startY: e.clientY, startH: dockedCrackerH }
                            document.body.style.cursor = "row-resize"
                            document.body.style.userSelect = "none"
                          }}
                          aria-hidden="true"
                        />
                        {renderPanel("cracker", false)}
                      </div>
                    )}
                  </>
                )
              })()}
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
          footerHeight={footerHeight}
          onOverflowChange={setFooterOverflow}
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
          fontScale={fontScale} setFontScale={setFontScale}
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
          footerHeight={footerHeight} setFooterHeight={setFooterHeight}
          scanRate={scanRate} setScanRate={setScanRate}
          crackDurationMs={crackDurationMs} setCrackDurationMs={setCrackDurationMs}
          ramMax={ramMax} setRamMax={setRamMax}
          // misc
          folder={folder} setFolder={setFolder}
          networkFiles={networkFiles}
          setNetworkFiles={setNetworkFiles}
          resetLayout={resetLayout}
          resetAll={resetAllSettings}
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
        {id === "files" && (
          <FilesPanel
            devices={networkDevices}
            deviceId={fmDeviceId}
            path={fmPath}
          />
        )}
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
            pushToast={pushToast}
            filesUnlocked={filesUnlocked}
            devices={networkDevices}
            networkSsid={selectedNet.ssid}
            devicesPhase={devicesPhase}
            setSection={(s) => { setSection(s); if (s === "Файлы") setFilesNotifyDot(false) }}
            fm={{
              deviceId: fmDeviceId,
              setDeviceId: setFmDeviceId,
              path: fmPath,
              setPath: setFmPath,
            }}
            settings={{
              tab: settingsTab,
              setTab: setSettingsTab,
              lang,
              setLang,
              fontScale,
              setFontScale,
              accent,
              setAccent,
              networks,
              setNetworks,
              selectedNetId,
              setSelectedNetId,
              popupOnStart,
              setPopupOnStart,
              waitForCrack,
              setWaitForCrack,
              popupAnimMs,
              setPopupAnimMs,
              toastPos,
              setToastPos,
              toastDuration,
              setToastDuration,
              hoverMs,
              setHoverMs,
              bootDelayMs,
              setBootDelayMs,
              footerHeight,
              setFooterHeight,
              scanRate,
              setScanRate,
              crackDurationMs,
              setCrackDurationMs,
              ramMax,
              setRamMax,
              folder,
              setFolder,
              networkFiles,
              setNetworkFiles,
              resetLayout,
              resetAll: resetAllSettings,
              testNotify: async () => {
                const r = await tauriNotify("Тест уведомления", "Если вы это видите — звук и системное уведомление работают.")
                playBeep()
                pushToast(`Уведомление: ${r === "tauri" ? "Tauri" : r === "web" ? "Web" : "недоступно"}`)
              },
            }}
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
        {id === "hud" && (
          <HudOverflowPanel
            t={t}
            net={selectedNet}
            now={now}
            uptimeStr={now ? `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` : "--:--:--"}
            cpu={cpu}
            ram={ram}
            ramMax={ramMax}
            chart={chartData}
            accent={accent}
            linkUp={linkUp}
            linkDown={linkDown}
            crackState={crackState}
            headerHiddenKeys={headerHiddenKeys}
            subtitle={t.subtitle}
            footerOverflow={footerOverflow}
          />
        )}
      </PanelShell>
    )
  }
}

// ───────────────── HEADER ─────────────────
function Header({
  t, now, cpu, ram, ramMax, chart, accent, onOpenSettings, uptimeStr, net, linkUp, linkDown, crackState,
  onHudKeysChange,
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
  onHudKeysChange?: (keys: string[]) => void
}) {
  const timeStr = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` : "--:--:--"
  const ramPct = Math.min(100, Math.round((ram / Math.max(1, ramMax)) * 100))
  const cpuStrong = cpu >= 70
  const ramStrong = ramPct >= 70
  const headerRef = useRef<HTMLElement | null>(null)
  const measureRef = useRef<HTMLDivElement | null>(null)
  const widthsRef = useRef<Record<string, number>>({})
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([])
  const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys])
  const pendingRef = useRef<number | null>(null)
  const lastAppliedRef = useRef<string>("")

  const measureWidths = useCallback(() => {
    const root = measureRef.current
    if (!root) return
    const next: Record<string, number> = {}
    const nodes = root.querySelectorAll<HTMLElement>("[data-hudkey]")
    nodes.forEach((n) => {
      const k = n.dataset.hudkey
      if (!k) return
      next[k] = Math.ceil(n.getBoundingClientRect().width)
    })
    widthsRef.current = next
  }, [])

  const computeHidden = useCallback((avail: number, prevHiddenCount: number): string[] => {
    // порядок "исчезновения" (сначала слева самые "дальние" / менее важные)
    // при сильном сжатии убираем всё, кроме лого (title) и кнопки настроек (gear)
    const hideOrder = [
      "ram",
      "cpu",
      "uptime",
      "channel",
      "signal",
      "subtitle",
      "spark",
      "down",
      "activityLabel",
      "up",
      "time",
    ]

    const w = widthsRef.current
    const base = (w.logo ?? 0) + (w.gear ?? 0)
    const allKeys = hideOrder.slice()
    const hidden = new Set<string>()

    // немного "запаса", чтобы не дёргалось на границе (чуть сложнее вернуть обратно)
    const hysteresis = prevHiddenCount > 0 ? 18 : 6

    const total = () => {
      let sum = base
      for (const k of allKeys) {
        if (hidden.has(k)) continue
        sum += w[k] ?? 0
      }
      return sum
    }

    while (total() > avail - hysteresis && hidden.size < allKeys.length) {
      hidden.add(hideOrder[hidden.size]!)
    }

    return Array.from(hidden)
  }, [])

  const scheduleRecalc = useCallback(() => {
    const el = headerRef.current
    if (!el) return

    if (pendingRef.current) window.clearTimeout(pendingRef.current)
    pendingRef.current = window.setTimeout(() => {
      pendingRef.current = null
      measureWidths()
      const avail = Math.floor(el.clientWidth)
      const nextHidden = computeHidden(avail, hiddenKeys.length)
      const sig = nextHidden.slice().sort().join("|")
      if (sig === lastAppliedRef.current) return
      lastAppliedRef.current = sig
      setHiddenKeys(nextHidden)
      onHudKeysChange?.(nextHidden)
    }, 70)
  }, [computeHidden, hiddenKeys.length, measureWidths, onHudKeysChange])

  useEffect(() => {
    scheduleRecalc()
    const el = headerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => scheduleRecalc())
    ro.observe(el)
    return () => {
      ro.disconnect()
      if (pendingRef.current) window.clearTimeout(pendingRef.current)
    }
  }, [scheduleRecalc])

  // при изменении данных (таймер/метрики) ширины могут слегка меняться
  useEffect(() => {
    scheduleRecalc()
  }, [scheduleRecalc, timeStr, cpu, ram, net.signal, net.channel, net.band, linkUp, linkDown, t.subtitle])

  return (
    <header
      ref={headerRef}
      className="hud-header flex h-10 shrink-0 flex-nowrap items-center gap-3 overflow-hidden border-b px-2 text-[10px] uppercase tracking-[0.14em] sm:px-3 sm:gap-4 sm:text-[10px] sm:tracking-[0.18em] lg:px-4 lg:text-[11px] lg:tracking-[0.2em]"
    >
      {/* скрытый измеритель ширин сегментов (не влияет на layout) */}
      <div ref={measureRef} className="pointer-events-none absolute -left-[99999px] top-0 opacity-0">
        <div className="hud-header flex h-10 flex-nowrap items-center gap-3 px-2 text-[10px] uppercase tracking-[0.14em] sm:px-3 sm:gap-4 sm:text-[10px] sm:tracking-[0.18em] lg:px-4 lg:text-[11px] lg:tracking-[0.2em]">
          <div data-hudkey="logo" className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full" />
            <span className="font-bold">{t.title}</span>
          </div>
          <span data-hudkey="subtitle">{t.subtitle}</span>
          <span data-hudkey="signal">{t.signal} {net.signal} dBm</span>
          <span data-hudkey="channel">{t.channel} {net.channel} / {net.band}</span>
          <span data-hudkey="time">{t.time} {timeStr}</span>
          <span data-hudkey="uptime">{t.uptime} {uptimeStr}</span>
          <span data-hudkey="cpu">{t.cpu} {cpu}%</span>
          <span data-hudkey="ram">{t.ram} {ram}/{ramMax}</span>
          <span data-hudkey="activityLabel">{t.netActivity}</span>
          <span data-hudkey="spark">spark</span>
          <span data-hudkey="up">↑ {linkUp.toFixed(1)} Мбит/с</span>
          <span data-hudkey="down">↓ {linkDown.toFixed(1)} Мбит/с</span>
          <button data-hudkey="gear" className="hud-btn"><Icon name="gear" size={14} /></button>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-2 overflow-hidden">
        <div className="h-1.5 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
        <span className="min-w-0 truncate font-bold" style={{ color: "var(--text)" }}>{t.title}</span>
        {!hiddenSet.has("subtitle") && (
          <span className="hidden sm:inline truncate" style={{ color: "var(--text-3)" }}>{t.subtitle}</span>
        )}
      </div>
      {!hiddenSet.has("signal") && (
        <>
          <span className="hud-sep hidden sm:inline" />
          <div className="flex items-center gap-2">
            <span style={{ color: "var(--text-3)" }}>{t.signal}</span>
            <Bars n={signalBars(net.signal)} accent={accent} />
            <span className="neon-text tabnum">{net.signal} dBm</span>
          </div>
        </>
      )}

      {!hiddenSet.has("channel") && (
        <>
          <span className="hud-sep hidden md:inline" />
          <div className="hidden md:flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.channel}</span><span className="tabnum">{net.channel} / {net.band}</span></div>
        </>
      )}

      {!hiddenSet.has("time") && (
        <>
          <span className="hud-sep hidden sm:inline" />
          <div className="flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.time}</span><span className="tabnum">{timeStr}</span></div>
        </>
      )}

      {!hiddenSet.has("uptime") && (
        <>
          <span className="hud-sep hidden lg:inline" />
          <div className="hidden lg:flex items-center gap-2"><span style={{ color: "var(--text-3)" }}>{t.uptime}</span><span className="tabnum">{uptimeStr}</span></div>
        </>
      )}

      {!hiddenSet.has("cpu") && (
        <>
          <span className="hud-sep hidden lg:inline" />
          <div className="hidden lg:flex items-center gap-2">
            <span style={{ color: "var(--text-3)" }}>{t.cpu}</span>
            <span className={`tabnum ${cpuStrong ? "neon-text" : ""}`} style={{ color: cpuStrong ? "var(--accent)" : "var(--text)" }}>{cpu}%</span>
            <Meter value={cpu} max={100} accent={accent} />
          </div>
        </>
      )}

      {!hiddenSet.has("ram") && (
        <>
          <div className="hidden lg:flex items-center gap-2">
            <span style={{ color: "var(--text-3)" }}>{t.ram}</span>
            <span className={`tabnum ${ramStrong ? "neon-text" : ""}`} style={{ color: ramStrong ? "var(--accent)" : "var(--text)" }} title={`${ram} / ${ramMax} МБ`}>
              {ram} / {ramMax >= 1024 ? `${(ramMax / 1024).toFixed(1)} ГБ` : `${ramMax} МБ`}
            </span>
            <Meter value={ramPct} max={100} accent={accent} />
          </div>
        </>
      )}

      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        {!hiddenSet.has("activityLabel") && (
          <span className="hidden md:inline text-[10px]" style={{ color: "var(--text-3)" }}>{t.netActivity}</span>
        )}
        {!hiddenSet.has("spark") && (
          <span className="hidden lg:inline"><Sparkline data={chart} accent={accent} /></span>
        )}
        {!hiddenSet.has("up") && (
          <span className={`tabnum ${crackState === "running" ? "neon-text" : ""}`} style={{ color: crackState === "running" ? "var(--accent)" : "var(--text)" }}>
            ↑ {linkUp.toFixed(1)} Мбит/с
          </span>
        )}
        {!hiddenSet.has("down") && (
          <span className="tabnum hidden sm:inline" style={{ color: "var(--text-2)" }}>↓ {linkDown.toFixed(1)} Мбит/с</span>
        )}
        <button
          onClick={onOpenSettings}
          className="hud-btn ml-1 sm:ml-2"
          title="Настройки"
          aria-label="Настройки"
        >
          <Icon name="gear" size={14} />
        </button>
      </div>
    </header>
  )
}

function HudOverflowPanel({
  t,
  net,
  now,
  uptimeStr,
  cpu,
  ram,
  ramMax,
  chart,
  accent,
  linkUp,
  linkDown,
  crackState,
  headerHiddenKeys,
  subtitle,
  footerOverflow,
}: {
  t: Record<string, string>
  net: Network
  now: Date | null
  uptimeStr: string
  cpu: number
  ram: number
  ramMax: number
  chart: number[]
  accent: string
  linkUp: number
  linkDown: number
  crackState: CrackState
  headerHiddenKeys: string[]
  subtitle: string
  footerOverflow: boolean
}) {
  const timeStr = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}` : "--:--:--"
  const ramPct = Math.min(100, Math.round((ram / Math.max(1, ramMax)) * 100))
  const cpuStrong = cpu >= 70
  const ramStrong = ramPct >= 70

  const hidden = useMemo(() => new Set(headerHiddenKeys), [headerHiddenKeys])
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-auto px-3 py-3 text-[12px]">
      <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(126,172,190,0.7)" }}>
        {headerHiddenKeys.length > 0 || footerOverflow ? "Перенесено из HUD bar" : "HUD bar"}
      </div>

      {(hidden.has("subtitle") || headerHiddenKeys.length > 0) && (
        <div className="rounded-[2px] border px-2 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
          <div className="mb-1 text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(126,172,190,0.7)" }}>Версия</div>
          <div className="tabnum" style={{ color: "var(--text-2)" }}>{subtitle}</div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {(hidden.has("signal") || footerOverflow) && <KV k={t.signal} v={`${net.signal} dBm`} accent />}
        {(hidden.has("channel") || footerOverflow) && <KV k={t.channel} v={`${net.channel} / ${net.band}`} />}
        {(hidden.has("time") || footerOverflow) && <KV k={t.time} v={timeStr} />}
        {(hidden.has("uptime") || footerOverflow) && <KV k={t.uptime} v={uptimeStr} />}
      </div>

      {(hidden.has("cpu") || hidden.has("ram") || footerOverflow) && (
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-[2px] border px-2 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
          <div className="mb-1 text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(126,172,190,0.7)" }}>{t.cpu}</div>
          <div className="flex items-center gap-2">
            <span className={`tabnum ${cpuStrong ? "neon-text" : ""}`} style={{ color: cpuStrong ? "var(--accent)" : "var(--text)" }}>{cpu}%</span>
            <Meter value={cpu} max={100} accent={accent} />
          </div>
        </div>
        <div className="rounded-[2px] border px-2 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
          <div className="mb-1 text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(126,172,190,0.7)" }}>{t.ram}</div>
          <div className="flex items-center gap-2">
            <span className={`tabnum ${ramStrong ? "neon-text" : ""}`} style={{ color: ramStrong ? "var(--accent)" : "var(--text)" }}>
              {ram}/{ramMax >= 1024 ? `${(ramMax / 1024).toFixed(1)} ГБ` : `${ramMax} МБ`}
            </span>
            <Meter value={ramPct} max={100} accent={accent} />
          </div>
        </div>
      </div>
      )}

      {(hidden.has("activityLabel") || hidden.has("spark") || hidden.has("up") || hidden.has("down") || footerOverflow) && (
      <div className="rounded-[2px] border px-2 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <div className="flex items-center gap-2">
          <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(126,172,190,0.7)" }}>{t.netActivity}</div>
          <span className="ml-auto tabnum" style={{ color: "var(--text-2)" }}>
            ↑ {linkUp.toFixed(1)} ↓ {linkDown.toFixed(1)} Мбит/с
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Sparkline data={chart} accent={accent} />
          <span className={`ml-auto crack-badge ${crackState === "running" ? "run" : crackState === "paused" ? "pause" : crackState === "done" ? "done" : crackState === "stopped" ? "stop" : ""}`}>
            {crackState.toUpperCase()}
          </span>
        </div>
      </div>
      )}
    </div>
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
      className={`panel-shell flex h-full min-h-0 w-full flex-col rounded-[2px] border ${isDragging ? "panel-dragging" : ""}`}
      style={{
        borderColor: "rgba(126,172,190,0.22)",
        background: "rgba(5,13,20,0.84)",
        boxShadow: "inset 0 0 30px color-mix(in srgb, var(--accent) 8%, transparent)",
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
      <div className="h-full min-h-0 w-full flex-1 overflow-hidden">
        {children}
      </div>
    </section>
  )
}

// ───────────────── DROP COLUMN ─────────────────
function DropColumn({
  colIndex, panels, visibleSet, draggingPanel, dropTarget, setDropTarget, endDrag, renderPanel,
  weights, setWeights,
}: {
  colIndex: number
  panels: PanelId[]
  visibleSet: Record<PanelId, PanelState>
  draggingPanel: PanelId | null
  dropTarget: { col: number; index: number } | null
  setDropTarget: (v: { col: number; index: number } | null) => void
  endDrag: () => void
  renderPanel: (id: PanelId) => React.ReactNode
  weights: Record<PanelId, number>
  setWeights: React.Dispatch<React.SetStateAction<Record<PanelId, number>>>
}) {
  const visible = panels.filter((p) => visibleSet[p] === "visible")
  const isOver = !!draggingPanel && dropTarget?.col === colIndex
  const containerRef = useRef<HTMLDivElement | null>(null)
  const itemRefMap = useRef(new Map<PanelId, HTMLDivElement>())
  const dragYRef = useRef<{
    a: PanelId
    b: PanelId
    startY: number
    aH: number
    bH: number
    min: number
  } | null>(null)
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

  const startResizeY = (a: PanelId, b: PanelId, clientY: number) => {
    const aEl = itemRefMap.current.get(a)
    const bEl = itemRefMap.current.get(b)
    if (!aEl || !bEl) return
    const aH = aEl.getBoundingClientRect().height
    const bH = bEl.getBoundingClientRect().height
    dragYRef.current = { a, b, startY: clientY, aH, bH, min: 90 }
    document.body.style.cursor = "row-resize"
    document.body.style.userSelect = "none"
  }

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragYRef.current
      if (!d) return
      const dy = e.clientY - d.startY
      const total = d.aH + d.bH
      const nextA = Math.max(d.min, Math.min(total - d.min, d.aH + dy))
      const nextB = Math.max(d.min, total - nextA)
      setWeights((cur) => ({
        ...cur,
        [d.a]: nextA,
        [d.b]: nextB,
      }))
    }
    const onUp = () => {
      if (!dragYRef.current) return
      dragYRef.current = null
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [setWeights])

  return (
    <div
      className={`col-stack dock-slot flex h-full min-h-0 flex-col ${isOver ? "over" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragLeave={onDragLeave}
      ref={containerRef}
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
            <div
              ref={(el) => {
                if (!el) return
                itemRefMap.current.set(p, el)
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: `${Math.max(1, weights[p] ?? 1)} 1 0`,
                minHeight: 0,
              }}
            >
              {renderPanel(p)}
            </div>
          </div>
          {i < visible.length - 1 && (
            <div
              onMouseDown={(e) => startResizeY(p, visible[i + 1]!, e.clientY)}
              className="cursor-row-resize"
              style={{ height: "var(--panel-gap)", marginTop: 0, marginBottom: 0 }}
              aria-hidden="true"
            />
          )}
        </div>
      ))}
      {showDividerAt(visible.length) && <div className="drop-divider active" />}
    </div>
  )
}

function GridColumnResizers({
  leftPx,
  rightPx,
  setLeftPx,
  setRightPx,
}: {
  leftPx: number
  rightPx: number
  setLeftPx: (v: number) => void
  setRightPx: (v: number) => void
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ side: "left" | "right"; startX: number; start: number } | null>(null)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current
      if (!d) return
      const dx = e.clientX - d.startX
      const next = d.start + dx
      if (d.side === "left") setLeftPx(next)
      else setRightPx(next)
    }
    const onUp = () => {
      if (!dragRef.current) return
      dragRef.current = null
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [setLeftPx, setRightPx])

  const start = (side: "left" | "right", startX: number) => {
    dragRef.current = { side, startX, start: side === "left" ? leftPx : rightPx }
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
  }

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0">
      {/* ручка между левой и средней колонкой */}
      <div
        className="pointer-events-auto absolute top-0 bottom-0 w-2 cursor-col-resize"
        style={{ left: Math.max(180, Math.min(520, leftPx)) + 4 }}
        onMouseDown={(e) => start("left", e.clientX)}
        aria-hidden="true"
      />
      {/* ручка между средней и правой колонкой */}
      <div
        className="pointer-events-auto absolute top-0 bottom-0 w-2 cursor-col-resize"
        style={{ right: Math.max(260, Math.min(640, rightPx)) + 4 }}
        onMouseDown={(e) => start("right", e.clientX)}
        aria-hidden="true"
      />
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
function getFsNodesAtPath(device: NetDevice, path: string[]): FsNode[] | null {
  const only = device.fs.length === 1 && device.fs[0]?.kind === "dir" ? device.fs[0] : null
  const rootName = only && (only.name === "/" || /^[A-Za-z]:\\$/.test(only.name) || only.name.startsWith("/")) ? only.name : null
  let nodes: FsNode[] = rootName ? (only as Extract<FsNode, { kind: "dir" }>).children : device.fs
  const normalizedPath = rootName && path[0] === rootName ? path.slice(1) : path
  for (const segment of normalizedPath) {
    const dir = nodes.find((n) => n.kind === "dir" && n.name === segment) as Extract<FsNode, { kind: "dir" }> | undefined
    if (!dir) return null
    nodes = dir.children
  }
  return nodes
}

function FilesPanel({ devices, deviceId, path }: { devices: NetDevice[]; deviceId: string | null; path: string[] }) {
  const device = devices.find((d) => d.id === deviceId) ?? null
  const nodes = useMemo(() => (device ? getFsNodesAtPath(device, path) : null), [device, path])
  const folderLabel = device
    ? `${device.name} • ${path.length ? path.join(" / ") : "root"}`
    : "—"

  const tree = useMemo(() => {
    if (!device) return null
    const only = device.fs.length === 1 && device.fs[0]?.kind === "dir" ? device.fs[0] : null
    const rootName = only && (only.name === "/" || /^[A-Za-z]:\\$/.test(only.name) || only.name.startsWith("/")) ? only.name : null
    const rootNodes: FsNode[] = rootName ? (only as Extract<FsNode, { kind: "dir" }>).children : device.fs

    type Row = { kind: "dir" | "file"; name: string; indent: number; size?: string; isOpen: boolean; isActive: boolean }
    const rows: Row[] = []

    const isPrefix = (prefix: string[], full: string[]) => prefix.every((s, i) => full[i] === s)

    const walk = (nodes: FsNode[], indent: number, curPath: string[]) => {
      for (const n of nodes) {
        const nextPath = n.kind === "dir" ? [...curPath, n.name] : curPath
        const isActive = n.kind === "dir" && path.length > 0 && path.join("\u0000") === nextPath.join("\u0000")
        const isOpen = n.kind === "dir" && (path.length === 0 ? indent === 0 : isPrefix(nextPath, path))
        rows.push({ kind: n.kind, name: n.name, indent, size: n.kind === "file" ? n.size : undefined, isOpen, isActive })
        if (n.kind === "dir" && isOpen) walk(n.children, indent + 1, nextPath)
      }
    }

    walk(rootNodes, 0, [])
    return { rootName, rows }
  }, [device, path])

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-1 px-3 py-2 text-[11px]" style={{ color: "#9ab0b8" }}>
      <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(126,172,190,0.6)" }}>
        текущая папка
      </div>
      <div className="truncate" style={{ color: "#d7e7ec" }} title={folderLabel}>
        {folderLabel}
      </div>
      <div className="my-2 h-px" style={{ background: "rgba(126,172,190,0.18)" }} />

      {!device ? (
        <div className="m-auto px-3 py-6 text-center text-[10px] uppercase tracking-[0.25em]" style={{ color: "rgba(126,172,190,0.55)" }}>
          выберите устройство для просмотра содержимого
        </div>
      ) : !nodes ? (
        <div className="m-auto px-3 py-6 text-center text-[10px] uppercase tracking-[0.25em]" style={{ color: "rgba(126,172,190,0.55)" }}>
          каталог недоступен
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto pr-1">
          {tree?.rows?.length ? (
            <>
              {tree.rootName && (
                <div className="flex items-center gap-2 py-1" style={{ color: "rgba(126,172,190,0.75)" }} title={tree.rootName}>
                  <Icon name="folder" size={12} />
                  <span className="truncate">{tree.rootName}</span>
                </div>
              )}
              {tree.rows.map((r, i) => (
                <div
                  key={`${r.kind}-${r.name}-${i}`}
                  className="flex items-center gap-2 py-1"
                  style={{
                    paddingLeft: r.indent * 12,
                    color: r.kind === "dir" ? "#d7e7ec" : "#9ab0b8",
                    background: r.isActive ? "var(--accent-soft)" : "transparent",
                    borderLeft: r.isActive ? "2px solid var(--accent)" : "2px solid transparent",
                  }}
                  title={r.name}
                >
                  <Icon name={r.kind === "dir" ? "folder" : "doc"} size={12} />
                  <span className="truncate">{r.name}</span>
                  {r.kind === "dir" && (
                    <span className="ml-auto text-[10px]" style={{ color: r.isOpen ? "var(--accent)" : "rgba(126,172,190,0.55)" }}>
                      {r.isOpen ? "▾" : "▸"}
                    </span>
                  )}
                  {r.kind === "file" && r.size && (
                    <span className="ml-auto tabnum text-[10px]" style={{ color: "rgba(126,172,190,0.65)" }}>
                      {r.size}
                    </span>
                  )}
                </div>
              ))}
            </>
          ) : (
            <div className="px-1 py-2 text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(126,172,190,0.55)" }}>
              папка пуста
            </div>
          )}
        </div>
      )}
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
  pushToast: (s: string) => void
  filesUnlocked: boolean
  devices: ReturnType<typeof getNetworkDevices>
  networkSsid: string
  devicesPhase: DevicesPhase
  setSection: (s: Section) => void
  fm: {
    deviceId: string | null
    setDeviceId: (id: string | null) => void
    path: string[]
    setPath: (p: string[]) => void
  }
  settings: SettingsFormProps
}) {
  const { section, t, connected, networks, selectedNetId, setSelectedNetId, pushToast, filesUnlocked, setSection, devices, networkSsid, devicesPhase } = props
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between border-b px-3 text-[11px]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <div className="flex items-center gap-3">
          <span style={{ color: "#9ab0b8" }}>раздел:</span>
          <span style={{ color: "#d7e7ec" }}>{section}</span>
        </div>
        <span className="crack-badge" style={{ color: connected ? "var(--accent)" : "#9ab0b8", borderColor: connected ? "var(--accent-strong)" : "rgba(126,172,190,0.25)", background: connected ? "var(--accent-soft)" : "transparent" }}>
          {connected ? `Состояние: ${t.connected}` : `Состояние: ${t.waiting}`}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {section === "Устройства" && <DevicesView phase={devicesPhase} networkSsid={networkSsid} devices={devices} />}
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
        {section === "Файлы" &&
          (filesUnlocked ? (
            <FileManager
              devices={devices}
              networkSsid={networkSsid}
              activeId={props.fm.deviceId}
              onActiveIdChange={(id) => props.fm.setDeviceId(id)}
              path={props.fm.path}
              onPathChange={(p) => props.fm.setPath(p)}
            />
          ) : (
            <FilesLockedView onGoNetworks={() => setSection("Сети")} onGoCrack={() => setSection("Подбор")} />
          ))}
        {section === "Журнал" && <JournalView lines={props.crackLines} />}
        {section === "Настройки" && (
          <div className="h-full min-h-0 w-full overflow-auto px-4 py-4">
            <SettingsForm {...props.settings} embedded />
          </div>
        )}
      </div>
    </div>
  )
}

// ───────────────── DEVICES TABLE ─────────────────
function DevicesTable() {
  const cols = useMemo(
    () => [
      { key: "idx", label: "№", w: 48 },
      { key: "name", label: "Имя устройства", w: 220 },
      { key: "type", label: "Тип", w: 200 },
      { key: "ip", label: "IP-адрес", w: 140 },
      { key: "status", label: "Статус", w: 110 },
      { key: "activity", label: "Активность", w: 200 },
      { key: "tag", label: "Метка", w: 160 },
    ] as const,
    [],
  )
  const { widths, startResize } = useResizableColumns("devices", cols)
  return (
    <div className="flex h-full min-h-0 w-full flex-col px-2 pb-2">
      <div className="min-h-0 flex-1 overflow-auto" style={{ maxWidth: "100%", maxHeight: "100%" }}>
        <table className="border-separate" style={{ borderSpacing: 0, fontSize: 12, width: "max-content", minWidth: "100%" }}>
          <colgroup>
            {cols.map((c) => (
              <col key={c.key} style={{ width: widths[c.key] }} />
            ))}
          </colgroup>
        <thead className="sticky top-0 z-10" style={{ background: "rgba(5,13,20,0.95)" }}>
          <tr style={{ color: "#7b919b" }}>
            {cols.map((c) => (
              <Th key={c.key} onResizeStart={(e) => startResize(c.key, e.clientX)}>
                {c.label}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DEVICES.map((d) => (
            <tr
              key={d.id}
              className="hover:bg-[color-mix(in_srgb,var(--accent)_4%,transparent)]"
              style={{ borderColor: "rgba(126,172,190,0.12)" }}
            >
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
      </div>
      <div className="mt-2 flex items-center gap-6 px-2 text-[11px]" style={{ color: "#9ab0b8" }}>
        <span>Всего устройств: {DEVICES.length}</span>
        <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)", boxShadow: "0 0 6px var(--accent)" }} />Онлайн: {DEVICES.filter((d) => d.status === "Онлайн").length}</span>
        <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: "rgba(126,172,190,0.4)" }} />Офлайн: {DEVICES.filter((d) => d.status === "Офлайн").length}</span>
        <span className="ml-auto" style={{ color: "rgba(126,172,190,0.7)" }}>Найдено: 28</span>
      </div>
    </div>
  )
}

function Th({ children, onResizeStart }: { children: React.ReactNode; onResizeStart?: (e: React.MouseEvent) => void }) {
  return (
    <th
      className="relative border-b px-3 py-2 text-left text-[10px] font-normal uppercase tracking-[0.2em]"
      style={{ borderColor: "rgba(126,172,190,0.22)" }}
    >
      {children}
      {onResizeStart && (
        <span
          onMouseDown={onResizeStart}
          className="absolute right-0 top-0 h-full w-2 cursor-col-resize"
          style={{ userSelect: "none" }}
          aria-hidden="true"
        />
      )}
    </th>
  )
}
function Td({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <td className={`border-b px-3 py-2 ${className}`} style={{ borderColor: "rgba(126,172,190,0.10)", ...style }}>{children}</td>
}

// ───────────────── NETWORKS LIST ─────────────────
function fmtFixed1(v: number | undefined): string {
  return typeof v === "number" && Number.isFinite(v) ? v.toFixed(1) : "—"
}

function useResizableColumns<
  const TCols extends readonly { key: string; w: number }[],
>(storageKey: string, cols: TCols) {
  type Key = TCols[number]["key"]
  const key = `prop_table_cols_${storageKey}`

  const [widths, setWidths] = useState<Record<Key, number>>(() => {
    if (typeof window === "undefined") {
      return Object.fromEntries(cols.map((c) => [c.key, c.w])) as Record<Key, number>
    }
    try {
      const raw = getCookie(key)
      if (!raw) return Object.fromEntries(cols.map((c) => [c.key, c.w])) as Record<Key, number>
      const parsed = JSON.parse(raw) as Record<string, number>
      const out: Record<string, number> = {}
      for (const c of cols) out[c.key] = typeof parsed[c.key] === "number" ? parsed[c.key] : c.w
      return out as Record<Key, number>
    } catch {
      return Object.fromEntries(cols.map((c) => [c.key, c.w])) as Record<Key, number>
    }
  })

  useEffect(() => {
    if (typeof window === "undefined") return
    try { setCookie(key, JSON.stringify(widths)) } catch {}
  }, [key, widths])

  const dragRef = useRef<{ k: Key; startX: number; startW: number } | null>(null)

  const startResize = useCallback((k: Key, startX: number) => {
    const startW = widths[k]
    dragRef.current = { k, startX, startW }
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
  }, [widths])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current
      if (!d) return
      const dx = e.clientX - d.startX
      setWidths((cur) => ({ ...cur, [d.k]: Math.max(60, d.startW + dx) }))
    }
    const onUp = () => {
      if (!dragRef.current) return
      dragRef.current = null
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [])

  return { widths, startResize }
}

function NetworksList({ networks, selectedId, setSelectedId }: { networks: Network[]; selectedId: string; setSelectedId: (id: string) => void }) {
  const cols = useMemo(
    () => [
      { key: "ssid", label: "SSID", w: 220 },
      { key: "bssid", label: "BSSID", w: 180 },
      { key: "chan", label: "Канал", w: 100 },
      { key: "enc", label: "Шифрование", w: 160 },
      { key: "sig", label: "Сигнал", w: 120 },
      { key: "ven", label: "Производитель", w: 180 },
      { key: "gw", label: "Шлюз", w: 140 },
      { key: "mask", label: "Маска", w: 140 },
      { key: "dns", label: "DNS", w: 140 },
      { key: "clients", label: "Клиенты", w: 90 },
      { key: "act", label: "Активность", w: 140 },
    ] as const,
    [],
  )
  const { widths, startResize } = useResizableColumns("networks", cols)
  return (
    <div className="flex h-full min-h-0 w-full flex-col px-2 pb-2">
      <div className="min-h-0 flex-1 overflow-auto" style={{ maxWidth: "100%", maxHeight: "100%" }}>
        <table className="border-separate" style={{ borderSpacing: 0, fontSize: 12, width: "max-content", minWidth: "100%" }}>
          <colgroup>
            {cols.map((c) => (
              <col key={c.key} style={{ width: widths[c.key] }} />
            ))}
          </colgroup>
        <thead className="sticky top-0 z-10" style={{ background: "rgba(5,13,20,0.95)" }}>
          <tr style={{ color: "var(--text-3)" }}>
            {cols.map((c) => (
              <Th key={c.key} onResizeStart={(e) => startResize(c.key, e.clientX)}>
                {c.label}
              </Th>
            ))}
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
                <Td className="tabnum" style={{ color: "var(--text-2)" }}>{n.clients ?? "—"}</Td>
                <Td className="tabnum">
                  <span className="inline-flex items-center gap-2">
                    <span className="neon-text-soft">↑ {fmtFixed1(n.baseUp)}</span>
                    <span style={{ color: "var(--text-3)" }}>↓ {fmtFixed1(n.baseDown)}</span>
                  </span>
                </Td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </div>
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
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_320px] gap-3 p-3">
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
      <div className="flex min-h-0 flex-col rounded-[2px] border" style={{ borderColor: "rgba(126,172,190,0.22)" }}>
        <div className="border-b px-3 py-2 text-[10px] uppercase tracking-[0.2em]" style={{ borderColor: "rgba(126,172,190,0.18)", color: "rgba(126,172,190,0.7)" }}>Все цели</div>
        <div className="min-h-0 flex-1 overflow-auto py-1">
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
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    ref.current.scrollTop = ref.current.scrollHeight
  }, [lines])
  return (
    <div ref={ref} className="h-full min-h-0 overflow-auto px-3 py-3 font-mono text-[12px] leading-relaxed" style={{ color: "#9ab0b8" }}>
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

  function renderTermLine(raw: string, key: string) {
    // поддержка многострочных блоков
    const rows = raw.split("\n")
    return (
      <div key={key} className="term-line">
        {rows.map((row, ri) => (
          <div key={`${key}:${ri}`}>{renderTermRow(row)}</div>
        ))}
      </div>
    )
  }

  function renderTermRow(row: string) {
    // Timestamp
    const ts = row.match(/^\[(\d{2}:\d{2}:\d{2})\]\s*/)
    let rest = row
    const out: React.ReactNode[] = []
    if (ts) {
      out.push(<span key="ts" className="term-ts">[{ts[1]}] </span>)
      rest = row.slice(ts[0].length)
    }

    // Tag like [RECON]
    const tag = rest.match(/^\[([A-Z0-9_ -]{2,16})\]\s*/)
    if (tag) {
      out.push(<span key="tag" className="term-tag">[{tag[1]}] </span>)
      rest = rest.slice(tag[0].length)
    }

    // Highlight common atoms
    const tokens = splitByAtoms(rest)
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]!
      out.push(renderAtom(t, i))
    }
    return <>{out}</>
  }

  function splitByAtoms(s: string): string[] {
    // order matters: keep delimiters in output
    const re = /(0x[0-9A-F]{6,32}|\b\d{1,3}(?:\.\d{1,3}){3}\b|[A-Z]{2,}|\/[A-Za-z0-9_./:-]{2,}|#[0-9]{2,}|[0-9]{2,}(?:[.,][0-9]+)?)/g
    const out: string[] = []
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(s))) {
      if (m.index > last) out.push(s.slice(last, m.index))
      out.push(m[0]!)
      last = m.index + m[0]!.length
    }
    if (last < s.length) out.push(s.slice(last))
    return out
  }

  function renderAtom(t: string, i: number) {
    const upper = t.toUpperCase()
    if (upper === "OK" || upper === "COMPLETE" || upper === "READY_TO_REPORT") return <span key={i} className="term-ok">{t}</span>
    if (upper === "WARN" || upper === "RETRY" || upper === "SUSPICIOUS") return <span key={i} className="term-warn">{t}</span>
    if (upper === "ERROR" || upper === "FAIL" || upper === "DENIED") return <span key={i} className="term-err">{t}</span>
    if (/^0x[0-9A-F]{6,32}$/.test(t)) return <span key={i} className="term-hash">{t}</span>
    if (/^\b\d{1,3}(?:\.\d{1,3}){3}\b$/.test(t)) return <span key={i} className="term-path">{t}</span>
    if (/^\/[A-Za-z0-9_./:-]{2,}$/.test(t)) return <span key={i} className="term-path">{t}</span>
    if (/^#[0-9]{2,}$/.test(t)) return <span key={i} className="term-num">{t}</span>
    if (/^[0-9]{2,}(?:[.,][0-9]+)?$/.test(t)) return <span key={i} className="term-num">{t}</span>
    if (upper === "SSID" || upper === "BSSID" || upper === "DNS" || upper === "MASK" || upper === "GW" || upper === "GPU" || upper === "KEYSPACE") return <span key={i} className="term-accent">{t}</span>
    return <span key={i}>{t}</span>
  }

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
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <button
          onClick={start}
          disabled={crackState === "running"}
          className="w-full rounded-sm px-3 py-2 text-[11px] uppercase tracking-[0.22em]"
          style={{
            background: "var(--accent)",
            color: "#05090d",
            boxShadow: "0 0 16px rgba(var(--accent-rgb, 60,255,154),0.35)",
            opacity: crackState === "running" ? 0.55 : 1,
            cursor: crackState === "running" ? "not-allowed" : "pointer",
            transition: "all var(--hover-ms,160ms) ease",
          }}
        >
          НАЧАТЬ ПОДБОР
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-3 border-b px-3 py-2 text-[11px]" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: "#7b919b" }}>попыток</span>
        <span className="tabular-nums" style={{ color: "#d7e7ec" }}>{attempts.toLocaleString("ru-RU")}</span>
        <span className="ml-3" style={{ color: "#7b919b" }}>скорость</span>
        <span className="tabular-nums" style={{ color: "#d7e7ec" }}>{scanRate.toLocaleString("ru-RU")} п/с</span>
        <span className="ml-auto neon-text-soft">{net.encryption}</span>
      </div>
      <div
        ref={ref}
        className="term-screen min-h-0 flex-1 overflow-auto px-3 py-2 font-mono text-[11px] leading-[1.45]"
        style={{
          // больше текста в ширину + ощущение "реального терминала"
          whiteSpace: "pre",
          overflowX: "auto",
        }}
      >
        <div style={{ minWidth: 980 }}>
          {lines.map((l, i) => renderTermLine(l, `l:${i}`))}
        </div>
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
      <KV k="IP клиента" v={connected ? (net.ip ?? "—") : "—"} />
      <KV k="Шлюз" v={net.gateway} />
      <KV k="Маска" v={net.mask} />
      <KV k="DNS" v={net.dns} />
      <KV k="MAC клиента" v={net.mac ?? "—"} />
      <KV k="IPv6" v={net.ipv6 ?? "—"} />
      <KV k="VLAN" v={net.vlan != null ? `${net.vlan}` : "—"} />
      <KV k="Клиентов в сети" v={net.clients != null ? `${net.clients}` : "—"} />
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
function Footer({ t, connected, packets, cpu, ram, ramMax, folder, hiddenPanels, panelTitle, showPanel, footerHeight, onOverflowChange }: {
  t: Record<string, string>; connected: boolean; packets: number; cpu: number; ram: number; ramMax: number; folder: string
  hiddenPanels: PanelId[]; panelTitle: Record<PanelId, string>; showPanel: (id: PanelId) => void
  footerHeight: number
  onOverflowChange?: (v: boolean) => void
}) {
  const ramPct = Math.min(100, Math.round((ram / Math.max(1, ramMax)) * 100))
  const footerRef = useRef<HTMLElement | null>(null)
  const [overflow, setOverflow] = useState(false)

  useEffect(() => {
    const el = footerRef.current
    if (!el) return
    const update = () => {
      const isOverflow = el.scrollWidth > el.clientWidth + 1
      setOverflow(isOverflow)
      onOverflowChange?.(isOverflow)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onOverflowChange])

  return (
    <footer
      ref={footerRef}
      className="hud-footer flex shrink-0 items-center gap-4 overflow-hidden border-t px-3 text-[10px] uppercase tracking-[0.18em] whitespace-nowrap tracking-[0.18em]"
      style={{ height: `${Math.max(20, Math.min(60, footerHeight))}px` }}
    >
      <span><span style={{ color: "var(--text-3)" }}>{t.status}: </span><span className="neon-text">{connected ? t.connected : t.waiting}</span></span>
      <span className="tabnum"><span style={{ color: "var(--text-3)" }}>{t.packets}: </span>{packets.toLocaleString("ru-RU")}</span>
      <span className="tabnum"><span style={{ color: "var(--text-3)" }}>{t.errors}: </span>0</span>
      <span className="tabnum inline-flex items-center gap-1"><span style={{ color: "var(--text-3)" }}>{t.cpu}: </span>{cpu}% <Meter value={cpu} max={100} accent="var(--accent)" /></span>
      <span className="tabnum inline-flex items-center gap-1"><span style={{ color: "var(--text-3)" }}>{t.ram}: </span>{ram}/{ramMax >= 1024 ? `${(ramMax / 1024).toFixed(1)} ГБ` : `${ramMax} МБ`} <Meter value={ramPct} max={100} accent="var(--accent)" /></span>
      <span className="truncate"><span style={{ color: "var(--text-3)" }}>{t.folder}: </span>{folder}</span>

      <span className="ml-auto hidden-rail">
        {overflow && <span style={{ color: "var(--text-3)" }}>HUD:</span>}
        {overflow && <span className="tabnum" style={{ color: "var(--text-2)" }}>переполнение → панель справа</span>}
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
        <KV k="IP" v={net.ip ?? "—"} />
        <KV k="Шлюз" v={net.gateway} />
        <KV k="Маска" v={net.mask} />
        <KV k="DNS" v={net.dns} />
        <KV k="MAC клиента" v={net.mac ?? "—"} />
        <KV k="IPv6" v={net.ipv6 ?? "—"} />
        <KV k="VLAN" v={net.vlan != null ? `${net.vlan}` : "—"} />
        <KV k="Клиентов" v={net.clients != null ? `${net.clients}` : "—"} />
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
type SettingsTab = "general" | "accent" | "network" | "popup" | "notify" | "timings"

type SettingsFormProps = {
  tab: SettingsTab
  setTab: (t: any) => void
  lang: Lang; setLang: (l: Lang) => void
  fontScale: number; setFontScale: (n: number) => void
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
  footerHeight: number; setFooterHeight: (n: number) => void
  scanRate: number; setScanRate: (n: number) => void
  crackDurationMs: number; setCrackDurationMs: (n: number) => void
  ramMax: number; setRamMax: (n: number) => void
  folder: string; setFolder: (s: string) => void
  networkFiles: Record<string, FileTreeItem[]>
  setNetworkFiles: React.Dispatch<React.SetStateAction<Record<string, FileTreeItem[]>>>
  resetLayout: () => void
  resetAll: () => void
  testNotify: () => void
}

function SettingsSheet(props: { onClose: () => void } & SettingsFormProps) {
  return (
    <div className="settings-sheet text-[12px]">
      <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <span style={{ color: "var(--accent)" }}><Icon name="gear" size={14} /></span>
        <span className="text-[11px] uppercase tracking-[0.2em]" style={{ color: "#d7e7ec" }}>Настройки реквизита</span>
        <button className="panel-ctrl ml-auto" onClick={props.onClose} aria-label="Закрыть"><Icon name="x" size={12} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
        <SettingsForm {...props} />
      </div>
    </div>
  )
}

function SettingsForm(props: SettingsFormProps & { embedded?: boolean }) {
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
    <div className="settings-form w-full text-[12px]">
      <div className={`flex w-full shrink-0 ${props.embedded ? "pb-3" : "border-b px-3 py-2"}`} style={{ borderColor: "rgba(126,172,190,0.18)" }}>
        <div className="seg grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {tabs.map((tt) => (
            <button key={tt.id} className={`${props.tab === tt.id ? "on" : ""} w-full text-center`} onClick={() => props.setTab(tt.id)}>{tt.label}</button>
          ))}
        </div>
      </div>
      <div className={props.embedded ? "min-h-0 w-full" : "min-h-0 w-full"}>
        {props.tab === "general" && (
          <div className="flex flex-col gap-4">
            <Section title="Язык интерфейса">
              <div className="seg !grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
                <button className={`${props.lang === "ru" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("ru")}>Русский</button>
                <button className={`${props.lang === "en" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("en")}>English</button>
                <button className={`${props.lang === "es" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("es")}>Español</button>
                <button className={`${props.lang === "de" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("de")}>Deutsch</button>
                <button className={`${props.lang === "fr" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("fr")}>Français</button>
                <button className={`${props.lang === "zh" ? "on" : ""} w-full text-center`} onClick={() => props.setLang("zh")}>中文</button>
              </div>
            </Section>
            <Section title="Размер шрифта">
              <div className="flex items-center gap-3">
                <input
                  className="neon-range"
                  type="range"
                  min={0.85}
                  max={1.25}
                  step={0.05}
                  value={props.fontScale}
                  style={{ "--range-pct": `${rangeProgressPercent(props.fontScale, 0.85, 1.25)}%` } as React.CSSProperties}
                  onChange={(e) => props.setFontScale(parseFloat(e.target.value) || 1)}
                />
                <span className="tabnum" style={{ color: "#9ab0b8" }}>{Math.round(props.fontScale * 100)}%</span>
              </div>
            </Section>
            <Section title="Папка реквизита">
              <input type="text" value={props.folder} onChange={(e) => props.setFolder(e.target.value)} />
            </Section>
            <Section title="Компоновка панелей">
              <button onClick={props.resetLayout} className="rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]" style={{ borderColor: "var(--accent-strong)", color: "var(--accent)" }}>Сбросить компоновку</button>
            </Section>
            <Section title="Сброс">
              <button
                onClick={props.resetAll}
                className="rounded-sm border px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]"
                style={{ borderColor: "rgba(255,140,90,0.55)", color: "#ffae8a" }}
              >
                Сбросить всё к умолчанию
              </button>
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
            <Section title="Структура файлов проводника для выбранной сети">
              <textarea
                rows={12}
                value={serializeFileTree(props.networkFiles[net.id] ?? FILES)}
                onChange={(e) => {
                  const parsed = parseFileTree(e.target.value)
                  props.setNetworkFiles((cur) => ({ ...cur, [net.id]: parsed.length > 0 ? parsed : [{ label: "/", root: true }] }))
                }}
                placeholder="/
  Documents
  Downloads
    Archive
  Devices"
              />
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
            <Section title="Высота футера, px">
              <Range min={20} max={60} step={1} value={props.footerHeight} setValue={props.setFooterHeight} />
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
  const pct = rangeProgressPercent(value, min, max)
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(parseInt(e.target.value))}
        className="neon-range flex-1"
        style={{ "--range-pct": `${pct}%` } as React.CSSProperties}
      />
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
function serializeFileTree(tree: FileTreeItem[]): string {
  return tree.map((item) => `${"  ".repeat(Math.max(0, item.indent ?? 0))}${item.label}`).join("\n")
}

function parseFileTree(input: string): FileTreeItem[] {
  const lines = input.split(/\r?\n/)
  const out: FileTreeItem[] = []
  for (const raw of lines) {
    if (!raw.trim()) continue
    const spaces = raw.match(/^\s*/)?.[0].length ?? 0
    const indent = Math.floor(spaces / 2)
    const label = raw.trim()
    out.push({ label, indent, root: indent === 0 && label.startsWith("/") })
  }
  return out
}

function rangeProgressPercent(value: number, min: number, max: number): number {
  const span = Math.max(1e-9, max - min)
  const pct = ((value - min) / span) * 100
  return Math.max(0, Math.min(100, pct))
}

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
