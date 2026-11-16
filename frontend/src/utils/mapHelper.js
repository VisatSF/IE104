import { classifyFoodType } from "./searchIntent.js"
export const normalizeMapText = (value = "") => value
  .toLocaleLowerCase("vi")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d")

export const getFoodType = classifyFoodType

export const formatMapPlaces = (data = []) => data
  .filter((place) => {
    const coordinates = place.location?.coordinates
    return place.name && Array.isArray(coordinates) && coordinates.length === 2
      && coordinates.every((coordinate) => coordinate !== null && coordinate !== "" && Number.isFinite(Number(coordinate)))
      && Math.abs(Number(coordinates[0])) <= 180 && Math.abs(Number(coordinates[1])) <= 90
  })
  .map((place, index) => {
    const id = place._id?.$oid ?? place._id ?? `${place.name}-${index}`
    const reviewImages = (place.reviews || []).flatMap((review) => review.images || []).filter(img => typeof img === "string" && img.trim())
    const validReviewImage = reviewImages.find(img => !img.includes("gps-cs-s"))
    const rawImage = place.image_url || validReviewImage || ""
    const image = (rawImage && !rawImage.includes("gps-cs-s")) ? rawImage : (validReviewImage || rawImage || "")

    return {
      id,
      name: place.name,
      category: place.category || "Quán ăn",
      foodType: getFoodType(place.category || "Quán ăn"),
      district: place.district || "TP. Hồ Chí Minh",
      rating: Number(place.rating) || 0,
      reviewCount: Number(place.total_reviews) || 0,
      image,
      location: {
        coordinates: place.location.coordinates.map(Number),
      },
    }
  })

export const getDistanceKm = (first, second) => {
  const toRadians = (degrees) => degrees * (Math.PI / 180)
  const latitudeDelta = toRadians(second.coordinates[1] - first.latitude)
  const longitudeDelta = toRadians(second.coordinates[0] - first.longitude)
  const firstLatitude = toRadians(first.latitude)
  const secondLatitude = toRadians(second.coordinates[1])
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDelta / 2) ** 2

  return 6_371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

export const createRadiusFeature = (location, radiusMeters, pointCount = 64) => {
  const coordinates = Array.from({ length: pointCount + 1 }, (_, index) => {
    const angle = (index / pointCount) * Math.PI * 2
    const latitudeOffset = (radiusMeters / 111_320) * Math.sin(angle)
    const longitudeOffset = (radiusMeters / (111_320 * Math.cos(location.latitude * Math.PI / 180))) * Math.cos(angle)

    return [location.longitude + longitudeOffset, location.latitude + latitudeOffset]
  })

  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [coordinates] },
  }
}
// Use the same circle geometry as the radar to keep its entire boundary in view.
export function radiusBounds(location, radiusMeters) {
  const coordinates = createRadiusFeature(location, radiusMeters).geometry.coordinates[0]
  return [
    [Math.min(...coordinates.map(point => point[0])), Math.min(...coordinates.map(point => point[1]))],
    [Math.max(...coordinates.map(point => point[0])), Math.max(...coordinates.map(point => point[1]))],
  ]
}
