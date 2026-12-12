"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { SessionItem } from "./neo/devin/session-item";

type BotItem = { id: string; name: string; status: string };

export function ShellBotList() {
  const [bots, setBots] = useState<BotItem[]>([]);
  const pathname = usePathname();
  const router = useRouter();
  const currentId = pathname.match(/^\/bots\/([^/]+)/)?.[1];

  useEffect(() => {
    const load = () => {
      void fetch("/api/bots")
        .then((response) => response.ok ? response.json() : { bots: [] })
        .then((data: { bots?: BotItem[] }) => setBots(data.bots ?? []))
        .catch(() => setBots([]));
    };
    load();
    window.addEventListener("mini-bot-bots-changed", load);
    return () => window.removeEventListener("mini-bot-bots-changed", load);
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-3.5 pb-1.5 pt-3">
        <span className="text-md font-semibold text-text-primary-strong">Bots</span>
      </div>
      <div className="px-2.5">
        <button
          type="button"
          onClick={() => router.push("/new")}
          className="flex h-9 w-full items-center gap-1.5 rounded-[10px] bg-tint-secondary px-2.5 text-13 font-medium text-text-primary transition-colors hover:bg-tint-primary"
        >
          <Plus size={15} />
          New bot
        </button>
      </div>
      <div className="mt-2 flex-1 overflow-y-auto px-1.5 pb-2.5">
        {bots.length ? bots.map((bot) => (
          <SessionItem
            key={bot.id}
            title={bot.name}
            status={bot.status}
            active={bot.id === currentId}
            onClick={() => router.push(`/bots/${bot.id}`)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                router.push(`/bots/${bot.id}`);
              }
            }}
          />
        )) : (
          <div className="rounded-[10px] px-2 py-4 text-13 text-text-secondary">No bots yet.</div>
        )}
      </div>
    </div>
  );
}
