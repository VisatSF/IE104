import { Layer, Source } from "react-map-gl/mapbox"
import { createRadiusFeature } from "@/utils/mapHelper"

export default function _Map_RadarOverlay({ location, radiusMeters }) {
	if (!location) return null

	const data = createRadiusFeature(location, radiusMeters)

	return (
		<Source id="nearby-radius" type="geojson" data={data}>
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
