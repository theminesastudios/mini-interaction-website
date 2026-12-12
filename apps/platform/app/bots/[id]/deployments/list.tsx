"use client";

import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Button, Card, StatusDot } from "@/components/ui";

type Deployment = { uid?: string; id?: string; url?: string; state?: string; readyState?: string; created?: number; createdAt?: number };

export function DeploymentsList({ botId }: { botId: string }) {
  const [items, setItems] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`/api/bots/${botId}/deployments`);
      const body = await response.json().catch(() => ({})) as { deployments?: Deployment[]; error?: string };
      if (response.ok) {
        setItems(body.deployments ?? []);
        setError("");
      } else setError(body.error ?? "Deployments could not be loaded");
    } catch {
      setError("Deployments could not be loaded");
    }
    setLoading(false);
  }
  useEffect(() => { void load(); const timer = setInterval(load, 10_000); return () => clearInterval(timer); }, [botId]);

  return (
    <Card>
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-semibold">Deployments</h2>
        <Button variant="secondary" onClick={load}><RefreshCw size={14} className={loading ? "animate-spin" : ""} />Refresh</Button>
      </div>
      <div className="grid divide-y">
        {error ? <div className="border-b border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</div> : null}
        {items.length ? items.map((deployment) => {
          const id = deployment.uid ?? deployment.id ?? "unknown";
          const state = deployment.readyState ?? deployment.state ?? "UNKNOWN";
          const created = deployment.createdAt ?? deployment.created;
          return (
            <div key={id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <StatusDot status={state === "READY" ? "live" : state === "ERROR" ? "error" : "waiting"} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{deployment.url ?? id}</div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">{created ? new Date(created).toLocaleString() : ""}</div>
              </div>
              <span className="text-xs capitalize text-neutral-500 dark:text-neutral-400">{state.toLowerCase()}</span>
              {deployment.url ? <a target="_blank" href={`https://${deployment.url.replace(/^https?:\/\//, "")}`}><ExternalLink size={15} /></a> : null}
            </div>
          );
        }) : !error ? <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">No deployments found.</div> : null}
      </div>
    </Card>
  );
}
