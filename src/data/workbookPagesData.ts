// src/data/workbookPagesData.ts
// Metadata và phân loại 48 trang sách "Vở Học Sinh Chữ Đẹp 1 - Bản Điện Tử"
// Phục vụ làm bộ dữ liệu huấn luyện & đối soát thị giác máy tính AI (Ground Truth)

import rawWorkbookPages from "../../public/data/workbook_pages.json";

export type WorkbookCategoryKey =
  | "all"
  | "start"
  | "single_letters"
  | "digraphs"
  | "words_sentences"
  | "advanced"
  | "ai_ground_truth";

export interface WorkbookCategory {
  key: WorkbookCategoryKey;
  label: string;
  icon: string;
  badge: string;
  description: string;
}

export interface WorkbookPageItem {
  pageNumber: number;
  title: string;
  category: "start" | "single_letters" | "digraphs" | "words_sentences" | "advanced";
  categoryLabel: string;
  lessons: string[];
  focusLetters: string[];
  aiRole: string;
  pedagogicalNote: string;
  isGroundTruthHighlight: boolean;
  relatedMasters: string[];
  imageWebp: string;
  imageJpg: string;
  pdfUrl: string;
  quickAction: {
    type: "writing" | "grader" | "strokes" | "digraphs";
    targetId?: string;
    targetLetter?: string;
  } | null;
}

export const WORKBOOK_CATEGORIES: WorkbookCategory[] = [
  {
    key: "all",
    label: "Tất Cả 48 Trang",
    icon: "📚",
    badge: "Trọn Bộ",
    description: "Toàn bộ 48 trang sách ghim lồng số hóa từ giáo trình Vở Chữ Đẹp Lớp 1",
  },
  {
    key: "ai_ground_truth",
    label: "Dữ Liệu Huấn Luyện AI",
    icon: "🤖",
    badge: "Ground Truth",
    description: "Các trang dữ liệu vàng huấn luyện và kiểm thử thuật toán AI bóc tách vi sai",
  },
  {
    key: "start",
    label: "Nét Cơ Bản & Khởi Đầu",
    icon: "✏️",
    badge: "Trang 1 - 4",
    description: "Bìa sách, lời mở đầu, 11 nét viết cốt lõi và chữ số học 0 đến 10",
  },
  {
    key: "single_letters",
    label: "Âm Đơn & Chữ Cái",
    icon: "🅰️",
    badge: "Trang 5 - 18",
    description: "29 chữ cái cơ bản: nét móc, nét cong, nét thắt, nét khuyết (Bài 1 - 24)",
  },
  {
    key: "digraphs",
    label: "Vần Ghép & Âm Đôi",
    icon: "🧩",
    badge: "Trang 19 - 36",
    description: "Kỹ thuật nối nét liên tục: ch, kh, nh, th, ph, ng, ngh, qu, gi, tr (Bài 25 - 60)",
  },
  {
    key: "words_sentences",
    label: "Từ Ngữ & Câu Ứng Dụng",
    icon: "📖",
    badge: "Trang 37 - 47",
    description: "Khoảng cách chữ o, căn dòng kẻ ngang, thơ ca và văn bản trôi chảy (Bài 61 - 80)",
  },
  {
    key: "advanced",
    label: "Luyện Chữ Cỡ Nhỏ",
    icon: "📐",
    badge: "Trang 48",
    description: "Kỹ năng nâng cao: thu nhỏ chữ về 1 ô ly chuẩn bị chuyển tiếp lớp lớn",
  },
];

export const WORKBOOK_PAGES: WorkbookPageItem[] = rawWorkbookPages as WorkbookPageItem[];

export function getWorkbookPageByNumber(pageNumber: number): WorkbookPageItem | undefined {
  return WORKBOOK_PAGES.find((p) => p.pageNumber === pageNumber);
}

export function getWorkbookPagesByCategory(catKey: WorkbookCategoryKey): WorkbookPageItem[] {
  if (catKey === "all") return WORKBOOK_PAGES;
  if (catKey === "ai_ground_truth") {
    return WORKBOOK_PAGES.filter((p) => p.isGroundTruthHighlight);
  }
  return WORKBOOK_PAGES.filter((p) => p.category === catKey);
}
