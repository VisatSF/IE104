import { Link } from "react-router-dom";
import { Heart, Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 bg-white/70 border-t border-regal-navy/10 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Cột 1: Brand Logo & Giới thiệu */}
          <div className="md:col-span-2 space-y-4">
            <Link
              to="/"
              className="inline-block"
            >
              <span className="text-3xl font-extrabold tracking-tight">
                <span className="text-tomato">Yum</span>
                <span className="text-regal-navy">Path</span>
              </span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-regal-navy/70">
              Cộng đồng khám phá, đánh giá và chia sẻ trải nghiệm ẩm thực hàng đầu tại TP. Hồ Chí Minh. Tìm kiếm quán ăn ngon, lưu lại địa điểm gu của bạn và cùng lan tỏa đam mê ẩm thực.
            </p>
            <div className="flex items-center gap-2 pt-2 font-bold text-xs text-regal-navy/60">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-royal-gold/30 text-regal-navy rounded-full">
                <Sparkles className="size-3 text-tomato" />
                Đồ án môn IE104 - Phát triển Ứng dụng Web
              </span>
            </div>
          </div>

          {/* Cột 2: Điều hướng nhanh */}
          <div>
            <h3 className="font-heading font-extrabold text-sm text-regal-navy uppercase tracking-wider mb-4">
              Khám phá
            </h3>
            <ul className="space-y-2.5 text-sm font-semibold text-regal-navy/70">
              <li>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 transition-colors hover:text-tomato"
                >
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 transition-colors hover:text-tomato"
                >
                  Bảng tin cộng đồng
                </Link>
              </li>
              <li>
                <Link
                  to="/nearby"
                  className="inline-flex items-center gap-2 transition-colors hover:text-tomato"
                >
                  Quán ăn gần đây (Map)
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  className="inline-flex items-center gap-2 transition-colors hover:text-tomato"
                >
                  Tìm kiếm & Bộ lọc
                </Link>
              </li>
              <li>
                <Link
                  to="/favorites"
                  className="inline-flex items-center gap-2 transition-colors hover:text-tomato"
                >
                  Quán đã lưu
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Công nghệ & Thông tin */}
          <div>
            <h3 className="font-heading font-extrabold text-sm text-regal-navy uppercase tracking-wider mb-4">
              Công nghệ
            </h3>
            <ul className="space-y-2 text-xs font-semibold text-regal-navy/60">
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-tomato" />
                React 19 & TailwindCSS
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-tomato" />
                Node.js & Express.js
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-tomato" />
                MongoDB Atlas & GeoJSON
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-tomato" />
                Cloudinary Media CDN
              </li>
              <li className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-tomato" />
                Mapbox GL Navigation
              </li>
            </ul>
          </div>
        </div>

        {/* Dòng bản quyền dưới cùng */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 mt-12 font-medium text-xs text-regal-navy/50
          border-t border-regal-navy/10 sm:flex-row">
          {/* Năm được lấy từ ngày hiện tại để tự cập nhật mỗi năm. */}
          <p>
            © {new Date().getFullYear()} <strong className="font-bold text-regal-navy">YumPath</strong>. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5">
            Thiết kế với <Heart className="size-3.5 fill-tomato text-tomato" /> dành cho tín đồ ẩm thực Sài Gòn
          </p>
        </div>
      </div>
    </footer>
  );
}
