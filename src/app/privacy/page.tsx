import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Chính Sách Bảo Mật",
  description: "Chính sách bảo mật dữ liệu người dùng và học sinh của nền tảng Bé Vui Học Chữ Và Số.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-800 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">Chính Sách Bảo Mật</h1>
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
          <h2 className="text-base font-black text-slate-900">1. Thông tin chúng tôi thu thập</h2>
          <p>
            Khi phụ huynh đăng ký hoặc đăng nhập bằng Số điện thoại, Google hoặc Facebook trên{" "}
            <strong>bevuihocchuvaso.site</strong>, chúng tôi chỉ thu thập các thông tin cơ bản gồm: tên hiển thị, email
            (hoặc số điện thoại), ảnh đại diện và lịch sử bài tập/điểm số của bé trên hệ thống.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">2. Mục đích sử dụng thông tin</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Xác thực tài khoản phụ huynh và đồng bộ tiến độ ôn tập, kết quả kiểm tra HK1 của bé giữa các thiết bị.</li>
            <li>Kích hoạt và quản lý thời hạn gói VIP/tài khoản nâng cao sau khi phụ huynh thanh toán.</li>
            <li>Tuyệt đối không chia sẻ, mua bán hoặc cung cấp dữ liệu cá nhân cho bên thứ ba phục vụ quảng cáo.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">3. Bảo vệ trẻ em &amp; Quyền xóa dữ liệu</h2>
          <p>
            Sản phẩm được thiết kế an toàn cho học sinh tiền tiểu học và lớp 1 sử dụng cùng sự đồng hành của phụ huynh.
            Phụ huynh có quyền yêu cầu xem, chỉnh sửa hoặc xóa toàn bộ dữ liệu tài khoản của mình bất kỳ lúc nào bằng
            cách liên hệ bộ phận hỗ trợ qua trang chủ hoặc số Zalo hỗ trợ hiển thị trên hệ thống.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-base font-black text-slate-900">4. Cookie &amp; Phiên đăng nhập</h2>
          <p>
            Hệ thống sử dụng cookie bảo mật (<code>HttpOnly</code>) duy nhất nhằm duy trì phiên đăng nhập an toàn và
            chống truy cập trái phép.
          </p>
        </section>
      </div>
    </div>
  );
}
