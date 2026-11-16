import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import App from "./App"
import './GeneralStyle.css'
import 'mapbox-gl/dist/mapbox-gl.css';

// Start the data request while the map renderer is still downloading.
import { restaurantAPI } from "./services/api"
if (window.location.pathname === "/nearby") {
  restaurantAPI.getMap().catch(() => {})
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)