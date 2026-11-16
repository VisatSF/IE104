import { Routes, Route } from "react-router-dom"

import MainLayout from "@/components/layout/MainLayout"
import HomePage from "@/pages/HomePage"
import FeedPage from "@/pages/FeedPage"
import { lazy, Suspense } from "react"
const MapPage = lazy(() => import("@/pages/MapPage"))
import FavouritePage from "@/pages/FavouritePage"
import SearchPage from "@/pages/SearchPage"
import NotFoundPage from "@/pages/NotFoundPage"
import RestaurantCard from "@/components/restaurant/RestaurantCard"
import PublicUserPage from "@/pages/PublicUserPage"
import UserPage from "@/pages/UserPage"

export default function AppRoutes() {
    return (
        <Routes>
            {/* Routes dùng chung Navbar + Footer */}
            <Route element={<MainLayout />}>
                {/* Main pages */}
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<FeedPage />} />
                <Route path="/nearby" element={<Suspense fallback={<div role="status" className="p-8 text-center">Đang tải bản đồ…</div>}><MapPage /></Suspense>} />
                <Route path="/favorites" element={<FavouritePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/restaurant/:id" element={<RestaurantCard />} />
                <Route path="/users/:id" element={<PublicUserPage />} />
                <Route path="/user" element={<UserPage />} />

                {/* 404 */}
                <Route path="*" element={<NotFoundPage />} />
            </Route>
        </Routes>
    )
}
