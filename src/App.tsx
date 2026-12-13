import { useEffect, useState } from "react";
import DocsPage from "@/pages/DocsPage";
import HomePage from "@/pages/HomePage";

function currentRoute() {
  const hash = window.location.hash;
  if (hash.startsWith("#/docs") || (hash.length > 1 && !hash.startsWith("#/"))) return "docs";
  return "home";
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route === "docs" ? <DocsPage /> : <HomePage />;
}
