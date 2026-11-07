export interface RealAccessLog {
  id: string;
  timestamp: number; // Unix timestamp ms
  timeStr: string; // Định dạng ngày giờ: "14:25:30 24/10/2026"
  ip: string; // IP gốc (lưu server)
  maskedIp: string; // IP che nhẹ 3 số cuối: "103.199.32.xxx"
  city: string; // "Hồ Chí Minh", "Hà Nội", "Biên Hòa"
  region: string; // "Ho Chi Minh", "Hanoi", "Đồng Nai"
  country: string; // "Việt Nam"
  isp: string; // "MOBIFONE", "Viettel", "VNPT", "FPT Telecom"
  device: "Máy tính bàn / Laptop" | "Điện thoại Di động" | "iPad / Máy tính bảng" | "Bot Tìm kiếm";
  browser: string; // "Google Chrome", "Apple Safari", "Microsoft Edge"
  os: string; // "macOS", "iOS", "Android", "Windows"
  actionType:
    | "page_view"
    | "letter_view"
    | "writing_practice"
    | "ai_grader"
    | "strokes"
    | "digraphs"
    | "math_game"
    | "parent_guide"
    | "stroke_view"
    | "digraph_view"
    | "audio_guide"
    | "resource_download"
    | string;
  actionName: string; // Tên bài học / hành động bé hoặc phụ huynh thực hiện
  path: string; // Đường dẫn tương tác
  isDev: boolean; // true nếu là Chủ sản phẩm / Kỹ sư
  statusCode: number; // 200, 206...
}

export interface RealAccessStats {
  totalVisits: number;
  todayVisits: number;
  activeNow: number;
  uniqueIpsCount: number;
  uniqueProvincesCount: number;
  startDate?: string;
  topProvinces: { name: string; count: number }[];
  topDevices: { name: string; count: number }[];
  topModules?: { name: string; count: number }[];
  timeline?: { date: string; visits: number }[];
  lastUpdated: number;
}

export interface AccessLogApiResponse {
  success: boolean;
  stats: RealAccessStats;
  logs: RealAccessLog[];
  isClientDev: boolean;
  clientIp: string;
  clientLocation: string;
}
