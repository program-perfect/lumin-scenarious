// =====================================================================
// DEVICES DATA — фиктивные устройства, привязанные к сетям, и их
// уникальные файловые структуры. Используется только как реквизит UI:
// никаких реальных запросов или подключений.
// =====================================================================

export type DeviceKind =
  | "router"
  | "mcu"          // микроконтроллер
  | "phone-ios"
  | "phone-android"
  | "laptop-mac"
  | "laptop-win"
  | "pc-windows"
  | "pc-linux"
  | "tv"
  | "ip-cam"
  | "nas"
  | "printer"
  | "smart-speaker"
  | "console"
  | "tablet-ios"

export type FsNode =
  | { kind: "dir"; name: string; children: FsNode[]; encrypted?: boolean }
  | { kind: "file"; name: string; size: string; date: string; encrypted?: boolean }

export type NetDevice = {
  id: string
  name: string
  kind: DeviceKind
  ip: string
  mac: string
  vendor: string
  os: string
  status: "online" | "warn" | "off"
  rssi?: number
  fs: FsNode[]
}

// ───────────── ХЕЛПЕРЫ ДЛЯ FS ─────────────
const D = (name: string, children: FsNode[], encrypted = false): FsNode => ({ kind: "dir", name, children, encrypted })
const F = (name: string, size: string, date: string, encrypted = false): FsNode => ({ kind: "file", name, size, date, encrypted })

// ───────────── ШАБЛОНЫ ФАЙЛОВЫХ СТРУКТУР ─────────────

function fsRouter(): FsNode[] {
  return [
    D("/", [
      D("etc", [
        F("config.cfg", "12.4 KB", "2026-04-12"),
        F("hosts", "0.4 KB", "2026-03-02"),
        F("passwd", "1.1 KB", "2026-03-02", true),
        F("shadow", "0.8 KB", "2026-03-02", true),
        D("ssl", [
          F("server.crt", "2.1 KB", "2025-11-08"),
          F("server.key", "1.6 KB", "2025-11-08", true),
        ]),
      ]),
      D("var", [
        D("log", [
          F("syslog", "542 KB", "2026-04-30"),
          F("dnsmasq.log", "98 KB", "2026-04-30"),
          F("auth.log", "31 KB", "2026-04-30"),
          F("kern.log", "112 KB", "2026-04-30"),
        ]),
        D("run", [F("dhcpd.pid", "0.1 KB", "2026-04-30")]),
      ]),
      D("usr", [
        D("bin", [F("busybox", "1.2 MB", "2025-09-01"), F("dropbear", "240 KB", "2025-09-01")]),
        D("sbin", [F("hostapd", "320 KB", "2025-09-01"), F("iptables", "180 KB", "2025-09-01")]),
      ]),
      D("tmp", [F("dhcp.leases", "2.4 KB", "2026-04-30")]),
      D("www", [
        F("index.html", "8.2 KB", "2025-12-14"),
        F("admin.cgi", "44 KB", "2025-12-14"),
        F("style.css", "12 KB", "2025-12-14"),
      ]),
      F("firmware.bin", "8.4 MB", "2025-09-01"),
      F("backup.cfg", "12 KB", "2026-04-12"),
    ]),
  ]
}

function fsMcu(): FsNode[] {
  return [
    D("/", [
      D("firmware", [
        F("main.bin", "248 KB", "2026-02-18"),
        F("bootloader.bin", "32 KB", "2025-08-04"),
        F("partition.csv", "0.4 KB", "2025-08-04"),
      ]),
      D("spiffs", [
        F("config.json", "1.2 KB", "2026-04-22"),
        F("wifi.dat", "0.6 KB", "2026-04-22", true),
        F("ca.pem", "1.8 KB", "2026-04-22"),
        D("logs", [
          F("device.log", "12 KB", "2026-04-30"),
          F("ota.log", "3 KB", "2026-03-11"),
        ]),
      ]),
      D("nvs", [
        F("storage.bin", "8 KB", "2026-04-22", true),
        F("calibration.dat", "0.2 KB", "2025-09-09"),
      ]),
      D("ota", [
        F("update.bin", "256 KB", "2026-04-01"),
        F("manifest.json", "0.3 KB", "2026-04-01"),
      ]),
      F("README.txt", "0.4 KB", "2025-08-04"),
    ]),
  ]
}

