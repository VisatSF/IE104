import AppRoutes from "./routes/AppRoutes"
import { AuthProvider } from "./context/AuthContext"
import AuthModal from "./components/auth/AuthModal"

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <AuthModal />
    </AuthProvider>
  )
}
