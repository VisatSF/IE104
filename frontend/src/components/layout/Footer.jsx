import { Link } from "react-router-dom";
import { Heart, Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-regal-navy/10 bg-white/70 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Cột 1: Brand Logo & Giới thiệu */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-block">
              <span className="text-3xl font-extrabold tracking-tight">
                <span className="text-tomato">Yum</span>
                <span className="text-regal-navy">Path</span>
              </span>
            </Link>
            <p className="text-sm text-regal-navy/70 max-w-md leading-relaxed">
              Cộng đồng khám phá, đánh giá và chia sẻ trải nghiệm ẩm thực hàng đầu tại TP. Hồ Chí Minh. Tìm kiếm quán ăn ngon, lưu lại địa điểm gu của bạn và cùng lan tỏa đam mê ẩm thực.
            </p>
            <div className="flex items-center gap-2 pt-2 text-xs font-bold text-regal-navy/60">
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
                <Link to="/" className="hover:text-tomato transition-colors inline-flex items-center gap-2">
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-tomato transition-colors inline-flex items-center gap-2">
                  Bảng tin cộng đồng
                </Link>
              </li>
              <li>
                <Link to="/nearby" className="hover:text-tomato transition-colors inline-flex items-center gap-2">
                  Quán ăn gần đây (Map)
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:text-tomato transition-colors inline-flex items-center gap-2">
                  Tìm kiếm & Bộ lọc
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="hover:text-tomato transition-colors inline-flex items-center gap-2">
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
        <div className="mt-12 pt-6 border-t border-regal-navy/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-regal-navy/50">
          <p>
            © {new Date().getFullYear()} <strong className="text-regal-navy font-bold">YumPath</strong>. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5">
            Thiết kế với <Heart className="size-3.5 fill-tomato text-tomato" /> dành cho tín đồ ẩm thực Sài Gòn
          </p>
        </div>
      </div>
    </footer>
  );
}