function fsIos(): FsNode[] {
  return [
    D("/var/mobile", [
      D("Media", [
        D("DCIM", [
          D("100APPLE", [
            F("IMG_0142.HEIC", "3.4 MB", "2026-04-28"),
            F("IMG_0143.HEIC", "3.1 MB", "2026-04-28"),
            F("IMG_0144.MOV", "18.2 MB", "2026-04-29"),
            F("IMG_0145.HEIC", "2.8 MB", "2026-04-29"),
          ]),
          D("101APPLE", [
            F("IMG_0210.HEIC", "3.6 MB", "2026-04-30"),
            F("IMG_0211.HEIC", "3.2 MB", "2026-04-30"),
          ]),
        ]),
        D("Recordings", [
          F("Memo 04-28.m4a", "1.2 MB", "2026-04-28"),
          F("Memo 04-30.m4a", "0.8 MB", "2026-04-30"),
        ]),
        D("Downloads", [F("contract.pdf", "412 KB", "2026-04-25")]),
      ]),
      D("Library", [
        D("Mail", [F("Accounts.plist", "4 KB", "2026-04-30", true)]),
        D("Messages", [F("sms.db", "12.4 MB", "2026-04-30", true)]),
        D("Safari", [F("History.db", "2.8 MB", "2026-04-30", true)]),
        D("Caches", [F("com.apple.WebKit", "44 MB", "2026-04-30")]),
      ]),
      D("Containers", [
        D("Data/Application", [
          F("uuid-7B3E.../", "—", "2026-04-30"),
        ]),
      ]),
    ]),
  ]
}

function fsAndroid(): FsNode[] {
  return [
    D("/storage/emulated/0", [
      D("DCIM", [
        D("Camera", [
          F("IMG_20260428_154212.jpg", "2.1 MB", "2026-04-28"),
          F("VID_20260428_201408.mp4", "84 MB", "2026-04-28"),
          F("IMG_20260429_091801.jpg", "1.8 MB", "2026-04-29"),
        ]),
        D("Screenshots", [
          F("Screenshot_2026-04-28_220514.png", "412 KB", "2026-04-28"),
        ]),
      ]),
      D("Download", [
        F("invoice_april.pdf", "318 KB", "2026-04-22"),
        F("setup.apk", "44 MB", "2026-04-15"),
      ]),
      D("WhatsApp", [
        D("Media/WhatsApp Images", [
          F("IMG-20260428-WA0001.jpg", "120 KB", "2026-04-28"),
          F("IMG-20260429-WA0007.jpg", "180 KB", "2026-04-29"),
        ]),
        D("Databases", [F("msgstore.db.crypt14", "26 MB", "2026-04-30", true)]),
      ]),
      D("Telegram", [
        D("Telegram Images", [F("photo_2026-04-28.jpg", "240 KB", "2026-04-28")]),
        D("Telegram Documents", [F("scan_2026.pdf", "1.4 MB", "2026-04-15")]),
      ]),
      D("Android/data", [F("…", "—", "2026-04-30")]),
    ]),
  ]
}

function fsMac(): FsNode[] {
  return [
    D("/Users/owner", [
      D("Desktop", [
        F("Project_brief.pages", "1.2 MB", "2026-04-28"),
        F("Notes.rtfd", "240 KB", "2026-04-29"),
      ]),
      D("Documents", [
        D("Work", [
          F("contract_2026.pdf", "612 KB", "2026-04-12"),
          F("budget.numbers", "180 KB", "2026-04-15"),
        ]),
        D("Personal", [F("passport_scan.pdf", "2.1 MB", "2025-11-04", true)]),
      ]),
      D("Downloads", [
        F("Xcode_15.dmg", "8.4 GB", "2026-03-22"),
        F("homebrew.sh", "12 KB", "2026-04-01"),
      ]),
      D("Pictures/Photos Library.photoslibrary", [
        F("originals/…", "—", "2026-04-30"),
      ]),
      D("Library", [
        D("Keychains", [F("login.keychain-db", "18 MB", "2026-04-30", true)]),
        D("Messages", [F("chat.db", "44 MB", "2026-04-30", true)]),
        D("Safari", [F("History.db", "8.2 MB", "2026-04-30", true)]),
      ]),
      D(".ssh", [F("id_rsa", "1.7 KB", "2025-09-01", true), F("id_rsa.pub", "0.4 KB", "2025-09-01"), F("known_hosts", "2.4 KB", "2026-04-22")]),
    ]),
  ]
}

