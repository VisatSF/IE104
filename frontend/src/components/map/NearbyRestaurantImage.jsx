import { useEffect, useRef, useState } from "react"
import { restaurantAPI } from "@/services/api"

const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"

export default function NearbyRestaurantImage({ restaurantId, src, alt, className }) {
  const primarySrc = typeof src === "string" ? src.trim() : ""
  return (
    <ImageForRestaurant
      key={`${restaurantId || ""}:${primarySrc}`}
      restaurantId={restaurantId}
      primarySrc={primarySrc}
      alt={alt}
      className={className}
    />
  )
}

function ImageForRestaurant({ restaurantId, primarySrc, alt, className }) {
  const imageRef = useRef(null)
  const [imageSrc, setImageSrc] = useState(primarySrc)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setImageSrc(primarySrc)
    setFailed(false)

    if (primarySrc || !restaurantId) return () => { active = false }

    const loadRestaurantImage = () => {
      restaurantAPI.getById(restaurantId).then((response) => {
        const restaurant = response.data?.restaurant
        const firstReviewImage = restaurant?.reviews?.find((review) => review.images?.length)?.images[0]
        const preferredImage = restaurant?.image_url || firstReviewImage || ""
        if (active) setImageSrc(preferredImage)
      }).catch(() => {
        if (active) setImageSrc("")
      })
    }

    const element = imageRef.current
    if (element && typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          loadRestaurantImage()
        }
      }, { rootMargin: "150px" })
      observer.observe(element)
      return () => {
        active = false
        observer.disconnect()
      }
    }

    loadRestaurantImage()

    return () => { active = false }
  }, [primarySrc, restaurantId])

  return (
    <img
      ref={imageRef}
      src={!failed && imageSrc ? imageSrc : DEFAULT_RESTAURANT_IMAGE}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
