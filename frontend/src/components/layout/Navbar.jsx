import { Search, LogIn } from "lucide-react"
import { Link, NavLink } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"

import { restaurantAPI } from "@/services/api"
const prepareMap = () => {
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
    <header className="sticky top-0 z-200 flex items-center justify-between max-w-7xl mt-8 mx-auto py-3 px-12 bg-white/75 
    backdrop-blur-2xl rounded-full shadow-lg shadow-regal-navy/10"
    >

    {/* ------- LOGO ------- */}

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
        className="flex gap-1"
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
              `whitespace-nowrap px-3 py-2 text-xs font-semibold rounded-full transition-all sm:px-4 sm:text-sm 
              ${ isActive
                ? "bg-regal-navy text-white shadow-md shadow-regal-navy/20"
                : "text-regal-navy/80 hover:bg-beige hover:text-regal-navy"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="inline-flex items-center gap-2">

    {/* ------- ICON SEARCH ------- */}

        <Link
          to={'/search'}
          aria-label="Tìm kiếm"
          className="flex items-center justify-center size-11 rounded-full cursor-pointer 
          transition-colors duration-300 hover:bg-regal-navy/90 hover:text-white hover:shadow-lg"
        >
          <Search aria-hidden="true" className="size-6" strokeWidth={2} />
        </Link>

    {/* ------- USER AVATAR / LOGIN BUTTON ------- */}

        {isAuthenticated && user ? (
          <Link
            to={'/user'}
            aria-label="Trang cá nhân"
            title={`Tài khoản: ${user.fullName || user.username}`}
            className="flex items-center justify-center size-11 rounded-full overflow-hidden border-2 border-regal-navy/30 hover:border-tomato hover:scale-105 transition-all shadow-sm"
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName || user.username}
                className="size-full object-cover"
              />
            ) : (
              <span className="font-extrabold text-sm text-regal-navy bg-royal-gold/60 size-full flex items-center justify-center">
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
            className="flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs bg-regal-navy text-white hover:bg-tomato transition-colors shadow-md cursor-pointer"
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
