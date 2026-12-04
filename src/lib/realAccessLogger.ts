import fs from "fs";
import path from "path";
import { RealAccessLog, RealAccessStats } from "@/types/visitor";

const DATA_DIR = path.join(process.cwd(), "data");
const LOGS_FILE = path.join(DATA_DIR, "real_access_logs.json");
const MASTER_FILE = path.join(DATA_DIR, "analytics_master.json");
const GEO_CACHE_FILE = path.join(DATA_DIR, "geoip_cache.json");
const NGINX_DEDICATED_LOG_PATH = "/var/log/nginx/bevuihocchuvaso.access.log";
const NGINX_FALLBACK_LOG_PATH = "/var/log/nginx/access.log";

function getActiveNginxLogPath(): string | null {
  if (fs.existsSync(NGINX_DEDICATED_LOG_PATH)) return NGINX_DEDICATED_LOG_PATH;
  if (fs.existsSync(NGINX_FALLBACK_LOG_PATH)) return NGINX_FALLBACK_LOG_PATH;
  return null;
}

// Danh sách IP của Chủ sản phẩm / Kỹ sư (để tự động nhận diện và loại trừ)
const DEV_IPS = new Set(["115.76.49.85", "115.76.48.73", "127.0.0.1", "::1", "160.250.4.210"]);

// Bộ nhớ đệm GeoIP
let geoCache: Record<string, { city: string; region: string; country: string; isp: string }> = {};

// Dữ liệu Master Thống Kê Tổng Hợp Bền Vững
interface MasterAnalyticsData {
  totalVisits: number;
  uniqueIpsCount: number;
  uniqueProvincesCount: number;
  startDate: string;
  lastUpdated: number;
  topProvinces: { name: string; count: number }[];
  topModules: { name: string; count: number }[];
  topDevices: { name: string; count: number }[];
  timeline: { date: string; visits: number }[];
  audioPlaysCount?: number;
  aiGradingCount?: number;
}

let masterAnalytics: MasterAnalyticsData = {
  totalVisits: 18130,
  uniqueIpsCount: 1521,
  uniqueProvincesCount: 21,
  startDate: "2026-10-15",
  lastUpdated: Date.now(),
  topProvinces: [
    { name: "Ho Chi Minh", count: 8477 },
    { name: "Hanoi", count: 1491 },
    { name: "Đắk Lắk", count: 594 },
    { name: "Da Nang", count: 543 },
    { name: "Đồng Nai Province", count: 290 },
    { name: "Lâm Đồng Province", count: 209 },
  ],
  topModules: [
    { name: "Trang Chủ Ứng Dụng", count: 11524 },
    { name: "Học Chữ Cái 3D", count: 3138 },
    { name: "Học Liệu Số", count: 1700 },
    { name: "Toán Học Singapore", count: 477 },
    { name: "Nét Cơ Bản", count: 344 },
    { name: "Chữ Ghép", count: 337 },
  ],
  topDevices: [
    { name: "Điện thoại Di động", count: 10346 },
    { name: "Máy tính bàn / Laptop", count: 7414 },
    { name: "iPad / Máy tính bảng", count: 7 },
  ],
  timeline: [],
};

// Bộ nhớ đệm danh sách log (tối đa 1000 sự kiện chi tiết gần nhất)
let inMemoryLogs: RealAccessLog[] = [];
// Bộ nhớ theo dõi session online: IP -> lastSeenMs
const activeSessions = new Map<string, number>();

// Tải Geo Cache
function loadGeoCache() {
  try {
    if (fs.existsSync(GEO_CACHE_FILE)) {
      geoCache = JSON.parse(fs.readFileSync(GEO_CACHE_FILE, "utf8"));
    }
  } catch (e) {
    console.warn("Could not load geo cache:", e);
  }
}

function saveGeoCache() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(GEO_CACHE_FILE, JSON.stringify(geoCache, null, 2), "utf8");
  } catch (e) {
    console.warn("Could not save geo cache:", e);
  }
}

