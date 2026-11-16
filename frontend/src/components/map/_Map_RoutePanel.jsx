import { ArrowLeft, Car, Footprints, MapPin, ArrowUpRight, Star } from "lucide-react";
import { Link } from "react-router-dom";

const FALLBACK_FOOD_IMAGE = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&q=80";

export default function _Map_RoutePanel({ route, onStopDirections }) {
  if (!route) return null;

  const drivingMinutes = Math.max(1, Math.round((route.durationSeconds || 0) / 60));
  const walkingMinutes = Math.max(1, Math.round((route.distanceMeters || 0) / 80));
  const distanceKm = ((route.distanceMeters || 0) / 1000).toFixed(1);

  const place = route.place || {};
  const destinationName = route.destinationName || place.name || "Điểm đến";
  const destinationAddress = route.destinationAddress || place.district || place.location?.address || "TP. Hồ Chí Minh";
  const destinationId = route.destinationId || place.id;
  const rating = Number(place.rating || 0).toFixed(1);
  const reviewCount = Number(place.reviewCount || place.total_reviews || 0);
  const category = place.category || place.foodType || "Quán ăn";
  const imageUrl = place.image || place.image_url || FALLBACK_FOOD_IMAGE;

  return (
    <aside className="flex-1 self-stretch min-w-64 max-w-80 h-[calc(100vh-200px)] min-h-112 max-h-192 py-6 px-6 bg-regal-navy rounded-bl-xl rounded-tl-xl shadow-xl overflow-y-auto scrollbar-none flex flex-col justify-between animate-in fade-in slide-in-from-left-4 duration-300">
      {/* KHỐI TRÊN: HEADER & THÔNG TIN LỘ TRÌNH */}
      <div className="space-y-4">
        {/* Header: Nút quay lại & Tiêu đề Google Maps style */}
        <div className="flex items-center justify-between pb-3 border-b border-white/20">
          <button
            type="button"
            onClick={onStopDirections}
            className="inline-flex items-center gap-1.5 text-xs font-black text-royal-gold hover:text-white transition-colors cursor-pointer group"
            title="Quay lại bộ lọc tìm kiếm"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            <span>Bộ lọc</span>
          </button>
          <span className="text-[11px] font-black uppercase tracking-wider text-royal-gold flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-tomato animate-pulse" />
            Yum Maps Chỉ đường
          </span>
        </div>

        {/* Khối Điểm xuất phát -> Điểm đến (Chuẩn Google Maps) */}
        <div className="p-3 bg-white/10 rounded-xl border border-white/15 backdrop-blur-md">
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
                <p className="text-xs font-bold text-royal-gold truncate" title={destinationName}>
                  {destinationName}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Thẻ Ước tính thời gian di chuyển (Xe máy / Đi bộ) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-white uppercase tracking-wider">
              Thời gian di chuyển
            </span>
            <span className="text-[11px] font-bold text-royal-gold bg-white/15 px-2.5 py-0.5 rounded-full">
              {distanceKm} km
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Đi xe */}
            <div className="p-2.5 bg-royal-gold/25 rounded-xl border border-royal-gold/40 flex flex-col items-center text-center">
              <div className="size-7 rounded-full bg-royal-gold/40 flex items-center justify-center text-regal-navy mb-1 shadow-xs">
                <Car className="size-3.5 text-regal-navy" />
              </div>
              <span className="text-[10px] font-bold text-white/80">Xe máy / Ô tô</span>
              <span className="text-sm font-black text-royal-gold mt-0.5">
                ~{drivingMinutes} phút
              </span>
            </div>

            {/* Đi bộ */}
            <div className="p-2.5 bg-white/10 rounded-xl border border-white/15 flex flex-col items-center text-center">
              <div className="size-7 rounded-full bg-white/15 flex items-center justify-center text-white mb-1 shadow-xs">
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
        <div className="bg-white rounded-xl p-3 shadow-md border border-white/20 text-regal-navy">
          <div className="relative h-24 rounded-lg overflow-hidden bg-gray-100 mb-2.5">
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
              <span className="absolute top-2 left-2 px-2 py-0.5 bg-regal-navy/90 text-royal-gold text-[10px] font-black rounded-md tracking-wider uppercase backdrop-blur-xs">
                {category}
              </span>
            )}
          </div>

          <h3 className="font-heading font-extrabold text-sm text-regal-navy line-clamp-1" title={destinationName}>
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

          <p className="mt-1 flex items-center gap-1 text-[11px] text-regal-navy/70 truncate">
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
            className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-tomato hover:bg-tomato/90 text-white transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-98"
          >
            <span>Chi tiết quán ăn</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        )}

        <button
          type="button"
          onClick={onStopDirections}
          className="w-full py-2.5 px-3 rounded-xl font-bold text-xs text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span>Tắt chỉ đường</span>
        </button>
      </div>
    </aside>
  );
}
