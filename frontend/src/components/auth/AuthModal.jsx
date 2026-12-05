import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import loginImage from "@/assets/images/LoginImg.jpg";

function UnderlineInput({ id, label, ...inputProps }) {
  return (
    <>
      <label
        htmlFor={id}
        className="sr-only"
      >
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        className="w-full py-2 text-regal-navy bg-transparent border-0 border-b border-regal-navy/50
          outline-none transition-colors duration-200 placeholder:text-regal-navy/50
          focus:border-royal-gold focus:text-royal-gold"
      />
    </>
  )
}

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

  // Trạng thái nhập liệu của form đăng nhập.
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Trạng thái nhập liệu của form đăng ký.
  const [regUsername, setRegUsername] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [transitionDirection, setTransitionDirection] = useState("right");

  // Chuẩn hóa lỗi mạng và lỗi phản hồi trước khi hiển thị trong form.
  const getErrorMessage = (err, defaultMsg) => {
    if (err.code === "ERR_NETWORK" || !err.response) {
      return "Không thể kết nối đến máy chủ backend (http://localhost:5000). Vui lòng kiểm tra xem terminal backend đã chạy chưa!";
    }
    return err.response?.data?.message || defaultMsg;
  };

  // Xác thực dữ liệu đăng nhập, gọi context và xóa form sau khi thành công.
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
      // Xóa thông tin đăng nhập sau khi xác thực thành công.
      setLoginId("");
      setLoginPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản!"));
    } finally {
      setLoading(false);
    }
  };

  // Kiểm tra các trường bắt buộc và mật khẩu trước khi tạo tài khoản.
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
      // Xóa dữ liệu đăng ký sau khi tạo tài khoản thành công.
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

  // Đổi hướng chuyển cảnh theo form đích và xóa lỗi của form trước đó.
  const switchAuthMode = (mode) => {
    setTransitionDirection(mode === "register" ? "right" : "left");
    setAuthModalMode(mode);
    setError("");
  };

  if (!isAuthModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
      className="fixed inset-0 z-300 flex items-center justify-center p-4 bg-black/70
        backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative grid grid-rows-1 grid-cols-[0.92fr_1.08fr]
        w-full max-w-5xl h-full max-h-[calc(100dvh-180px)]
        bg-white border border-regal-navy/10 rounded-2xl shadow-2xl overflow-hidden"
      >
        <button
          type="button"
          aria-label="Đóng cửa sổ đăng nhập"
          onClick={closeAuthModal}
          className="absolute top-3 right-3 z-20 flex items-center justify-center size-10 text-regal-navy/60
            rounded-full transition-colors hover:bg-beige hover:text-regal-navy
            focus-visible:outline-2 focus-visible:outline-tomato"
        >
          <X className="size-5" />
        </button>

        <section className="relative h-64 overflow-hidden bg-white md:h-full">
          <img
            src={loginImage}
            alt=""
            className="absolute -translate-y-12 translate-x-5 inset-0 size-full object-cover scale-85"
          />
          <h1 className="absolute bottom-32 left-26 font-heading font-extrabold text-6xl text-royal-gold/80">
            Yum
            <span className="text-regal-navy/90">Path</span>
          </h1>
        </section>

        <section className="flex min-h-0 flex-col justify-center overflow-y-auto mr-12">
          <div
            key={authModalMode}
            className={`mx-auto w-full max-w-sm animate-in fade-in duration-300 ${
              transitionDirection === "right" ? "slide-in-from-right-4" : "slide-in-from-left-4"
            }`}
          >
            <header className="mb-10 text-center">
              <h2 className="font-heading text-3xl font-extrabold text-regal-navy sm:text-4xl">
                {authModalMode === "login" ? "Đăng nhập" : "Đăng ký"}
              </h2>
            </header>

            <div className="px-1 sm:px-0">
              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 text-sm leading-5 text-tomato"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {authModalMode === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-7">
                  <UnderlineInput
                    id="auth-login-id"
                    label="Username hoặc Email"
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Username hoặc Email"
                    autoComplete="username"
                    required
                  />
                  <UnderlineInput
                    id="auth-login-password"
                    label="Mật khẩu"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Mật khẩu"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center justify-center gap-2 min-h-12 w-full mt-3 px-5 py-3 font-bold text-white
                      bg-regal-navy rounded-lg transition-colors cursor-pointer hover:bg-tomato 
                      disabled:cursor-not-allowed disabled:opacity-55"
                  > 
                    {loading && <Loader2 className="size-4 animate-spin" />}
                    {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-5">
                  <UnderlineInput
                    id="auth-register-username"
                    label="Tên tài khoản"
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Tên tài khoản"
                    autoComplete="username"
                    required
                  />
                  <UnderlineInput
                    id="auth-register-name"
                    label="Họ và tên"
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Họ và tên (không bắt buộc)"
                    autoComplete="name"
                  />
                  <UnderlineInput
                    id="auth-register-email"
                    label="Email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="Email"
                    autoComplete="email"
                    required
                  />
                  <UnderlineInput
                    id="auth-register-password"
                    label="Mật khẩu"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mật khẩu (ít nhất 6 ký tự)"
                    autoComplete="new-password"
                    required
                  />
                  <UnderlineInput
                    id="auth-register-confirm-password"
                    label="Nhập lại mật khẩu"
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center justify-center gap-2 min-h-12 w-full mt-3 px-5 py-3 font-bold text-white
                      bg-regal-navy rounded-lg cursor-pointer hover:bg-tomato 
                      disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {loading && <Loader2 className="size-4 animate-spin" />}
                    {loading ? "Đang đăng ký..." : "Đăng ký"}
                  </button>
                </form>
              )}

              <p className="mt-8 tracking-wider text-center text-sm text-regal-navy/65">
                {authModalMode === "login" ? "Bạn mới biết đến YumPath?" : "Bạn đã có tài khoản?"}{" "}
                <button
                  type="button"
                  onClick={() => switchAuthMode(authModalMode === "login" ? "register" : "login")}
                  className="tracking-tight font-bold text-regal-navy underline underline-offset-4 
                    hover:text-royal-gold focus-visible:text-royal-gold cursor-pointer"
                >
                  {authModalMode === "login" ? "Tạo tài khoản" : "Đăng nhập"}
                </button>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