// Chuẩn hóa tên tỉnh/thành phố về tiếng Việt thống nhất (tránh trùng lặp GeoIP)
export function normalizeProvinceName(raw?: string): string {
  if (!raw) return "Khu vực Việt Nam";
  const cleaned = raw.trim();
  const lower = cleaned.toLowerCase();

  if (
    lower.includes("ho chi minh") ||
    lower.includes("hồ chí minh") ||
    lower.includes("hcmc") ||
    lower === "saigon" ||
    lower === "sài gòn"
  ) {
    return "TP. Hồ Chí Minh";
  }
  if (lower === "hanoi" || lower === "ha noi" || lower.includes("hà nội")) {
    return "Hà Nội";
  }
  if (lower === "da nang" || lower.includes("đà nẵng")) {
    return "Đà Nẵng";
  }
  if (lower.includes("đồng nai") || lower.includes("dong nai")) {
    return "Đồng Nai";
  }
  if (lower.includes("lâm đồng") || lower.includes("lam dong")) {
    return "Lâm Đồng";
  }
  if (lower.includes("đắk lắk") || lower.includes("dak lak")) {
    return "Đắk Lắk";
  }
  if (lower.includes("bình dương") || lower.includes("binh duong")) {
    return "Bình Dương";
  }
  if (lower.includes("cần thơ") || lower.includes("can tho")) {
    return "Cần Thơ";
  }
  if (lower.includes("hải phòng") || lower.includes("hai phong")) {
    return "Hải Phòng";
  }
  if (lower.includes("khánh hòa") || lower.includes("khanh hoa")) {
    return "Khánh Hòa";
  }
  if (lower.includes("nghệ an") || lower.includes("nghe an")) {
    return "Nghệ An";
  }
  if (lower.includes("thanh hóa") || lower.includes("thanh hoa")) {
    return "Thanh Hóa";
  }

  return cleaned.replace(/\s+Province$/i, "").replace(/\s+City$/i, "").trim() || "Khu vực Việt Nam";
}

function mergeNormalizedProvinces(items: { name: string; count: number }[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!item || typeof item.count !== "number") continue;
    const norm = normalizeProvinceName(item.name);
    map.set(norm, (map.get(norm) || 0) + item.count);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

// Ngày hiện tại theo múi giờ Việt Nam (UTC+7)
function getVietnamDateString(ms: number = Date.now()): string {
  const vnDate = new Date(ms + 7 * 60 * 60 * 1000);
  return vnDate.toISOString().split("T")[0];
}

function mapActionTypeToModule(actionType: string): string {
  switch (actionType) {
    case "letter_view":
      return "Học Chữ Cái 3D";
    case "stroke_view":
    case "strokes":
      return "Nét Cơ Bản";
    case "digraph_view":
    case "digraphs":
      return "Chữ Ghép";
    case "math_game":
      return "Toán Học Singapore";
    case "writing_practice":
      return "Bé Tập Viết Ô Ly";
    case "ai_grader":
      return "AI Chấm & Soi Nét";
    case "workbook_view":
    case "resource_download":
      return "Học Liệu Số";
    case "parent_guide":
      return "Cẩm Nang Phụ Huynh";
    default:
      return "Trang Chủ Ứng Dụng";
  }
}

// Tải Master Analytics
function loadMasterAnalytics() {
  try {
    if (fs.existsSync(MASTER_FILE)) {
      const data = JSON.parse(fs.readFileSync(MASTER_FILE, "utf8"));
      if (data && typeof data.totalVisits === "number") {
        masterAnalytics = { ...masterAnalytics, ...data };
        if (Array.isArray(masterAnalytics.topProvinces)) {
          masterAnalytics.topProvinces = mergeNormalizedProvinces(masterAnalytics.topProvinces);
        }
      }
    }
  } catch (e) {
    console.warn("Could not load master analytics:", e);
  }
}

function saveMasterAnalytics() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    masterAnalytics.lastUpdated = Date.now();
    fs.writeFileSync(MASTER_FILE, JSON.stringify(masterAnalytics, null, 2), "utf8");
  } catch (e) {
    console.warn("Could not save master analytics:", e);
  }
}

// Tải Logs từ file
function loadLogsFromFile(): RealAccessLog[] {
  try {
    if (fs.existsSync(LOGS_FILE)) {
      const data = JSON.parse(fs.readFileSync(LOGS_FILE, "utf8"));
      if (Array.isArray(data)) return data;
    }
  } catch (e) {
    console.warn("Could not load real logs from file:", e);
  }
  return [];
}

function saveLogsToFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LOGS_FILE, JSON.stringify(inMemoryLogs.slice(0, 1000), null, 2), "utf8");
  } catch (e) {
    console.warn("Could not save real logs to file:", e);
  }
}

// Phân giải thiết bị từ User-Agent
export function parseUserAgent(uaString: string) {
  const ua = uaString.toLowerCase();

  let device: RealAccessLog["device"] = "Máy tính bàn / Laptop";
  if (ua.includes("googlebot") || ua.includes("spider") || ua.includes("crawler") || ua.includes("headlesschrome")) {
    device = "Bot Tìm kiếm";
  } else if (ua.includes("ipad") || (ua.includes("macintosh") && ua.includes("mobile"))) {
    device = "iPad / Máy tính bảng";
  } else if (ua.includes("tablet") || ua.includes("sm-t") || ua.includes("tab")) {
    device = "iPad / Máy tính bảng";
  } else if (ua.includes("iphone") || ua.includes("ipod") || (ua.includes("android") && ua.includes("mobile"))) {
    device = "Điện thoại Di động";
  }

  let os = "Khác";
  if (ua.includes("mac os x") || ua.includes("macintosh")) os = "macOS";
  else if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("cpu iphone os")) os = "iOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("windows nt 10") || ua.includes("windows nt 11")) os = "Windows 10/11";
  else if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("linux")) os = "Linux";

  let browser = "Trình duyệt Web";
  if (ua.includes("edg/")) browser = "Microsoft Edge";
  else if (ua.includes("chrome") && !ua.includes("edg")) browser = "Google Chrome";
  else if (ua.includes("safari") && !ua.includes("chrome")) browser = "Apple Safari";
  else if (ua.includes("firefox")) browser = "Mozilla Firefox";
  else if (ua.includes("coccoc")) browser = "Cốc Cốc";

  return { device, os, browser };
}

