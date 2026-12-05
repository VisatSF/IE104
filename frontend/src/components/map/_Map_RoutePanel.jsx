import { ArrowLeft, Car, Footprints, MapPin, ArrowUpRight, Star } from "lucide-react";
import { Link } from "react-router-dom";

const FALLBACK_FOOD_IMAGE = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&q=80";

export default function _Map_RoutePanel({ route, onStopDirections }) {
  // Chuẩn hóa thời gian, khoảng cách và thông tin đích để hiển thị.
  const place = route?.place || {};
  const destinationName = route?.destinationName || place.name || "Điểm đến";
  const destinationAddress = route?.destinationAddress || place.district || place.location?.address || "TP. Hồ Chí Minh";
  const destinationId = route?.destinationId || place.id;
  const rating = Number(place.rating || 0).toFixed(1);
  const reviewCount = Number(place.reviewCount || place.total_reviews || 0);
  const category = place.category || place.foodType || "Quán ăn";
  const imageUrl = place.image || place.image_url || FALLBACK_FOOD_IMAGE;
  const drivingMinutes = Math.max(1, Math.round((route?.durationSeconds || 0) / 60));
  const walkingMinutes = Math.max(1, Math.round((route?.distanceMeters || 0) / 80));
  const distanceKm = ((route?.distanceMeters || 0) / 1000).toFixed(1);

  // Không dựng bảng chỉ đường khi chưa có tuyến đường được chọn.
  if (!route) return null;

  return (
    <aside className="flex flex-1 flex-col self-stretch justify-between min-w-64 max-w-80
      h-[calc(100vh-200px)] min-h-112 max-h-192 px-6 py-6 bg-regal-navy rounded-bl-xl rounded-tl-xl
      shadow-xl duration-300 overflow-y-auto scrollbar-none animate-in fade-in slide-in-from-left-4">
      {/* KHỐI TRÊN: HEADER & THÔNG TIN LỘ TRÌNH */}
      <div className="space-y-4">
        {/* Header: Nút quay lại & Tiêu đề Google Maps style */}
        <div className="flex items-center justify-between pb-3 border-b border-white/20">
          <button
            type="button"
            onClick={onStopDirections}
            className="inline-flex items-center gap-1.5 font-black text-xs text-royal-gold
              transition-colors cursor-pointer group hover:text-white"
            title="Quay lại bộ lọc tìm kiếm"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            <span>Bộ lọc</span>
          </button>
          <span className="flex items-center gap-1.5 font-black tracking-wider uppercase text-[11px] text-royal-gold">
            <span className="size-2 rounded-full bg-tomato animate-pulse" />
            Yum Maps Chỉ đường
          </span>
        </div>

        {/* Khối Điểm xuất phát -> Điểm đến (Chuẩn Google Maps) */}
        <div className="p-3 bg-white/10 border border-white/15 rounded-xl backdrop-blur-md">
          <div className="flex items-start gap-2.5">
            {/* Trục nối 2 điểm */}
            <div className="flex flex-col items-center pt-1.5">
              <div className="size-3 rounded-full bg-[#4285F4] ring-2 ring-white/90 shrink-0" />
              <div className="w-0.5 h-6 border-l-2 border-dotted border-white/40 my-1" />
              <div className="size-3 rounded-full bg-tomato ring-2 ring-white/90 shrink-0" />
            </div>

            {/* Nội dung tên điểm */}
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <p className="text-[9px] font-extrabold uppercase text-white/50 tracking-wider">
                  Điểm xuất phát
                </p>
                <p className="text-xs font-bold text-white truncate">
                  Vị trí của bạn
                </p>
              </div>
              <div>
                <p className="text-[9px] font-extrabold uppercase text-white/50 tracking-wider">
                  Điểm đến
                </p>
                <p
                  className="font-bold text-xs text-royal-gold truncate"
                  title={destinationName}
                >
                  {destinationName}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Thẻ Ước tính thời gian di chuyển (Xe máy / Đi bộ) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-extrabold tracking-wider uppercase text-xs text-white">
              Thời gian di chuyển
            </span>
            <span className="px-2.5 py-0.5 font-bold text-[11px] text-royal-gold bg-white/15 rounded-full">
              {distanceKm} km
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Đi xe */}
            <div className="flex flex-col items-center p-2.5 text-center bg-royal-gold/25 border border-royal-gold/40 rounded-xl">
              <div className="flex items-center justify-center size-7 mb-1 text-regal-navy bg-royal-gold/40 rounded-full shadow-xs">
                <Car className="size-3.5 text-regal-navy" />
              </div>
              <span className="text-[10px] font-bold text-white/80">Xe máy / Ô tô</span>
              <span className="text-sm font-black text-royal-gold mt-0.5">
                ~{drivingMinutes} phút
              </span>
            </div>

            {/* Đi bộ */}
            <div className="flex flex-col items-center p-2.5 text-center bg-white/10 border border-white/15 rounded-xl">
              <div className="flex items-center justify-center size-7 mb-1 text-white bg-white/15 rounded-full shadow-xs">
                <Footprints className="size-3.5 text-white/90" />
              </div>
              <span className="text-[10px] font-bold text-white/70">Đi bộ</span>
              <span className="text-sm font-black text-white mt-0.5">
                ~{walkingMinutes} phút
              </span>
            </div>
          </div>
        </div>

        {/* Thẻ xem nhanh thông tin Quán ăn */}
        <div className="p-3 text-regal-navy bg-white border border-white/20 rounded-xl shadow-md">
          <div className="relative h-24 mb-2.5 bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={imageUrl}
              alt={destinationName}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_FOOD_IMAGE;
              }}
              className="size-full object-cover"
            />
            {category && (
              <span className="absolute top-2 left-2 px-2 py-0.5 font-black tracking-wider uppercase text-[10px] text-royal-gold
                bg-regal-navy/90 rounded-md backdrop-blur-xs">
                {category}
              </span>
            )}
          </div>

          <h3
            className="font-heading font-extrabold text-sm text-regal-navy line-clamp-1"
            title={destinationName}
          >
            {destinationName}
          </h3>

          <div className="flex items-center gap-1.5 mt-1 text-xs">
            <Star className="size-3.5 fill-royal-gold text-royal-gold shrink-0" />
            <span className="font-extrabold text-regal-navy">{rating}</span>
            {reviewCount > 0 && (
              <span className="text-regal-navy/50 text-[10px]">
                ({reviewCount.toLocaleString("vi-VN")} đánh giá)
              </span>
            )}
          </div>

          <p className="flex items-center gap-1 mt-1 text-[11px] text-regal-navy/70 truncate">
            <MapPin className="size-3 shrink-0 text-tomato" />
            <span className="truncate">{destinationAddress}</span>
          </p>
        </div>
      </div>

      {/* KHỐI DƯỚI: CÁC NÚT HÀNH ĐỘNG */}
      <div className="space-y-2 pt-3 border-t border-white/20">
        {destinationId && (
          <Link
            to={`/restaurant/${destinationId}`}
            className="flex items-center justify-center gap-1.5 w-full px-3 py-2.5 font-bold text-xs text-white
              bg-tomato rounded-xl shadow-md transition-all active:scale-98 hover:bg-tomato/90"
          >
            <span>Chi tiết quán ăn</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        )}

        <button
          type="button"
          onClick={onStopDirections}
          className="flex items-center justify-center gap-1.5 w-full px-3 py-2.5 font-bold text-xs text-white/80
            bg-white/10 border border-white/20 rounded-xl transition-all cursor-pointer hover:text-white hover:bg-white/20"
        >
          <ArrowLeft className="size-3.5" />
          <span>Tắt chỉ đường</span>
        </button>
      </div>
    </aside>
  );
}
