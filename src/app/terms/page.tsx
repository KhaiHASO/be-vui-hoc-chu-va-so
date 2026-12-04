import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Điều Khoản Sử Dụng",
  description: "Điều khoản sử dụng dịch vụ học liệu số và ôn tập lớp 1 Bé Vui Học Chữ Và Số.",
};

export default function TermsPage() {
  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-800 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">Điều Khoản Sử Dụng</h1>
              <p className="text-xs text-slate-500">Nền tảng giáo dục Bé Vui Học Chữ Và Số (bevuihocchuvaso.site)</p>
            </div>
          </div>
          <Link
            href="/"
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </Link>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">1. Phạm vi dịch vụ</h2>
          <p>
            Bé Vui Học Chữ Và Số cung cấp học liệu tương tác miễn phí dùng thử và các gói tài khoản VIP mở rộng dành cho
            phụ huynh, học sinh tiền tiểu học &amp; lớp 1.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">2. Quy định tài khoản</h2>
          <p>
            Mỗi tài khoản VIP phục vụ tối đa 3 thiết bị trong gia đình. Nghiêm cấm chia sẻ công khai tài khoản hoặc sử
            dụng công cụ tự động để khai thác ngân hàng đề trái phép.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">3. Thanh toán &amp; Kích hoạt gói VIP</h2>
          <p>
            Các gói VIP được kích hoạt ngay sau khi giao dịch chuyển khoản VietQR được xác nhận thành công hoặc khi nhập
            mã kích hoạt hợp lệ.
          </p>
        </section>
      </div>
    </div>
  );
}
