import _Home_FeatureRestaurant from "@/components/home/_Home_FeatureRestaurant"
import _Home_HeroSection from "@/components/home/_Home_HeroSection"
import _Home_TrustBar from "@/components/home/_Home_TrustBar"
import _Home_CtaSection from "@/components/home/_Home_CtaSection"

const HomePage = () => {
  // Ghép các khu vực chính của trang chủ theo thứ tự hiển thị.
  return (
    <main>
      <_Home_HeroSection />
      <_Home_TrustBar />
      <_Home_FeatureRestaurant />
      <_Home_CtaSection />
    </main>
  )
}

export default HomePage
