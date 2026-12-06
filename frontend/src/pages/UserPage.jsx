import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { userAPI } from "@/services/api";
import { Camera, ImagePlus, Trash2, LogOut, Heart, Bookmark, Mail, User, Sparkles, Loader2, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function UserPage() {
  const { user, isAuthenticated, logout, updateUser, openLoginModal } = useAuth();

  // Giữ nội dung đang chỉnh sửa và trạng thái phản hồi của biểu mẫu.
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [coverLoading, setCoverLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [favoriteCounts, setFavoriteCounts] = useState(null);

  // Đồng bộ số lượng quán yêu thích và bài viết đã lưu (gồm cả review imported) từ server.
  useEffect(() => {
    if (!isAuthenticated || !user?._id) return;

    let active = true;
    const fetchFavoriteCounts = async () => {
      try {
        const res = await userAPI.getFavoriteCounts();
        if (active && res.data?.success && res.data.counts) {
          setFavoriteCounts(res.data.counts);
        }
      } catch (err) {
        console.warn("Lỗi tải số lượng yêu thích:", err.message);
      }
    };

    fetchFavoriteCounts();
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?._id, user?.favoriteRestaurants?.length, user?.favoritePosts?.length]);

  const favoriteRestaurantsCount = favoriteCounts
    ? favoriteCounts.restaurants
    : (user?.favoriteRestaurants?.length || 0);
  const savedPostsCount = favoriteCounts
    ? favoriteCounts.posts
    : (user?.savedPostsCount ?? (user?.favoritePosts?.length || 0));

  // Kiểm tra ảnh đại diện hoặc ảnh bìa trước khi gửi tệp cập nhật lên máy chủ.
  const handleImageUpload = async (e, { fieldName, setImageLoading, successText, errorText }) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Vui lòng chọn file hình ảnh hợp lệ (jpg, png, webp)!");
      return;
    }

    const formData = new FormData();
    formData.append(fieldName, file);

    try {
      setImageLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      const res = await userAPI.updateProfile(formData);
      if (res.data?.success) {
        updateUser(res.data.user);
        setSuccessMsg(successText);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || errorText);
    } finally {
      setImageLoading(false);
    }
  };

  const handleAvatarChange = (e) =>
    handleImageUpload(e, {
      fieldName: "avatar",
      setImageLoading: setAvatarLoading,
      successText: "Cập nhật ảnh đại diện thành công!",
      errorText: "Lỗi tải ảnh đại diện lên Cloudinary. Vui lòng thử lại!",
    });

  const handleCoverChange = (e) =>
    handleImageUpload(e, {
      fieldName: "coverImage",
      setImageLoading: setCoverLoading,
      successText: "Cập nhật ảnh bìa thành công!",
      errorText: "Lỗi tải ảnh bìa lên Cloudinary. Vui lòng thử lại!",
    });

  const handleRemoveCover = async () => {
    const formData = new FormData();
    formData.append("removeCoverImage", "true");

    try {
      setCoverLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      const res = await userAPI.updateProfile(formData);
      if (res.data?.success) {
        updateUser(res.data.user);
        setSuccessMsg("Đã gỡ ảnh bìa hồ sơ!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Lỗi gỡ ảnh bìa. Vui lòng thử lại!");
    } finally {
      setCoverLoading(false);
    }
  };

  // Gửi tên và phần giới thiệu mới, đồng bộ hồ sơ sau khi cập nhật thành công.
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

  // Hiển thị lời mời đăng nhập khi chưa có phiên người dùng.
  if (!isAuthenticated || !user) {
    return (
      <main className="text-center max-w-2xl mx-auto px-4 py-20">
        <div className="p-8 bg-white border border-regal-navy/10 rounded-3xl shadow-lg">
          <div className="inline-flex items-center justify-center size-14 mb-4 text-regal-navy bg-royal-gold/30
   rounded-2xl">
            <User className="size-8" />
          </div>
          <h1 className="mt-4 font-extrabold text-2xl text-regal-navy">
            Bạn chưa đăng nhập
          </h1>
          <p className="mt-2 px-12 tracking-wide text-sm text-regal-navy/60">
            Vui lòng đăng nhập để xem thông tin tài khoản và danh sách các quán ăn yêu thích của bạn.
          </p>
          <button
            type="button"
            onClick={openLoginModal}
            className="mt-6 px-6 py-3 font-bold text-sm text-white bg-regal-navy rounded-2xl shadow-md
              transition-all cursor-pointer hover:bg-tomato"
          >
            Đăng nhập ngay
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-white border border-regal-navy/10 rounded-3xl shadow-xl overflow-hidden">
        
        {/* Ảnh bìa hồ sơ. */}
        <div className="relative h-44 sm:h-52 bg-gradient-to-r from-regal-navy via-regal-navy/90 to-tomato/80
   overflow-hidden group">
          {user.coverImage ? (
            <>
              <img
                src={user.coverImage}
                alt={`Ảnh bìa của ${user.fullName || user.username}`}
                className="size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10 pointer-events-none" />
            </>
          ) : (
            <>
              {/* Các chi tiết trang trí trên ảnh bìa mặc định. */}
              <div className="absolute -right-10 -bottom-10 size-48 bg-white/10 rounded-full pointer-events-none" />
              <div className="absolute left-1/4 -top-12 size-36 bg-royal-gold/15 rounded-full pointer-events-none" />
              <div className="absolute right-1/3 top-6 size-20 bg-white/5 rounded-full pointer-events-none" />
            </>
          )}

          {coverLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 text-xs font-bold text-white bg-black/55">
              <Loader2 className="size-5 animate-spin" />
              <span>Đang cập nhật ảnh bìa...</span>
            </div>
          )}

          {/* Nút thêm / đổi / xóa ảnh bìa. */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
            {user.coverImage && (
              <button
                type="button"
                onClick={handleRemoveCover}
                disabled={coverLoading}
                title="Gỡ ảnh bìa"
                className="p-2 text-white bg-black/45 hover:bg-tomato border border-white/25 rounded-full
                  backdrop-blur-sm shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={coverLoading}
              title="Thay đổi ảnh bìa (Lưu trên Cloudinary)"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-bold text-xs text-white bg-black/45
                hover:bg-regal-navy border border-white/25 rounded-full backdrop-blur-sm shadow-md
                transition-all cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="size-4" />
              <span>{user.coverImage ? "Đổi ảnh bìa" : "Thêm ảnh bìa"}</span>
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              className="hidden"
            />
          </div>
        </div>

        <div className="px-6 sm:px-10 pb-10">
          
          {/* Hàng đầu gồm ảnh đại diện và nút thao tác. */}
          <div className="flex items-end justify-between mb-5 -mt-16 sm:-mt-20">
            {/* Ảnh đại diện kèm nút đổi ảnh. */}
            <div className="relative group">
              <div className="relative size-32 sm:size-36 bg-beige border-4 border-white rounded-full shadow-2xl
   overflow-hidden">
                <img
                  src={user.avatar}
                  alt={user.fullName || user.username}
                  className="size-full object-cover"
                />
                {avatarLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs text-white
   bg-black/60">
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
                className="absolute bottom-1 right-1 p-2.5 text-white bg-regal-navy border-2 border-white rounded-full
                  shadow-lg transition-all cursor-pointer hover:bg-tomato hover:scale-110 disabled:opacity-50"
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

            {/* Nút đăng xuất. */}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-5 py-2.5 mb-2 font-bold text-xs text-tomato bg-tomato/10
                rounded-full shadow-sm transition-all cursor-pointer hover:bg-tomato hover:text-white"
            >
              <LogOut className="size-4" />
              <span>Đăng xuất</span>
            </button>
          </div>

          {/* Thông tin cơ bản của người dùng. */}
          <div className="mb-8">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="min-w-0 max-w-full font-extrabold tracking-tight text-3xl text-regal-navy break-words [overflow-wrap:anywhere]">
                {user.fullName || "Thực khách YumPath"}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 font-bold text-xs text-regal-navy
   bg-royal-gold/40 border border-royal-gold/40 rounded-full shadow-xs">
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

            {user.bio ? (
              <p className="w-full mt-3 p-3 leading-relaxed text-sm text-regal-navy/80 bg-beige/30 border
   border-regal-navy/10 rounded-xl break-words [overflow-wrap:anywhere]">
                {user.bio}
              </p>
            ) : (
              <p className="mt-2 text-xs text-regal-navy/40 italic">
                Chưa có phần giới thiệu bản thân. Bạn có thể cập nhật bên dưới!
              </p>
            )}
          </div>

          {/* Thông báo kết quả cập nhật hồ sơ. */}
          {successMsg && (
            <div className="flex items-center gap-2 p-3.5 mb-6 font-bold text-xs text-emerald-800 bg-emerald-100/90
   border border-emerald-200 rounded-2xl animate-in fade-in">
              <CheckCircle2 className="shrink-0 size-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3.5 mb-6 font-bold text-xs text-tomato bg-tomato/10 border border-tomato/20 rounded-2xl
   animate-in fade-in">
              {errorMsg}
            </div>
          )}

          {/* Thống kê quán yêu thích và bài viết đã lưu. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <Link
              to="/favorites"
              className="flex items-center gap-4 p-5 bg-beige/35 border border-regal-navy/10 rounded-2xl shadow-xs
                transition-all group hover:bg-royal-gold/25 hover:border-royal-gold"
            >
              <div className="flex items-center justify-center size-13 text-tomato bg-white rounded-2xl shadow-sm
   transition-transform group-hover:scale-105">
                <Heart className="size-6 fill-tomato" />
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-xs text-regal-navy/60">Quán ăn yêu thích</p>
                <p className="mt-0.5 font-extrabold text-2xl text-regal-navy">
                  {favoriteRestaurantsCount} <span className="font-bold text-sm text-regal-navy/60">quán</span>
                </p>
              </div>
            </Link>

            <Link
              to="/favorites"
              className="flex items-center gap-4 p-5 bg-beige/35 border border-regal-navy/10 rounded-2xl shadow-xs
                transition-all group hover:bg-royal-gold/25 hover:border-royal-gold"
            >
              <div className="flex items-center justify-center size-13 text-sandy-brown bg-white rounded-2xl shadow-sm
   transition-transform group-hover:scale-105">
                <Bookmark className="size-6 fill-sandy-brown" />
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-xs text-regal-navy/60">Bài viết đã lưu</p>
                <p className="mt-0.5 font-extrabold text-2xl text-regal-navy">
                  {savedPostsCount} <span className="font-bold text-sm text-regal-navy/60">bài</span>
                </p>
              </div>
            </Link>
          </div>

          {/* Biểu mẫu chỉnh sửa thông tin hồ sơ. */}
          <form
            onSubmit={handleProfileSubmit}
            className="space-y-5 p-6 bg-white border border-regal-navy/10 rounded-2xl shadow-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-regal-navy/10">
              <h2 className="font-extrabold text-base text-regal-navy">
                Chỉnh sửa thông tin tài khoản
              </h2>
              <span className="font-medium text-xs text-regal-navy/50">
                Cập nhật thông tin hiển thị trên YumPath
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1.5 font-bold text-xs text-regal-navy">
                  Họ và tên hiển thị
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên của bạn"
                  className="w-full px-4 py-2.5 text-sm text-regal-navy bg-beige/30 border border-regal-navy/15
                    outline-none rounded-xl transition-all focus:ring-2 focus:ring-tomato/40"
                />
              </div>

              <div>
                <label className="block mb-1.5 font-bold text-xs text-regal-navy">
                  Địa chỉ Email <span className="font-normal text-xs text-regal-navy/50">(Cố định)</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <Mail className="size-4" />
                  </span>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 font-medium text-sm text-gray-500 bg-gray-100/80 border
                      border-gray-200 rounded-xl cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block mb-1.5 font-bold text-xs text-regal-navy">
                Giới thiệu bản thân (Bio)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Chia sẻ sở thích ẩm thực, gu quán ăn hoặc món ăn khoái khẩu của bạn..."
                className="w-full px-4 py-2.5 text-sm text-regal-navy bg-beige/30 border border-regal-navy/15
                  outline-none rounded-xl transition-all resize-y focus:ring-2 focus:ring-tomato/40"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 font-bold text-xs text-white bg-regal-navy rounded-xl
                  shadow-md transition-all cursor-pointer hover:bg-tomato disabled:opacity-50 hover:shadow-lg"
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
