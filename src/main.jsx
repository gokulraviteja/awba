import "./index.css";
import { StrictMode, lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const App = lazy(() => import("./App.jsx"));
const DiwaliPage = lazy(() => import("./components/DiwaliPage.jsx"));
const GPUPage = lazy(() => import("./components/GPUPage.jsx"));
const PCPage = lazy(() => import("./components/PCPage.jsx"));
const GamesApp = lazy(() => import("./games/GamesApp.jsx"));
const isDiwali = window.location.pathname.replace(/\/+$/, "") === "/diwali";
const isGuide = window.location.pathname.replace(/\/+$/, "") === "/pc/guide";
const isPC = window.location.pathname.replace(/\/+$/, "") === "/pc";
const pathname = window.location.pathname.replace(/\/+$/, "");
const isMovie = pathname === "/games/cinema-peru-cheppu";

function EntryPoint() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => { const update = () => setHash(window.location.hash); window.addEventListener("hashchange", update); return () => window.removeEventListener("hashchange", update); }, []);
  const legacyCatalog = /^#\/?(latest|models|catalog|providers(?:\/.*)?|compare)(?:\?.*)?$/.test(hash);
  if (isPC) return <GPUPage />;
  if (isGuide) return <PCPage />;
  if (isDiwali) return <DiwaliPage />;
  if (isMovie || ((pathname === "" || pathname === "/games") && !legacyCatalog)) return <GamesApp movie={isMovie} />;
  return <App />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense
      fallback={
        <div style={{ padding: 40 }}>
          {isPC
            ? "Opening the PC museum…"
            : isDiwali
              ? "Lighting the courtyard…"
              : "Loading Awba…"}
        </div>
      }
    >
      <EntryPoint />
    </Suspense>
  </StrictMode>,
);