function fsWin(): FsNode[] {
  return [
    D("C:\\", [
      D("Users\\owner", [
        D("Desktop", [
          F("отчёт_апрель.docx", "240 KB", "2026-04-28"),
          F("scan001.pdf", "1.2 MB", "2026-04-22"),
        ]),
        D("Documents", [
          D("Work", [F("smeta.xlsx", "412 KB", "2026-04-15")]),
          D("Сериал", [F("сценарий_3-08.docx", "180 KB", "2026-04-29")]),
        ]),
        D("Downloads", [
          F("Setup_Chrome.exe", "84 MB", "2026-04-12"),
          F("driver_pack.zip", "412 MB", "2026-03-30"),
        ]),
        D("Pictures", [F("WhatsApp_backup.jpg", "1.2 MB", "2026-04-28")]),
        D("AppData\\Roaming", [
          D("Telegram Desktop", [F("tdata", "—", "2026-04-30", true)]),
        ]),
      ]),
      D("Windows\\System32", [F("config\\SAM", "—", "2026-04-30", true), F("drivers\\…", "—", "—")]),
      D("Program Files", [F("…", "—", "—")]),
    ]),
  ]
}

function fsLinux(): FsNode[] {
  return [
    D("/", [
      D("home/admin", [
        D(".ssh", [F("id_ed25519", "0.4 KB", "2025-08-12", true), F("authorized_keys", "0.6 KB", "2026-02-01")]),
        D("projects", [
          D("scraper", [F("main.py", "8 KB", "2026-04-22"), F("requirements.txt", "0.2 KB", "2026-04-22")]),
          D("archive", [F("dump.sql", "112 MB", "2026-04-30", true)]),
        ]),
        F(".bash_history", "12 KB", "2026-04-30"),
      ]),
      D("etc", [F("passwd", "1.4 KB", "2026-03-02"), F("shadow", "1.1 KB", "2026-03-02", true), F("hosts", "0.3 KB", "2026-03-02")]),
      D("var/log", [F("auth.log", "242 KB", "2026-04-30"), F("syslog", "1.2 MB", "2026-04-30")]),
      D("opt", [D("backup", [F("daily.tar.gz", "412 MB", "2026-04-30", true)])]),
    ]),
  ]
}

function fsTv(): FsNode[] {
  return [
    D("/", [
      D("system", [
        D("apps", [F("netflix.apk", "84 MB", "2026-01-12"), F("youtube.apk", "62 MB", "2026-02-04")]),
        F("build.prop", "4 KB", "2025-09-01"),
      ]),
      D("data/cache", [F("thumbnails", "240 MB", "2026-04-30")]),
      D("data/preferences", [F("user.xml", "8 KB", "2026-04-22"), F("wifi.xml", "1.2 KB", "2026-04-22", true)]),
      D("recordings", [F("trailer.mp4", "1.8 GB", "2026-04-12")]),
    ]),
  ]
}

function fsIpCam(): FsNode[] {
  return [
    D("/", [
      D("mnt/sd", [
        D("record", [
          D("2026-04-28", [
            F("12_00_00.mp4", "412 MB", "2026-04-28"),
            F("13_00_00.mp4", "418 MB", "2026-04-28"),
            F("14_00_00.mp4", "402 MB", "2026-04-28"),
          ]),
          D("2026-04-29", [
            F("09_00_00.mp4", "388 MB", "2026-04-29"),
            F("21_30_00.mp4", "1.2 GB", "2026-04-29"),
          ]),
        ]),
        D("snapshot", [
          F("motion_2026-04-29_03-12-04.jpg", "240 KB", "2026-04-29"),
          F("motion_2026-04-29_03-14-47.jpg", "212 KB", "2026-04-29"),
        ]),
      ]),
      D("etc", [F("camera.cfg", "2.1 KB", "2026-02-01"), F("rtsp.passwd", "0.3 KB", "2026-02-01", true)]),
      D("var/log", [F("camera.log", "84 KB", "2026-04-30")]),
      F("firmware.bin", "12 MB", "2025-12-04"),
    ]),
  ]
}