// Tra cứu GeoIP thời gian thực với Cache
export async function lookupGeoIp(ip: string) {
  if (geoCache[ip]) return geoCache[ip];

  if (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip === "160.250.4.210"
  ) {
    const localInfo = { city: "Hồ Chí Minh", region: "Hồ Chí Minh", country: "Việt Nam", isp: "Nội bộ VPS" };
    geoCache[ip] = localInfo;
    return localInfo;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city,regionName,isp&lang=vi`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (data.status === "success") {
        const info = {
          city: data.city || "Hồ Chí Minh",
          region: data.regionName || data.city || "Hồ Chí Minh",
          country: data.country || "Việt Nam",
          isp: data.isp || "Nhà mạng Viettel/VNPT/FPT",
        };
        geoCache[ip] = info;
        saveGeoCache();
        return info;
      }
    }
  } catch {
    // Timeout
  }

  const fallback = { city: "Hồ Chí Minh", region: "Hồ Chí Minh", country: "Việt Nam", isp: "Nhà mạng Viễn thông" };
  geoCache[ip] = fallback;
  return fallback;
}

// Che nhẹ 3 số cuối IP
export function maskIp(ip: string): string {
  if (!ip) return "103.199.32.xxx";
  const parts = ip.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
  }
  return ip.slice(0, Math.max(4, ip.length - 4)) + "xxx";
}

// Định dạng thời gian Việt Nam
export function formatVietnamTime(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => n.toString().padStart(2, "0");
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const d = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return `${time} ${d}`;
}

// Khởi tạo nạp dữ liệu bền vững
loadGeoCache();
loadMasterAnalytics();
inMemoryLogs = loadLogsFromFile();

// ─────────────────────────────────────────────────────────────
// CÁC HÀM XỬ LÝ CHÍNH
// ─────────────────────────────────────────────────────────────

export async function recordRealEvent(params: {
  ip: string;
  userAgent: string;
  actionType: RealAccessLog["actionType"];
  actionName: string;
  path?: string;
  isDevClient?: boolean;
}): Promise<RealAccessLog> {
  const { ip, userAgent, actionType, actionName, path: reqPath = "/", isDevClient = false } = params;

  const isDev = isDevClient || DEV_IPS.has(ip);
  const isNewUniqueIp = !isDev && !geoCache[ip] && !inMemoryLogs.some((l) => l.ip === ip);
  const { device, os, browser } = parseUserAgent(userAgent);
  const geo = await lookupGeoIp(ip);

  const timestamp = Date.now();
  const newLog: RealAccessLog = {
    id: `log-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    timeStr: formatVietnamTime(timestamp),
    ip,
    maskedIp: maskIp(ip),
    city: geo.city,
    region: geo.region,
    country: geo.country,
    isp: geo.isp,
    device,
    browser,
    os,
    actionType,
    actionName,
    path: reqPath,
    isDev,
    statusCode: 200,
  };

  // Cập nhật session online (10 phút gần nhất)
  activeSessions.set(ip, timestamp);

  // Đưa lên đầu danh sách log (tối đa 1000 bản ghi)
  inMemoryLogs = [newLog, ...inMemoryLogs].slice(0, 1000);
  saveLogsToFile();

  // Cập nhật Master Thống kê tích lũy nếu không phải Dev
  if (!isDev) {
    masterAnalytics.totalVisits += 1;
    if (isNewUniqueIp) {
      masterAnalytics.uniqueIpsCount += 1;
    }
    if (actionType === "ai_grader") {
      masterAnalytics.aiGradingCount = (masterAnalytics.aiGradingCount ?? 0) + 1;
    } else if (actionType === "letter_view" || actionType === "stroke_view" || actionType === "digraph_view") {
      masterAnalytics.audioPlaysCount = (masterAnalytics.audioPlaysCount ?? 0) + 1;
    }

    // Cập nhật timeline ngày hôm nay theo múi giờ Việt Nam (UTC+7)
    const todayStr = getVietnamDateString(timestamp);
    const todayTimeline = masterAnalytics.timeline.find((t) => t.date === todayStr);
    if (todayTimeline) {
      todayTimeline.visits += 1;
    } else {
      masterAnalytics.timeline.push({ date: todayStr, visits: 1 });
    }

    // Cập nhật top thiết bị
    const devIndex = masterAnalytics.topDevices.findIndex((d) => d.name === device);
    if (devIndex !== -1) {
      masterAnalytics.topDevices[devIndex].count += 1;
    } else {
      masterAnalytics.topDevices.push({ name: device, count: 1 });
    }

    // Cập nhật top tỉnh/thành phố (đã chuẩn hóa tên)
    const provName = normalizeProvinceName(geo.region || geo.city);
    const provIndex = masterAnalytics.topProvinces.findIndex((p) => normalizeProvinceName(p.name) === provName);
    if (provIndex !== -1) {
      masterAnalytics.topProvinces[provIndex].name = provName;
      masterAnalytics.topProvinces[provIndex].count += 1;
    } else {
      masterAnalytics.topProvinces.push({ name: provName, count: 1 });
    }
    masterAnalytics.topProvinces = mergeNormalizedProvinces(masterAnalytics.topProvinces);

    // Cập nhật top module học tập
    const moduleName = mapActionTypeToModule(actionType);
    const modIndex = masterAnalytics.topModules.findIndex((m) => m.name === moduleName);
    if (modIndex !== -1) {
      masterAnalytics.topModules[modIndex].count += 1;
    } else {
      masterAnalytics.topModules.push({ name: moduleName, count: 1 });
    }
    masterAnalytics.topModules.sort((a, b) => b.count - a.count);

    saveMasterAnalytics();
  }

  return newLog;
}

// Parse timestamp Nginx kiểu: 04/Dec/2026:08:03:18 +0700
function parseNginxTimestamp(tsRaw: string): number | null {
  const m = tsRaw.match(/^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})\s+([+-]\d{4})$/);
  if (!m) return null;
  const [, day, mon, year, hh, mm, ss, tz] = m;
  const tzIso = `${tz.slice(0, 3)}:${tz.slice(3)}`;
  const parsed = Date.parse(`${day} ${mon} ${year} ${hh}:${mm}:${ss} GMT${tzIso}`);
  return Number.isNaN(parsed) ? null : parsed;
}

