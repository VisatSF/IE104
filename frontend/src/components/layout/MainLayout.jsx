import { Outlet } from "react-router-dom"
import Navbar from "./Navbar"
import Footer from "./Footer"
import ChristmasBackground from "./ChristmasBackground"
import ChristmasChatbot from "@/components/chat/ChristmasChatbot"

export default function MainLayout() {
  return (
    <div className="relative min-h-screen">
      <ChristmasBackground />

      <Navbar />

      <main className="relative z-10">
        <Outlet />
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
      <ChristmasChatbot />
    </div>
  )
}