function fsNas(): FsNode[] {
  return [
    D("/volume1", [
      D("home", [
        D("media", [F("…", "—", "—")]),
        F(".profile", "0.4 KB", "2025-09-01"),
      ]),
      D("photo", [
        D("2025", [F("отпуск_сочи.zip", "2.4 GB", "2025-08-12")]),
        D("2026", [F("апрель.zip", "1.8 GB", "2026-04-29")]),
      ]),
      D("video", [F("семья_2026.mp4", "8.4 GB", "2026-04-12")]),
      D("backup", [F("daily-2026-04-30.img", "412 GB", "2026-04-30", true)]),
      D("docs", [F("contracts.7z", "182 MB", "2026-04-12", true)]),
    ]),
  ]
}

function fsPrinter(): FsNode[] {
  return [
    D("/", [
      D("config", [F("network.cfg", "1.2 KB", "2025-09-01"), F("auth.cfg", "0.4 KB", "2025-09-01", true)]),
      D("spool", [
        F("job_00142.prn", "412 KB", "2026-04-29"),
        F("job_00143.prn", "1.1 MB", "2026-04-30"),
      ]),
      D("logs", [F("print.log", "84 KB", "2026-04-30")]),
      F("firmware.bin", "4.2 MB", "2025-08-04"),
    ]),
  ]
}

function fsSpeaker(): FsNode[] {
  return [
    D("/", [
      D("system", [F("voice_models.dat", "240 MB", "2025-12-04"), F("config.json", "1.4 KB", "2026-04-22")]),
      D("data", [
        F("history.db", "8 MB", "2026-04-30", true),
        F("alarms.json", "0.4 KB", "2026-04-22"),
      ]),
      D("cache/audio", [F("greeting.mp3", "240 KB", "2025-12-04")]),
    ]),
  ]
}

function fsConsole(): FsNode[] {
  return [
    D("/", [
      D("dev_hdd0", [
        D("game", [F("BLES01807", "—", "2026-04-12")]),
        D("home/000000XX", [F("savedata", "—", "2026-04-22")]),
      ]),
      D("dev_flash", [F("vsh.self", "—", "2025-09-01"), F("registry.bin", "—", "2025-09-01", true)]),
    ]),
  ]
}

function fsTabletIos(): FsNode[] {
  return [
    D("/var/mobile/Media", [
      D("DCIM/100APPLE", [
        F("IMG_2401.HEIC", "2.8 MB", "2026-04-28"),
        F("IMG_2402.HEIC", "2.6 MB", "2026-04-29"),
      ]),
      D("Books", [
        F("Достоевский_ИГРОК.epub", "412 KB", "2026-04-12"),
        F("Алхимик.epub", "212 KB", "2026-04-22"),
      ]),
      D("PDFs", [F("сценарий_финал.pdf", "1.4 MB", "2026-04-30")]),
    ]),
  ]
}

