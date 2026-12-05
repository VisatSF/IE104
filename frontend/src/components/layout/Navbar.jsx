import { Search, LogIn } from "lucide-react"
import { Link, NavLink } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import { restaurantAPI } from "@/services/api"


const prepareMap = () => {
  // Tải trước mã trang bản đồ và dữ liệu để thao tác mở bản đồ phản hồi nhanh hơn.
  import("@/pages/MapPage").catch(() => {})
  restaurantAPI.getMap().catch(() => {})
}

const navItems = [
  { label: "Trang chủ", to: "/" },
  { label: "Khám phá", to: "/explore" },
  { label: "Gần đây", to: "/nearby" },
  { label: "Yêu thích", to: "/favorites" },
]

const Navbar = () => {
  const { user, isAuthenticated, openLoginModal } = useAuth()

  return (
    <header className="sticky top-0 z-200 flex items-center justify-between max-w-7xl mt-8 mx-auto
    py-4 px-12 bg-white/75 backdrop-blur-2xl rounded-4xl shadow-lg shadow-regal-navy/10"
    >

    {/* ----------------------- LOGO -------------------- */}
      <NavLink
        to="/"
        aria-label="YumPath - Trang chủ"
      >
        <span className="text-4xl font-extrabold">
          <span className="text-tomato">Yum</span>
          <span className="text-regal-navy">Path</span>
        </span>
      </NavLink>


    {/* ------- NAVIGATION ------- */}
      <nav
        aria-label="navigation"
        className="flex gap-2"
      >
        {navItems.map(({ label, to }) => (
          <NavLink
            key={to}
            onMouseEnter={to === "/nearby" ? prepareMap : undefined}
            onFocus={to === "/nearby" ? prepareMap : undefined}
            onTouchStart={to === "/nearby" ? prepareMap : undefined}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `whitespace-nowrap px-4 py-2 text-sm font-semibold
              rounded-3xl transition-all hover:-translate-y-1
              ${ isActive
                ? "bg-regal-navy text-white shadow-md shadow-regal-navy/20"
                : "text-regal-navy/70 hover:bg-royal-gold/50"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>


      <div className="inline-flex items-center gap-4">
      {/* -------------------------------- ICON SEARCH --------------------------- */}
        <NavLink
          to={'/search'}
          aria-label="Tìm kiếm"
          className={({ isActive }) =>
            `flex items-center justify-center size-9 rounded-full cursor-pointer
            transition-colors duration-300 ${isActive
              ? "bg-regal-navy text-white shadow-md"
              : "text-regal-navy/80 hover:bg-royal-gold/70 hover:-translate-y-1"
            }`
          }
        >
          <Search
            aria-hidden="true"
            className="size-5"
            strokeWidth={2}
          />
        </NavLink>


      {/* -------------------------------- USER LOGIN --------------------------- */}
        {isAuthenticated && user ? (
          <Link
            to={'/user'}
            aria-label="Trang cá nhân"
            title={`Tài khoản: ${user.fullName || user.username}`}
            className="flex items-center justify-center size-9 rounded-full
            cursor-pointer overflow-hidden transition-all shadow-sm
            border-2 border-regal-navy/30 hover:border-tomato hover:scale-110
            "
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName || user.username}
                className="size-full object-cover"
              />
            ) : (
              <span className="size-full flex items-center justify-center
              font-extrabold text-sm text-regal-navy bg-royal-gold/60"
              >
                {(user.fullName || user.username || "U").charAt(0).toUpperCase()}
              </span>
            )}
          </Link>

      ) : (
          <button
            type="button"
            onClick={openLoginModal}
            aria-label="Đăng nhập"
            title="Đăng nhập / Đăng ký"
            className="flex items-center gap-2 h-9 px-5  font-bold text-xs text-white rounded-3xl
            bg-regal-navy hover:bg-royal-gold transition-colors shadow-md cursor-pointer"
          >
            <LogIn className="size-4" />
            <span className="hidden sm:inline">Đăng nhập</span>
          </button>
        )}
      </div>


    </header>
  )
}

export default Navbar