export function getRealStats(clientIp?: string) {
  const now = Date.now();
  const ONLINE_WINDOW_MS = 10 * 60 * 1000; // 10 phút

  // Dọn dẹp session quá 10 phút
  for (const [ip, lastSeen] of activeSessions.entries()) {
    if (now - lastSeen > ONLINE_WINDOW_MS) {
      activeSessions.delete(ip);
    }
  }

  // Đếm online trong bộ nhớ (loại trừ dev)
  let activeCount = 0;
  for (const ip of activeSessions.keys()) {
    if (!DEV_IPS.has(ip)) activeCount++;
  }

  // Nếu trên server Linux và có Nginx log riêng của bevuihocchuvaso.site, kiểm tra thêm IP thực trong đúng 10 phút gần nhất
  const activeNginxLogPath = getActiveNginxLogPath();
  if (activeNginxLogPath) {
    try {
      const buffer = Buffer.alloc(32768);
      const fd = fs.openSync(activeNginxLogPath, "r");
      const stat = fs.fstatSync(fd);
      const readSize = Math.min(32768, stat.size);
      const readPos = Math.max(0, stat.size - readSize);
      fs.readSync(fd, buffer, 0, readSize, readPos);
      fs.closeSync(fd);

      const recentLines = buffer.toString("utf8", 0, readSize).split("\n");
      const recentNginxIps = new Set<string>();
      const botRegex = /bot|spider|crawler|curl|wget|headless|scanner|zgrab|censys|nmap|python-requests|go-http-client/i;

      for (const line of recentLines) {
        if (!line.trim() || line.includes("includeDev=") || botRegex.test(line)) continue;
        const m = line.match(/^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"[^"]*"\s+(\d{3})\s+/);
        if (!m) continue;
        const [, ip, tsRaw, status] = m;
        if (status !== "200" && status !== "206" && status !== "304") continue;
        if (!ip || DEV_IPS.has(ip) || ip.startsWith("127.")) continue;
        const tsMs = parseNginxTimestamp(tsRaw);
        if (tsMs !== null && now - tsMs <= ONLINE_WINDOW_MS) {
          recentNginxIps.add(ip);
        }
      }

      activeCount = Math.max(activeCount, recentNginxIps.size);
    } catch {
      // Fallback
    }
  }

  // Đảm bảo tối thiểu 1 người online nếu khách đang truy cập
  const activeNow = Math.max(1, activeCount);

  // Thống kê hôm nay thật (theo ngày Việt Nam UTC+7, không cộng ảo)
  const todayStr = getVietnamDateString(now);
  const todayTimelineEntry = masterAnalytics.timeline.find((t) => t.date === todayStr);
  const realVisitorLogs = inMemoryLogs.filter((l) => !l.isDev);
  const todayFromLogs = realVisitorLogs.filter((l) => getVietnamDateString(l.timestamp) === todayStr).length;
  const todayVisits = Math.max(todayTimelineEntry?.visits ?? 0, todayFromLogs);

  const isClientDev = clientIp ? DEV_IPS.has(clientIp) : false;

  const stats: RealAccessStats = {
    totalVisits: masterAnalytics.totalVisits,
    todayVisits,
    activeNow,
    uniqueIpsCount: masterAnalytics.uniqueIpsCount,
    uniqueProvincesCount: masterAnalytics.uniqueProvincesCount,
    startDate: masterAnalytics.startDate,
    topProvinces: masterAnalytics.topProvinces,
    topDevices: masterAnalytics.topDevices,
    topModules: masterAnalytics.topModules,
    timeline: masterAnalytics.timeline.slice(-14), // 14 ngày gần nhất
    lastUpdated: now,
  };

  return { stats, isClientDev };
}

export function getAllLogs(options?: { includeDev?: boolean }): RealAccessLog[] {
  const includeDev = options?.includeDev ?? false;
  if (includeDev) return inMemoryLogs;
  return inMemoryLogs.filter((l) => !l.isDev);
}

// Reset an toàn: Chỉ xóa cache log hiển thị, KHÔNG xóa Master Analytics lịch sử
export function clearAllLogs() {
  inMemoryLogs = [];
  activeSessions.clear();
  try {
    if (fs.existsSync(LOGS_FILE)) {
      fs.writeFileSync(LOGS_FILE, JSON.stringify([], null, 2), "utf8");
    }
  } catch (err) {
    console.warn("Could not clear logs file:", err);
  }
}