// ───────────── НАБОРЫ УСТРОЙСТВ ПО СЕТЯМ ─────────────
const NETWORK_DEVICES: Record<string, NetDevice[]> = {
  home: [
    { id: "h-router", name: "Home Router", kind: "router", ip: "192.168.1.1", mac: "4C:5E:0C:12:7A:9B", vendor: "TP-Link", os: "OpenWrt 22.03", status: "online", rssi: -42, fs: fsRouter() },
    { id: "h-mac", name: "MacBook-Pro / Иван", kind: "laptop-mac", ip: "192.168.1.11", mac: "F8:FF:C2:18:C4:A1", vendor: "Apple", os: "macOS 14.4", status: "online", rssi: -54, fs: fsMac() },
    { id: "h-iphone-1", name: "iPhone / Иван", kind: "phone-ios", ip: "192.168.1.13", mac: "AC:1F:6B:91:22:E7", vendor: "Apple", os: "iOS 18.1", status: "online", rssi: -58, fs: fsIos() },
    { id: "h-iphone-2", name: "iPhone / Ольга", kind: "phone-ios", ip: "192.168.1.14", mac: "AC:1F:6B:9A:11:33", vendor: "Apple", os: "iOS 18.0", status: "online", rssi: -62, fs: fsIos() },
    { id: "h-pixel", name: "Pixel 7", kind: "phone-android", ip: "192.168.1.15", mac: "DA:A1:19:A2:55:08", vendor: "Google", os: "Android 14", status: "online", rssi: -64, fs: fsAndroid() },
    { id: "h-ipad", name: "iPad / Дом", kind: "tablet-ios", ip: "192.168.1.16", mac: "BC:54:36:7E:D9:11", vendor: "Apple", os: "iPadOS 17.5", status: "online", rssi: -56, fs: fsTabletIos() },
    { id: "h-tv", name: "Smart TV / Гостиная", kind: "tv", ip: "192.168.1.24", mac: "E0:CB:1D:44:11:88", vendor: "LG", os: "webOS 6.4", status: "online", rssi: -52, fs: fsTv() },
    { id: "h-printer", name: "HP LaserJet", kind: "printer", ip: "192.168.1.25", mac: "B0:5C:DA:14:AA:01", vendor: "HP", os: "FutureSmart 5", status: "online", rssi: -68, fs: fsPrinter() },
    { id: "h-nas", name: "NAS Synology", kind: "nas", ip: "192.168.1.26", mac: "00:11:32:88:42:11", vendor: "Synology", os: "DSM 7.2", status: "online", rssi: -50, fs: fsNas() },
    { id: "h-cam-1", name: "IP-камера / Вход", kind: "ip-cam", ip: "192.168.1.31", mac: "E8:48:B8:31:00:11", vendor: "Hikvision", os: "Hik-Connect 2.4", status: "warn", rssi: -71, fs: fsIpCam() },
    { id: "h-vacuum", name: "Робот-пылесос", kind: "mcu", ip: "192.168.1.30", mac: "AC:84:C6:55:11:22", vendor: "Xiaomi", os: "Roborock 4.x", status: "online", rssi: -66, fs: fsMcu() },
    { id: "h-station", name: "Яндекс Станция", kind: "smart-speaker", ip: "192.168.1.23", mac: "78:11:DC:55:88:21", vendor: "Yandex", os: "YandexOS", status: "online", rssi: -60, fs: fsSpeaker() },
  ],

  danilov: [
    { id: "d-router", name: "ASUS RT-AX86U", kind: "router", ip: "192.168.0.1", mac: "A8:23:FE:09:5C:D1", vendor: "ASUS", os: "RT-AX 386_46065", status: "online", rssi: -38, fs: fsRouter() },
    { id: "d-pc", name: "DANILOV-PC", kind: "pc-windows", ip: "192.168.0.10", mac: "00:1A:7D:DA:71:13", vendor: "MSI", os: "Windows 11 Pro", status: "online", rssi: -48, fs: fsWin() },
    { id: "d-laptop", name: "DELL Latitude", kind: "laptop-win", ip: "192.168.0.11", mac: "F0:4D:A2:11:88:01", vendor: "Dell", os: "Windows 11", status: "online", rssi: -56, fs: fsWin() },
    { id: "d-iphone", name: "iPhone / Данилов", kind: "phone-ios", ip: "192.168.0.12", mac: "AC:1F:6B:88:99:14", vendor: "Apple", os: "iOS 17.6", status: "online", rssi: -52, fs: fsIos() },
    { id: "d-archive", name: "ARCHIVE-SRV", kind: "pc-linux", ip: "192.168.0.42", mac: "00:25:90:11:22:33", vendor: "Supermicro", os: "Debian 12", status: "online", rssi: -44, fs: fsLinux() },
    { id: "d-rec", name: "CAM-RECORDER", kind: "ip-cam", ip: "192.168.0.43", mac: "E8:48:B8:55:88:99", vendor: "Dahua", os: "DH-NVR 4.5", status: "warn", rssi: -64, fs: fsIpCam() },
    { id: "d-printer", name: "HP OfficeJet", kind: "printer", ip: "192.168.0.20", mac: "B0:5C:DA:99:01:14", vendor: "HP", os: "FutureSmart 4", status: "online", rssi: -70, fs: fsPrinter() },
  ],

  neighbor: [
    { id: "n-router", name: "Neighbor Router", kind: "router", ip: "192.168.2.1", mac: "F0:9F:C2:3E:11:4B", vendor: "Ubiquiti", os: "AirOS 8", status: "online", rssi: -65, fs: fsRouter() },
    { id: "n-laptop", name: "ThinkPad-T14", kind: "laptop-win", ip: "192.168.2.20", mac: "5C:80:B6:11:22:33", vendor: "Lenovo", os: "Windows 10", status: "online", rssi: -68, fs: fsWin() },
    { id: "n-phone", name: "Galaxy S23", kind: "phone-android", ip: "192.168.2.21", mac: "DA:A1:19:14:88:01", vendor: "Samsung", os: "Android 13", status: "online", rssi: -72, fs: fsAndroid() },
    { id: "n-tv", name: "Samsung Smart TV", kind: "tv", ip: "192.168.2.30", mac: "E0:CB:1D:99:01:14", vendor: "Samsung", os: "Tizen 6.5", status: "online", rssi: -70, fs: fsTv() },
  ],

  tplink5: [
    { id: "t-router", name: "TP-Link Archer AX73", kind: "router", ip: "192.168.1.1", mac: "B0:4E:26:7A:9F:01", vendor: "TP-Link", os: "Tether 1.0", status: "online", rssi: -32, fs: fsRouter() },
    { id: "t-mac", name: "Studio-Mac", kind: "laptop-mac", ip: "192.168.1.50", mac: "F8:FF:C2:55:88:11", vendor: "Apple", os: "macOS 14.4", status: "online", rssi: -40, fs: fsMac() },
    { id: "t-pc", name: "WORKSTATION-01", kind: "pc-windows", ip: "192.168.1.51", mac: "00:1A:7D:11:88:14", vendor: "Custom", os: "Windows 11 Pro", status: "online", rssi: -44, fs: fsWin() },
    { id: "t-iphone", name: "iPhone Pro", kind: "phone-ios", ip: "192.168.1.52", mac: "AC:1F:6B:55:11:22", vendor: "Apple", os: "iOS 18.1", status: "online", rssi: -48, fs: fsIos() },
    { id: "t-ps5", name: "PlayStation 5", kind: "console", ip: "192.168.1.55", mac: "78:11:DC:99:14:01", vendor: "Sony", os: "PS5 OS 8.5", status: "online", rssi: -50, fs: fsConsole() },
    { id: "t-tv", name: "Sony Bravia", kind: "tv", ip: "192.168.1.56", mac: "E0:CB:1D:55:11:88", vendor: "Sony", os: "Android TV 12", status: "online", rssi: -46, fs: fsTv() },
    { id: "t-nas", name: "QNAP TS-453", kind: "nas", ip: "192.168.1.57", mac: "00:11:32:14:88:99", vendor: "QNAP", os: "QTS 5.1", status: "online", rssi: -42, fs: fsNas() },
  ],

  cafe: [
    { id: "c-router", name: "Mikrotik hAP ac²", kind: "router", ip: "10.0.0.1", mac: "00:1A:2B:3C:4D:5E", vendor: "Mikrotik", os: "RouterOS 7.10", status: "online", rssi: -64, fs: fsRouter() },
    { id: "c-phone-1", name: "iPhone (гость #14)", kind: "phone-ios", ip: "10.0.0.214", mac: "AC:1F:6B:14:88:01", vendor: "Apple", os: "iOS 17.5", status: "online", rssi: -78, fs: fsIos() },
    { id: "c-phone-2", name: "Android (гость #22)", kind: "phone-android", ip: "10.0.0.222", mac: "DA:A1:19:88:14:55", vendor: "Xiaomi", os: "Android 14", status: "online", rssi: -82, fs: fsAndroid() },
    { id: "c-laptop", name: "MacBook Air (гость)", kind: "laptop-mac", ip: "10.0.0.230", mac: "F8:FF:C2:01:14:88", vendor: "Apple", os: "macOS 13.6", status: "online", rssi: -76, fs: fsMac() },
    { id: "c-printer", name: "Чек-принтер", kind: "printer", ip: "10.0.0.50", mac: "B0:5C:DA:11:22:88", vendor: "Star Micronics", os: "STAR FW 1.2", status: "online", rssi: -80, fs: fsPrinter() },
  ],

  iot: [
    { id: "i-router", name: "Xiaomi Mesh Hub", kind: "router", ip: "192.168.31.1", mac: "AC:84:C6:55:11:F2", vendor: "Xiaomi", os: "MiOS 1.4", status: "online", rssi: -40, fs: fsRouter() },
    { id: "i-vacuum", name: "Roborock S7", kind: "mcu", ip: "192.168.31.18", mac: "AC:84:C6:14:88:01", vendor: "Xiaomi", os: "Roborock 4.5", status: "online", rssi: -56, fs: fsMcu() },
    { id: "i-thermo", name: "Термостат Aqara", kind: "mcu", ip: "192.168.31.19", mac: "00:15:8D:00:11:14", vendor: "Aqara", os: "ZB-FW 1.1", status: "online", rssi: -62, fs: fsMcu() },
    { id: "i-bulb-1", name: "Лампа Hue / Спальня", kind: "mcu", ip: "192.168.31.21", mac: "00:17:88:55:11:01", vendor: "Philips", os: "Hue FW 1.95", status: "online", rssi: -64, fs: fsMcu() },
    { id: "i-bulb-2", name: "Лампа Hue / Кухня", kind: "mcu", ip: "192.168.31.22", mac: "00:17:88:55:11:02", vendor: "Philips", os: "Hue FW 1.95", status: "online", rssi: -66, fs: fsMcu() },
    { id: "i-doorbell", name: "Дверной звонок", kind: "mcu", ip: "192.168.31.30", mac: "AC:84:C6:99:14:01", vendor: "Aqara", os: "ZB-FW 1.0", status: "online", rssi: -70, fs: fsMcu() },
    { id: "i-station", name: "Mi Smart Speaker", kind: "smart-speaker", ip: "192.168.31.40", mac: "78:11:DC:14:88:01", vendor: "Xiaomi", os: "MIUI Speaker 3", status: "online", rssi: -58, fs: fsSpeaker() },
    { id: "i-scale", name: "Mi Smart Scale", kind: "mcu", ip: "192.168.31.41", mac: "AC:84:C6:11:01:88", vendor: "Xiaomi", os: "MiBT FW 1.4", status: "off", rssi: -84, fs: fsMcu() },
  ],

  hidden: [
    { id: "x-router", name: "Скрытая точка доступа", kind: "router", ip: "10.10.10.1", mac: "DE:AD:BE:EF:00:11", vendor: "—", os: "Custom build", status: "online", rssi: -68, fs: fsRouter() },
    { id: "x-host", name: "ARCHIVE-NODE", kind: "pc-linux", ip: "10.10.10.7", mac: "00:25:90:DE:AD:01", vendor: "Supermicro", os: "Alpine Linux 3.19", status: "warn", rssi: -72, fs: fsLinux() },
  ],
}

