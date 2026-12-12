"use client";

import { useEffect, useState } from "react";

type Toast = { id: number; message: string; tone: "default" | "error" };

export function toast(message: string, tone: Toast["tone"] = "default") {
  window.dispatchEvent(new CustomEvent("mini-bot-toast", { detail: { message, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<{ message: string; tone?: Toast["tone"] }>).detail;
      const item = { id: Date.now() + Math.random(), message: detail.message, tone: detail.tone ?? "default" };
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(() => setItems((current) => current.filter((candidate) => candidate.id !== item.id)), 4200);
    }
    window.addEventListener("mini-bot-toast", onToast);
    return () => window.removeEventListener("mini-bot-toast", onToast);
  }, []);

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 grid w-80 gap-2">
      {items.map((item) => (
        <div key={item.id} className={`pointer-events-auto rounded-md border px-3 py-2 text-sm shadow-sm ${item.tone === "error" ? "border-red-500/40 bg-white text-red-700 dark:bg-black dark:text-red-300" : "bg-white dark:bg-black"}`}>
          {item.message}
        </div>
      ))}
    </div>
  );
}
