import { useState, useEffect, useCallback, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { RESULTS_PER_PAGE } from "../constants/searchOptions"
import { restaurantAPI } from "@/services/api"

export const useSearchRes = () => {
    const [searchParams, setSearchParams] = useSearchParams()

    // CORE STATES CỦA SEARCHPAGE (khôi phục từ URL để nhớ khi Back)
    const [query, setQuery] = useState(() => searchParams.get("q") || "")
    const [sort, setSort] = useState(() => searchParams.get("sort") || "recommended")
    const [categories, setCategories] = useState(() => searchParams.getAll("category"))
    const [districts, setDistricts] = useState(() => searchParams.getAll("district"))
    const [rating, setRating] = useState(() => {
        const raw = Number(searchParams.get("minRating") || "0")
        return Number.isFinite(raw) && raw > 0 ? raw : 0
    })
    const [photos, setPhotos] = useState(() => searchParams.get("hasPhotos") === "true")
    const [currentPage, setCurrentPage] = useState(() => {
        const raw = Number.parseInt(searchParams.get("page") || "1", 10)
        return Number.isFinite(raw) && raw >= 1 ? raw : 1
    })

    // Dữ liệu kết nối từ Backend API
    const [categoryList, setCategoryList] = useState([])
    const [districtList, setDistrictList] = useState([])
    const [restaurants, setRestaurants] = useState([])
    const [resCount, setResCount] = useState(0)
    const [pageCount, setPageCount] = useState(1)
    const [loading, setLoading] = useState(false)

    // Fetch filter categories & districts từ backend meta API
    useEffect(() => {
        let isMounted = true
        const fetchMeta = async () => {
            try {
                const res = await restaurantAPI.getFilterMeta()
                if (isMounted && res.data?.success) {
                    if (Array.isArray(res.data.categories)) setCategoryList(res.data.categories)
                    if (Array.isArray(res.data.districts)) setDistrictList(res.data.districts)
                }
            } catch (err) {
                console.warn("Lỗi tải bộ lọc từ backend:", err.message)
            }
        }
        fetchMeta()
        return () => { isMounted = false }
    }, [])

    // CHANGE URL MỖI KHI QUERY + FILTER + TRANG THAY ĐỔI
    useEffect(() => {
        const params = new URLSearchParams()
        if (query.trim()) params.set("q", query.trim())
        if (sort && sort !== "recommended") params.set("sort", sort)

        categories.forEach((cat) => params.append("category", cat))
        districts.forEach((dist) => params.append("district", dist))
        if (rating > 0) params.set("minRating", String(rating))
        if (photos) params.set("hasPhotos", "true")
        if (currentPage > 1) params.set("page", String(currentPage))

        if (params.toString() !== searchParams.toString()) {
            setSearchParams(params, { replace: true })
        }
    }, [query, sort, categories, districts, rating, photos, currentPage, setSearchParams, searchParams])

    // RESET PAGE VỀ 1 CHỈ KHI BỘ LỌC THỰC SỰ THAY ĐỔI SAU LẦN MOUNT ĐẦU
    const prevFilterKey = useRef(JSON.stringify({ categories, districts, photos, rating, query, sort }))
    useEffect(() => {
        const nextKey = JSON.stringify({ categories, districts, photos, rating, query, sort })
        if (prevFilterKey.current !== nextKey) {
            prevFilterKey.current = nextKey
            setCurrentPage(1)
        }
    }, [categories, districts, photos, rating, query, sort])

    // FETCH DANH SÁCH QUÁN ĂN TỪ BACKEND
    const fetchRestaurants = useCallback(async (isCurrent) => {
        try {
            setLoading(true)
            const params = {
                page: currentPage,
                limit: RESULTS_PER_PAGE,
                sort,
            }
            if (query.trim()) params.q = query.trim()
            if (categories.length > 0) params.category = categories.join(",")
            if (districts.length > 0) params.district = districts.join(",")
            if (rating > 0) params.minRating = rating
            if (photos) params.hasPhotos = "true"

            const res = await restaurantAPI.getRestaurants(params)
            if (!isCurrent()) return
            if (res.data?.success) {
                const rawItems = res.data.restaurants || []
                const formatted = rawItems.map((item) => {
                    const id = String(item._id?.$oid ?? item._id ?? item.name)
                    const image = item.image_url || item.reviews?.flatMap((r) => r.images || []).find(Boolean) || ""
                    return {
                        id,
                        _id: id,
                        name: item.name,
                        category: item.category || "Quán ăn",
                        district: item.district || "TP. HCM",
                        rating: Number(item.rating || 0),
                        reviewCount: Number(item.total_reviews || 0),
                        image,
                        location: item.location,
                        coordinates: item.location?.coordinates,
                        reviews: item.reviews || [],
                    }
                })
                setRestaurants(formatted)
                setResCount(res.data.total || 0)
                setPageCount(Math.max(1, res.data.pages || Math.ceil((res.data.total || 0) / RESULTS_PER_PAGE)))
            }
        } catch (err) {
            if (!isCurrent()) return
            console.warn("Lỗi tải danh sách quán ăn từ backend:", err.message)
            setRestaurants([])
            setResCount(0)
            setPageCount(1)
        } finally {
            if (isCurrent()) setLoading(false)
        }
    }, [currentPage, query, categories, districts, rating, photos, sort])

    useEffect(() => {
        let active = true
        setLoading(true)
        const timer = setTimeout(() => { void fetchRestaurants(() => active) }, query.trim() ? 250 : 0)
        return () => { active = false; clearTimeout(timer) }
    }, [fetchRestaurants, query])

    // RESET BỘ LỌC
    const clearFilters = () => {
        setCategories([])
        setDistricts([])
        setRating(0)
        setPhotos(false)
    }

    // HÀM MULTI-SELECT (ÁP DỤNG CHO CATEGORIES VÀ DISTRICTS)
    const toggleSelection = (value, setValues) => {
        setValues((current) =>
            current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value]
        )
    }

    const pageStart = (currentPage - 1) * RESULTS_PER_PAGE

    return {
        // SEARCH BAR (SORT + QUERY)
        query, setQuery, sort, setSort,

        // FILTER 
        categoryList, districtList,
        categories, districts, rating, photos,
        handleCategoryToggle: (val) => toggleSelection(val, setCategories),
        handleDistrictToggle: (val) => toggleSelection(val, setDistricts),
        setRating, setPhotos,

        // RENDER -> PAGINATED PAGE
        resCount,
        resPerPage: restaurants,
        pageCount,
        pageStart,
        currentPage,
        setCurrentPage,
        loading,

        // HANDLE: RESET FILTER
        clearFilters,
    }
}