const FALLBACK: NetDevice[] = NETWORK_DEVICES.home

export function getNetworkDevices(networkId: string): NetDevice[] {
  return NETWORK_DEVICES[networkId] ?? FALLBACK
}

// Иконка по типу устройства (для UI). Вернём имя shadcn/heroicons-стиля,
// которые уже определены в Icon-компоненте page.tsx; мы используем
// аналогичные имена и локально маппим в DevicesView.
export function deviceIconName(kind: DeviceKind): string {
  switch (kind) {
    case "router": return "router"
    case "mcu": return "chip"
    case "phone-ios":
    case "phone-android": return "phone"
    case "tablet-ios": return "tablet"
    case "laptop-mac":
    case "laptop-win": return "laptop"
    case "pc-windows":
    case "pc-linux": return "pc"
    case "tv": return "tv"
    case "ip-cam": return "cam"
    case "nas": return "nas"
    case "printer": return "printer"
    case "smart-speaker": return "smart"
    case "console": return "console"
  }
}

export function deviceKindLabel(kind: DeviceKind): string {
  switch (kind) {
    case "router": return "Маршрутизатор"
    case "mcu": return "Микроконтроллер"
    case "phone-ios": return "Смартфон (iOS)"
    case "phone-android": return "Смартфон (Android)"
    case "tablet-ios": return "Планшет (iPadOS)"
    case "laptop-mac": return "Ноутбук (macOS)"
    case "laptop-win": return "Ноутбук (Windows)"
    case "pc-windows": return "ПК (Windows)"
    case "pc-linux": return "ПК (Linux)"
    case "tv": return "Smart TV"
    case "ip-cam": return "IP-камера"
    case "nas": return "NAS"
    case "printer": return "Принтер"
    case "smart-speaker": return "Умная колонка"
    case "console": return "Игровая консоль"
  }
}
