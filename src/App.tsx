import { Suspense, lazy, useEffect, useState } from "react";
import DocsPage from "@/pages/DocsPage";
const BuilderPage = lazy(() => import("@/pages/BuilderPage"));

function currentRoute() {
  return window.location.hash.startsWith("#/builder") ? "builder" : "docs";
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route === "builder" ? <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">Loading builder…</div>}><BuilderPage /></Suspense> : <DocsPage />;
}
