import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { MapPin, Search, Star, Utensils } from "lucide-react"

import heroBanner from "@/assets/images/HeroBanner.png"
import { PillBadges } from "../../constants/pillBadgesHeroSection"


export default function _Home_HeroSection() {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")

  // Tạo URL tìm kiếm chỉ thêm tham số khi người dùng có nhập lựa chọn.
  const goTo_SearchPage = ({ query: optionQuery = "" } = {}) => {
    const params = new URLSearchParams()
    if (optionQuery) params.set("q", optionQuery)
    navigate(`/search${params.size ? `?${params.toString()}` : ""}`)
  }

  // Ngăn submit mặc định và chuyển từ từ khóa hiện tại sang trang tìm kiếm.
  const handleSubmit = (event) => {
    event.preventDefault()
    goTo_SearchPage({ query: query.trim() })
  }

  return (
    <section className="">
      <div className="relative grid grid-cols-2 items-center gap-8 
      min-h-[660px] max-w-7xl mx-auto mb-8 px-12 py-16"
      >

        {/* -------------------------- LEFT BLOCK -------------------------- */}
        <div className="z-10 flex flex-col items-start text-left max-w-xl">

          <h1 className="max-w-xl pt-4 text-6xl font-extrabold leading-[1.2] 
          tracking-tight text-regal-navy">
            Món ngon ở đâu?
            <span className="block mt-1 text-tomato">
              Tụi mình dẫn tới!
            </span>
          </h1>

          <p className="max-w-lg mt-4 pl-1font-medium text-lg text-regal-navy/70">
            Tìm quán hợp gu, khám phá món mới, chọn ngay điểm đến cho bữa ăn tiếp theo của bạn.
          </p>

          <form
            role="search"
            onSubmit={handleSubmit}
            className="flex items-center gap-2 max-w-lg w-full mt-10 p-2 bg-white 
            border-regal-navy/10 border rounded-2xl transition-shadow 
            shadow-[0_18px_50px_-24px_rgba(8,61,119,0.35)] 
            focus-within:shadow-[0_18px_55px_-20px_rgba(8,61,119,0.4)]"
          >
            <MapPin 
              aria-hidden="true" 
              className="size-5 ml-2 text-sandy-brown" 
            />
            
            <input
              name="q"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Bạn muốn ăn gì? Nhập quán ăn, địa chỉ..."
              className="flex-1 min-w-0 px-1 py-3 text-sm text-regal-navy 
              bg-transparent outline-none placeholder:text-regal-navy/50"
            />

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 h-12 px-4 font-bold 
              text-white bg-tomato rounded-xl cursor-pointer hover:bg-tomato/75"
            >
              <Search 
                aria-hidden="true" 
                className="size-4" 
              />

              <span className="hidden sm:inline">
                Tìm kiếm
              </span>
            </button>

          </form>
  
          {/* ------- PILL BADGES ------- */}
          <div className="flex flex-col gap-6 max-w-lg mt-8">
            <div className="flex flex-wrap items-center gap-2">
              
              <span className="inline-flex items-center gap-2 mr-2 
              font-extrabold uppercase text-xs text-regal-navy/75"
              >
                <Utensils className="size-4 text-tomato" /> Quán đang hot
              </span>
              
              {PillBadges
                .map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => goTo_SearchPage(item)}
                    className="inline-flex items-center gap-2 max-w-full px-4 py-2 font-semibold text-xs
                    text-regal-navy bg-white/75 border-regal-navy/10 border rounded-full shadow-sm 
                    cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-tomato
                    hover:-translate-y-0.5 hover:border-tomato/30 hover:bg-royal-gold/45"
                  >
                    <span className="truncate">{item.label}</span>
                  </button>
              ))}

            </div>
          </div>
      
        </div>

        {/* ----------------------------------------- HERO BANNER ----------------------------------------- */}
        <div className="relative flex items-center justify-center max-w-xl w-full mx-auto min-h-[520px]">
          
          <img
            src={heroBanner}
            className="relative z-[1] w-full max-w-[560px] scale-105 drop-shadow-[0_28px_35px_rgba(8,61,119,0.2)]"
          />

          {/* ------- BALLOON BUBBLE ------- */} 

          <div className="absolute left-10 top-[12%] z-10 flex items-center gap-3 px-5 py-3 
          bg-white/90 border-white/80 border rounded-2xl shadow-xl shadow-regal-navy/10"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-royal-gold/35 text-sandy-brown">
              <Star
                aria-hidden="true"
                className="size-5 fill-current"
              />
            </span>
            <span>
              <span className="block text-lg font-extrabold leading-4 text-regal-navy">4.9/5</span>
              <span className="text-xs text-regal-navy/60">Được yêu thích</span>
            </span>
          </div>

          <div className="absolute bottom-[15%] right-1 z-10 px-5 py-3 bg-white/90 
          border border-white/80 rounded-2xl shadow-xl shadow-regal-navy/10"
          >
            <p className="text-xs font-semibold uppercase text-regal-navy/50 tracking-wider">
              Món được gọi nhiều
            </p>
            <p className="mt-1 font-bold text-regal-navy">
              Phở bò tái
            </p>
            <p className="font-bold text-sm text-tomato">
              Từ 45.000đ
            </p>
          </div>

          <div className="absolute bottom-8 left-[-12px] z-10 max-w-[230px] px-4 py-3 
          text-white bg-regal-navy rounded-2xl shadow-xl shadow-regal-navy/20"
          >
            <p className="text-sm leading-5">
              “Nước dùng thơm, quán gần nhà mà giờ mới biết!”
            </p>
            <p className="mt-2 font-semibold text-xs text-royal-gold">
              — Minh Anh, thực khách
            </p>
          </div>

        </div>
      
      </div>
    </section>
  )
}