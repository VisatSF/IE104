import { useEffect, useRef, useState } from "react"
import { restaurantAPI } from "@/services/api"

const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"
const restaurantImageRequests = new Map()

function getPreferredRestaurantImage(restaurantId) {
  const id = String(restaurantId)
  if (restaurantImageRequests.has(id)) return restaurantImageRequests.get(id)

  const request = restaurantAPI.getById(id).then((response) => {
    const restaurant = response.data?.restaurant
    const firstReviewImage = restaurant?.reviews?.find((review) => review.images?.length)?.images[0]
    return restaurant?.image_url || firstReviewImage || ""
  }).catch((error) => {
    restaurantImageRequests.delete(id)
    throw error
  })

  restaurantImageRequests.set(id, request)
  return request
}

export default function NearbyRestaurantImage({ restaurantId, alt, className }) {
  return (
    <ImageForRestaurant
      key={restaurantId || ""}
      restaurantId={restaurantId}
      alt={alt}
      className={className}
    />
  )
}

function ImageForRestaurant({ restaurantId, alt, className }) {
  const imageRef = useRef(null)
  const [imageSrc, setImageSrc] = useState("")
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setImageSrc("")
    setFailed(false)

    if (!restaurantId) return () => { active = false }

    const loadRestaurantImage = () => {
      getPreferredRestaurantImage(restaurantId).then((preferredImage) => {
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
  }, [restaurantId])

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
