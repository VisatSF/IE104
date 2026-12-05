import { Layer, Source } from "react-map-gl/mapbox"
import { createRadiusFeature } from "@/utils/mapHelper"

export default function _Map_RadarOverlay({ location, radiusMeters }) {
	// Chuyển vị trí và bán kính thành feature GeoJSON cho Mapbox.
	const data = location ? createRadiusFeature(location, radiusMeters) : null

	// Không vẽ vòng bán kính cho tới khi có vị trí người dùng.
	if (!data) return null

	return (
		<Source
			id="nearby-radius"
			type="geojson"
			data={data}
		>
			<Layer
				id="nearby-radius-fill"
				type="fill"
				paint={{ "fill-color": "#F4D35E", "fill-opacity": 0.15 }}
			/>
			<Layer
				id="nearby-radius-line"
				type="line"
				paint={{ "line-color": "#F4D35E", "line-width": 2 }}
			/>
		</Source>
	)
}
