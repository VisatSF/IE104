import { useCallback, useEffect, useState } from "react"

export const useUserLocation = () => {
	const [location, setLocation] = useState(null)
	const [locationError, setLocationError] = useState(() => (
		typeof navigator !== "undefined" && !navigator.geolocation
			? "Trình duyệt không hỗ trợ xác định vị trí."
			: ""
	))

	const handleSuccess = useCallback(({ coords }) => {
		setLocation({ latitude: coords.latitude, longitude: coords.longitude })
		setLocationError("")
	}, [])

	const handleError = useCallback((error) => {
		const message = error.code === error.PERMISSION_DENIED
			? "Hãy cho phép truy cập vị trí để tìm địa điểm gần bạn."
			: "Chưa thể xác định vị trí. Hãy thử lại."
		setLocationError(message)
	}, [])

	const requestLocation = useCallback(() => {
		if (!navigator.geolocation) {
			setLocationError("Trình duyệt không hỗ trợ xác định vị trí.")
			return
		}

		setLocationError("")
		navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
			enableHighAccuracy: true,
			maximumAge: 60_000,
			timeout: 10_000,
		})
	}, [handleError, handleSuccess])

	useEffect(() => {
		if (!navigator.geolocation) return
		navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
			enableHighAccuracy: true,
			maximumAge: 60_000,
			timeout: 10_000,
		})
	}, [handleError, handleSuccess])

	return { location, locationError, requestLocation }
}
