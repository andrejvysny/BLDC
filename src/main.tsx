import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import GalleryApp from "./GalleryApp";

// #gallery renders the visual-audit gallery (dev/review aid, not linked in UI)
const isGallery = window.location.hash === "#gallery";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {isGallery ? <GalleryApp /> : <App />}
  </React.StrictMode>,
);
