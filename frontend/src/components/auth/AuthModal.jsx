import { useState } from "react";
import { X, Lock, Mail, User, Sparkles, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AuthModal() {
  const {
    isAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
    login,
    register,
  } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login form state
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form state
  const [regUsername, setRegUsername] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  if (!isAuthModalOpen) return null;

  const getErrorMessage = (err, defaultMsg) => {
    if (err.code === "ERR_NETWORK" || !err.response) {
      return "Không thể kết nối đến máy chủ backend (http://localhost:5000). Vui lòng kiểm tra xem terminal backend đã chạy chưa!";
    }
    return err.response?.data?.message || defaultMsg;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!loginId.trim() || !loginPassword) {
      setError("Vui lòng điền đầy đủ tài khoản và mật khẩu");
      return;
    }

    try {
      setLoading(true);
      await login(loginId.trim(), loginPassword);
      // Reset form
      setLoginId("");
      setLoginPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản!"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!regUsername.trim() || !regEmail.trim() || !regPassword) {
      setError("Vui lòng điền đầy đủ các thông tin bắt buộc (*)");
      return;
    }
    if (regPassword.length < 6) {
      setError("Mật khẩu phải có độ dài từ 6 ký tự trở lên");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }

    try {
      setLoading(true);
      await register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        fullName: regFullName.trim() || regUsername.trim(),
      });
      // Reset form
      setRegUsername("");
      setRegFullName("");
      setRegEmail("");
      setRegPassword("");
      setRegConfirmPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Đăng ký thất bại. Vui lòng thử lại!"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-300 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-regal-navy/10 overflow-hidden transform transition-all">
        {/* Header decoration */}
        <div className="bg-gradient-to-r from-regal-navy to-regal-navy/90 p-6 text-white text-center relative">
          <button
            type="button"
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="size-5" />
          </button>

          <div className="inline-flex items-center justify-center size-12 rounded-2xl bg-royal-gold/20 text-royal-gold mb-3">
            <Sparkles className="size-6" />
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight">
            {authModalMode === "login" ? "Chào mừng trở lại!" : "Gia nhập YumPath"}
          </h2>
          <p className="text-xs text-white/70 mt-1">
            {authModalMode === "login"
              ? "Đăng nhập để lưu quán yêu thích và chia sẻ trải nghiệm ẩm thực"
              : "Khám phá hàng ngàn quán ăn ngon và kết nối cùng cộng đồng"}
          </p>
        </div>

        {/* Tab switch buttons */}
        <div className="flex border-b border-regal-navy/10 bg-beige/30 p-1.5">
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("login");
              setError("");
            }}
            className={`flex-1 py-2.5 text-xs font-bold rounded-2xl transition-all ${
              authModalMode === "login"
                ? "bg-white text-regal-navy shadow-sm"
                : "text-regal-navy/60 hover:text-regal-navy"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("register");
              setError("");
            }}
            className={`flex-1 py-2.5 text-xs font-bold rounded-2xl transition-all ${
              authModalMode === "register"
                ? "bg-white text-regal-navy shadow-sm"
                : "text-regal-navy/60 hover:text-regal-navy"
            }`}
          >
            Đăng ký tài khoản
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 text-xs font-medium text-tomato bg-tomato/10 rounded-xl border border-tomato/20">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {authModalMode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1.5">
                  Tài khoản hoặc Email
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <User className="size-4" />
                  </span>
                  <input
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Nhập username hoặc email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1.5">
                  Mật khẩu
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <Lock className="size-4" />
                  </span>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Nhập mật khẩu của bạn"
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-2 text-sm font-bold text-white bg-regal-navy hover:bg-tomato rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Đang xử lý..." : "Đăng nhập ngay"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1">
                  Tên tài khoản (Username) <span className="text-tomato">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <User className="size-4" />
                  </span>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="ví dụ: hung_foodie"
                    required
                    className="w-full pl-10 pr-4 py-2 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1">
                  Họ và tên hiển thị
                </label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="ví dụ: Nguyễn Quốc Hùng"
                  className="w-full px-4 py-2 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-regal-navy mb-1">
                  Địa chỉ Email <span className="text-tomato">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-regal-navy/40">
                    <Mail className="size-4" />
                  </span>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="email@example.com"
                    required
                    className="w-full pl-10 pr-4 py-2 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-regal-navy mb-1">
                    Mật khẩu <span className="text-tomato">*</span>
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Ít nhất 6 ký tự"
                    required
                    className="w-full px-3 py-2 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-regal-navy mb-1">
                    Nhập lại <span className="text-tomato">*</span>
                  </label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Khớp mật khẩu"
                    required
                    className="w-full px-3 py-2 text-sm bg-beige/30 border border-regal-navy/15 rounded-xl outline-none focus:ring-2 focus:ring-tomato/40 text-regal-navy"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-2 text-sm font-bold text-white bg-regal-navy hover:bg-tomato rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Đang tạo tài khoản..." : "Hoàn tất đăng ký"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
