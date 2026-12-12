"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

const destinations = [
  ["Bots", "/"],
  ["New bot", "/new"],
  ["Integrations", "/integrations"],
  ["Settings", "/settings"],
] as Array<[string, string]>;

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [bots, setBots] = useState<Array<[string, string]>>([]);
  const router = useRouter();

  useEffect(() => {
    void fetch("/api/bots")
      .then((response) => response.ok ? response.json() : { bots: [] })
      .then((data: { bots?: Array<{ id: string; name: string }> }) => setBots((data.bots ?? []).map((bot) => [bot.name, `/bots/${bot.id}`])))
      .catch(() => setBots([]));
  }, []);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", listener);
    const openListener = () => setOpen(true);
    window.addEventListener("mini-bot-open-palette", openListener);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("mini-bot-open-palette", openListener);
    };
  }, []);

  if (!open) return null;
  const items = [...destinations, ...bots].filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 bg-black/40 p-4 pt-[18vh]" onClick={() => setOpen(false)}>
      <div className="mx-auto max-w-lg rounded-lg border bg-white shadow-sm dark:bg-black" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-2 border-b px-3">
          <Search size={16} className="text-neutral-500 dark:text-neutral-400" />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Go to..." className="h-11 flex-1 bg-transparent text-sm" />
        </div>
        <div className="p-1">
          {items.map(([label, href]) => (
            <button key={href} className="flex w-full rounded-md px-3 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900" onClick={() => { setOpen(false); router.push(href); }}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
