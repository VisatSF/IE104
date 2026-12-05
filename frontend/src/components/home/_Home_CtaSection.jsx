import { ArrowRight, Sparkles } from "lucide-react"
import { Link } from "react-router-dom"
import ctaBanner from "@/assets/images/CtaBanner.png"


export default function _Home_CtaSection() {
  return (
    <section className="h-[420px] px-24 mb-12">
      <div className="relative max-w-7xl h-full mx-auto
      bg-sandy-brown/80
      border border-white/80 rounded-2xl shadow-2xl overflow-hidden"
      >

        {/*-------------------------------- ĐỊNH DẠNG ẢNH (LEFT BLOCK) --------------------------------*/}
        <img
          src={ctaBanner}
          className="absolute bottom-[-23%] left-[-5%] origin-bottom-left scale-60 pointer-events-none"
        />
        
        {/*------------------------- LỚP PHỦ GRADIENT -------------------------*/}
        <div className="absolute inset-0 pointer-events-none 
        bg-linear-to-r from-transparent via-royal-gold/20 to-royal-gold/80" 
        />
        
        {/*------------------------------------ ĐỊNH DẠNG TEXT (RIGHT BLOCK) -------------------------------------*/}
        <div className="relative z-10 flex flex-col justify-center h-full max-w-[640px] ml-auto px-14 text-right">
          
          <p className="inline-flex gap-3 ml-auto mb-5 py-2 px-6 text-sm font-extrabold uppercase tracking-wide
          text-regal-navy bg-white/30 border-white/20 border-2 rounded-full shadow-sm"
          >
            <Sparkles className="size-5" />
            Tụ tập là phải ngon
          </p>

          <h2 className="font-heading font-black leading-16 text-[56px] text-regal-navy">
            Đói đúng lúc,
            <span className="block text-white/85">Chọn đúng quán.</span>
          </h2>

          <p className="mt-5 font-semibold tracking-wide text-regal-navy/70">
            Lướt review thật, tìm món hợp gu rồi rủ hội bạn lên đường.
          </p>

          <div className="flex justify-end mt-6">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-6 py-3 font-bold text-sm text-white
              bg-tomato rounded-full shadow-lg transition-all 
              hover:scale-110 hover:shadow-2xl hover:bg-white hover:text-regal-navy"
            >
              Khám phá ngay
              <ArrowRight className="size-5" />
            </Link>
          </div>

        </div>
   

      </div>
    </section>
  )
}