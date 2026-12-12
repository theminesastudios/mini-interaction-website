"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const enabled = stored ? stored === "dark" : document.documentElement.classList.contains("dark");
    setDark(enabled);
    document.documentElement.classList.toggle("dark", enabled);
  }, []);
  return (
    <button
      aria-label="Toggle theme"
      className="grid size-8 place-items-center rounded-md border hover:bg-neutral-100 dark:hover:bg-neutral-900"
      onClick={() => {
        const next = !dark;
        setDark(next);
        localStorage.setItem("theme", next ? "dark" : "light");
        document.documentElement.classList.toggle("dark", next);
      }}
    >
      {dark ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}
