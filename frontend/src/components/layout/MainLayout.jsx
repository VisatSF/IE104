import { Outlet } from "react-router-dom"
import Navbar from "./Navbar"
import Footer from "./Footer"
import ChristmasBackground from "./ChristmasBackground"
import ChristmasChatbot from "@/components/chat/ChristmasChatbot"
import { useAuth } from "@/context/AuthContext"

export default function MainLayout() {
  const { isAuthenticated, user } = useAuth()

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
      <ChristmasChatbot key={isAuthenticated ? user?._id : "logged-out"} />
    </div>
  )
}
