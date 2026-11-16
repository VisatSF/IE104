import { useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { userAPI } from "@/services/api";
import { Camera, LogOut, Heart, Bookmark, Mail, User, Sparkles, Loader2, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function UserPage() {
  const { user, isAuthenticated, logout, updateUser, openLoginModal } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  if (!isAuthenticated || !user) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="p-8 bg-white rounded-3xl shadow-lg border border-regal-navy/10">
          <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-royal-gold/30 text-regal-navy mb-4">
            <User className="size-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-regal-navy">
            Bạn chưa đăng nhập
          </h1>
          <p className="mt-2 text-sm text-regal-navy/60">
            Vui lòng đăng nhập để xem thông tin tài khoản và danh sách các quán ăn yêu thích của bạn.
          </p>
          <button
            type="button"
            onClick={openLoginModal}
            className="mt-6 px-8 py-3 text-sm font-bold text-white bg-regal-navy hover:bg-tomato rounded-full shadow-md transition-all cursor-pointer"
          >
            Đăng nhập ngay
          </button>
        </div>
      </main>
    );
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Vui lòng chọn file hình ảnh hợp lệ (jpg, png, webp)!");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      setAvatarLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      const res = await userAPI.updateProfile(formData);
      if (res.data?.success) {
        updateUser(res.data.user);
        setSuccessMsg("Cập nhật ảnh đại diện lên Cloudinary thành công!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Lỗi tải ảnh đại diện lên Cloudinary. Vui lòng thử lại!");
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      const formData = new FormData();
      formData.append("fullName", fullName);
      formData.append("bio", bio);

      const res = await userAPI.updateProfile(formData);
      if (res.data?.success) {
        updateUser(res.data.user);
        setSuccessMsg("Cập nhật thông tin cá nhân thành công!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Lỗi cập nhật thông tin");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl shadow-xl border border-regal-navy/10 overflow-hidden">
        
        {/* Cover Banner */}
        <div className="h-44 sm:h-52 bg-gradient-to-r from-regal-navy via-regal-navy/90 to-tomato/80 relative overflow-hidden">
          {/* Subtle Decorative Elements */}
          <div className="absolute -right-10 -bottom-10 size-48 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute left-1/4 -top-12 size-36 rounded-full bg-royal-gold/15 pointer-events-none" />
          <div className="absolute right-1/3 top-6 size-20 rounded-full bg-white/5 pointer-events-none" />
        </div>

        <div className="px-6 sm:px-10 pb-10">
          
          {/* Top Row: Avatar & Action Buttons */}
          <div className="flex items-end justify-between -mt-16 sm:-mt-20 mb-5">
            {/* Avatar with Camera badge */}
            <div className="relative group">
              <div className="size-32 sm:size-36 rounded-full overflow-hidden border-4 border-white shadow-2xl bg-beige relative">
                <img
                  src={user.avatar}
                  alt={user.fullName || user.username}
                  className="size-full object-cover"
                />
                {avatarLoading && (
                  <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white text-xs gap-1">
                    <Loader2 className="size-5 animate-spin" />
                    <span className="font-bold">Đang tải...</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarLoading}
                title="Thay đổi ảnh đại diện (Lưu trên Cloudinary)"
                className="absolute bottom-1 right-1 p-2.5 bg-regal-navy text-white rounded-full shadow-lg border-2 border-white hover:bg-tomato hover:scale-110 transition-all cursor-pointer disabled:opacity-50"
              >
                <Camera className="size-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            {/* Logout button */}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-tomato bg-tomato/10 hover:bg-tomato hover:text-white rounded-full transition-all cursor-pointer shadow-sm mb-2"
            >
              <LogOut className="size-4" />
              <span>Đăng xuất</span>
            </button>
          </div>

          {/* User Info (Completely on White Background for 100% Clear Contrast) */}
          <div className="mb-8">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold text-regal-navy tracking-tight">
                {user.fullName || user.username}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-regal-navy bg-royal-gold/40 rounded-full border border-royal-gold/40 shadow-xs">
                {user.role === "admin" ? (
                  <>
                    <ShieldCheck className="size-3.5 text-tomato" />
                    Quản trị viên
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3 text-tomato" />
                    Thực khách YumPath
                  </>
                )}
              </span>
            </div>

            <p className="text-sm font-semibold text-regal-navy/60 mt-1">
              @{user.username}
            </p>

            {user.bio ? (
              <p className="mt-3 text-sm text-regal-navy/80 max-w-2xl leading-relaxed bg-beige/30 p-3 rounded-xl border border-regal-navy/10">
                {user.bio}
              </p>
            ) : (
              <p className="mt-2 text-xs italic text-regal-navy/40">
                Chưa có phần giới thiệu bản thân. Bạn có thể cập nhật bên dưới!
              </p>
            )}
          </div>

          {/* Alert messages */}
          {successMsg && (
            <div className="flex items-center gap-2 p-3.5 mb-6 text-xs font-bold text-emerald-800 bg-emerald-100/90 rounded-2xl border border-emerald-200 animate-in fade-in">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3.5 mb-6 text-xs font-bold text-tomato bg-tomato/10 rounded-2xl border border-tomato/20 animate-in fade-in">
              {errorMsg}
            </div>
          )}

          {/* Quick Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <Link
              to="/favorites"
              className="p-5 bg-beige/35 rounded-2xl border border-regal-navy/10 flex items-center gap-4 hover:bg-royal-gold/25 hover:border-royal-gold transition-all shadow-xs group"
            >
              <div className="size-13 rounded-2xl bg-white shadow-sm flex items-center justify-center text-tomato group-hover:scale-105 transition-transform">
                <Heart className="size-6 fill-tomato" />
              </div>
              <div>
                <p className="text-xs font-bold text-regal-navy/60 uppercase tracking-wider">Quán ăn yêu thích</p>
                <p className="text-2xl font-extrabold text-regal-navy mt-0.5">
                  {user.favoriteRestaurants?.length || 0} <span className="text-sm font-bold text-regal-navy/60">quán</span>
                </p>
              </div>
            </Link>

            <Link
              to="/favorites"
              className="p-5 bg-beige/35 rounded-2xl border border-regal-navy/10 flex items-center gap-4 hover:bg-royal-gold/25 hover:border-royal-gold transition-all shadow-xs group"
            >
              <div className="size-13 rounded-2xl bg-white shadow-sm flex items-center justify-center text-sandy-brown group-hover:scale-105 transition-transform">
                <Bookmark className="size-6 fill-sandy-brown" />
              </div>
              <div>
                <p className="text-xs font-bold text-regal-navy/60 uppercase tracking-wider">Bài viết đã lưu</p>
                <p className="text-2xl font-extrabold text-regal-navy mt-0.5">
                  {user.favoritePosts?.length || 0} <span className="text-sm font-bold text-regal-navy/60">bài</span>
                </p>
              </div>
            </Link>
          </div>

          {/* Profile Edit Form */}
          <form onSubmit={handleProfileSubmit} className="space-y-5 bg-white p-6 rounded-2xl border border-regal-navy/10 shadow-xs">
            <div className="flex items-center justify-between border-b border-regal-navy/10 pb-3">
              <h2 className="text-base font-extrabold text-regal-navy">
                Chỉnh sửa thông tin tài khoản
              </h2>
              <span className="text-xs text-regal-navy/50 font-medium">
                Cập nhật thông tin hiển thị trên YumPath
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1.5">
                  Họ và tên hiển thị
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên của bạn"
                  className="w-full px-4 py-2.5 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1.5">
                  Địa chỉ Email <span className="text-xs font-normal text-regal-navy/50">(Cố định)</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <Mail className="size-4" />
                  </span>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-100/80 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed font-medium"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-regal-navy mb-1.5">
                Giới thiệu bản thân (Bio)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Chia sẻ sở thích ẩm thực, gu quán ăn hoặc món ăn khoái khẩu của bạn..."
                className="w-full px-4 py-2.5 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy transition-all resize-y"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 text-xs font-bold text-white bg-regal-navy hover:bg-tomato rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 hover:shadow-lg"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </form>

        </div>
      </div>
    </main>
  );
}
