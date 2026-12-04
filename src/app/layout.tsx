import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://bevuihocchuvaso.site"),
  title: {
    default: "Bé Vui Học Chữ Và Số — Học Chữ Cái 3D, Tập Viết Ô Ly, AI Chấm Bài & Toán Singapore Lớp 1",
    template: "%s | Bé Vui Học Chữ Và Số",
  },
  description:
    "Nền tảng học liệu số tương tác miễn phí cho trẻ tiền tiểu học và lớp 1: 29 chữ cái 3D phát âm chuẩn, luyện 11 nét cơ bản, bảng viết ô ly, AI chấm và soi nét chữ đẹp, Vở tập viết 48 trang và Toán tách - gộp Singapore CPA.",
  keywords: [
    "Bé Vui Học Chữ Và Số",
    "Học chữ cái tiếng Việt 3D",
    "Bé tập viết chữ lớp 1",
    "AI chấm bài tập viết",
    "Vở học sinh chữ đẹp lớp 1",
    "Toán lớp 1 Singapore CPA",
    "Tách gộp số lớp 1",
    "Tiền tiểu học",
    "Học liệu số Bộ Giáo Dục",
  ],
  authors: [{ name: "Dự Án Bé Vui Học Chữ Và Số" }],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Bé Vui Học Chữ Và Số — Học Chữ Cái 3D, Tập Viết AI & Toán Singapore Lớp 1",
    description:
      "Khám phá 29 chữ cái 3D, bảng viết ô ly chuẩn Bộ GD&ĐT, AI chấm & soi nét bài viết tay và 5 trò chơi Toán tách - gộp Singapore cho bé tiền tiểu học & lớp 1.",
    url: "https://bevuihocchuvaso.site",
    siteName: "Bé Vui Học Chữ Và Số",
    type: "website",
    locale: "vi_VN",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
