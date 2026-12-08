import { useCallback, useEffect, useState } from "react"
import { restaurantAPI } from "@/services/api"

// Thay URL ảnh đã hết hạn bằng ảnh mới đã được xác minh.
const imageReplacements = new Map([
  ["https://lh3.googleusercontent.com/gps-cs-s/ANWiy9SRRNNv9VRuIUPFZWgQeclF8Chv78akb9rswx_yJrYaUhV015fD-jM2Xz-cTC6kJtiMW4En14ZNQTjYOjrD40F_1rKHa6c3p4SFJxGHv8L5qvLHqa93Eu6V9KEMevwsDOCnVl4F=w408-h725-k-no",
    "https://lh3.googleusercontent.com/grass-cs/AABkmLezAV9vBRavB8IFRozO271smt1d9rYAFqhsIL-i9DOC05p92LqAi0SM1yzrJvW8E4MFNAAj_f-qoDR1vBAoJapfPDlCIUlGvgpjthqJm0gnH1MMUXUisFEBy-ScutF-OONU21Je=w800-h600-k-no"],
])

const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"

// Tạo lại danh sách ứng viên khi card nhận nhà hàng hoặc ảnh khác.
export default function RestaurantImage(props) {
  const rawSrc = typeof props.src === "string" ? props.src.trim() : ""
  const src = imageReplacements.get(rawSrc) || rawSrc
  return <ImageCandidates key={`${props.restaurantId}:${src}`} {...props} src={src} />
}

function ImageCandidates({ restaurantId, src, alt, className }) {
  const [candidates, setCandidates] = useState(src ? [src] : [])
  const [index, setIndex] = useState(0)
  const [requested, setRequested] = useState(false)
  const [loading, setLoading] = useState(false)

  // Load alternatives when the primary image is missing or fails to load.
  const loadAlternatives = useCallback(async () => {
    if (requested || !restaurantId) {
      setIndex(candidates.length)
      return
    }

    setRequested(true)
    setLoading(true)
    try {
      const response = await restaurantAPI.getById(restaurantId)
      const restaurant = response.data?.restaurant
      // Remove empty, duplicate, and already-tried URLs before trying up to five more.
      const alternatives = [...new Set([
        restaurant?.image_url,
        ...(restaurant?.reviews || []).flatMap(review => review.images || []),
      ])].filter(url => typeof url === "string" && url.trim() && !candidates.includes(url.trim())).slice(0, 5)
      if (alternatives.length) {
        setCandidates(alternatives.map(url => url.trim()))
        setIndex(0)
        return
      }
    } catch {
      // Keep the default image available if the detail request also fails.
    } finally {
      setLoading(false)
    }
    setIndex(candidates.length)
  }, [candidates, requested, restaurantId])

  // Map payloads omit review photos; fetch details once if no primary image URL exists.
  useEffect(() => {
    if (!src && candidates.length === 0 && !requested) void loadAlternatives()
  }, [candidates.length, loadAlternatives, requested, src])

  // Try remaining review photos after the current image URL fails.
  const handleError = async () => {
    if (index + 1 < candidates.length) {
      setIndex(index + 1)
      return
    }
    await loadAlternatives()
  }

  if (loading) {
    return (
      <div
        role="img"
        aria-label={`Đang tải ảnh ${alt}`}
        className={`${className} flex items-center justify-center bg-beige text-xs text-regal-navy/60`}
      >
        Đang tải ảnh khác…
      </div>
    )
  }

  if (!candidates[index]) {
    return (
      <img
        src={DEFAULT_RESTAURANT_IMAGE}
        alt={alt}
        className={className}
        loading="lazy"
      />
    )
  }

  return (
    <img
      src={candidates[index]}
      alt={alt}
      className={className}
      loading="lazy"
      onError={handleError}
    />
  )
}
