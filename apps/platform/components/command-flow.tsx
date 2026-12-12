"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function FlowNode({ title, count, flowId, children }: { title: string; count: number; flowId: string; children: ReactNode }) {
  return (
    <section data-flow-node={flowId} className="relative overflow-visible rounded-xl bg-bg-elevated shadow-l2-border">
      <header className="flex items-center justify-between border-b border-border-secondary px-3 py-2.5">
        <h3 className="text-13 font-semibold text-text-primary-strong">{title}</h3>
        <span className="rounded-md bg-tint-secondary px-1.5 py-0.5 text-11 text-text-secondary">{count}</span>
      </header>
      {children}
    </section>
  );
}

export function FlowConnectors() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    const root = svgRef.current?.parentElement;
    if (!root) return;
    const pairs = [["trigger", "command"], ["options", "command"], ["command", "steps"], ["command", "handlers"]];
    const update = () => {
      const rootBox = root.getBoundingClientRect();
      const point = (key: string, side: "left" | "right") => {
        const element = root.querySelector(`[data-flow-node="${key}"]`);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: (side === "right" ? box.right : box.left) - rootBox.left, y: box.top + box.height / 2 - rootBox.top };
      };
      const next: string[] = [];
      for (const [from, to] of pairs) {
        const start = point(from, "right");
        const end = point(to, "left");
        if (!start || !end) continue;
        const bend = Math.max(28, Math.min(80, (end.x - start.x) / 2));
        next.push(`M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`);
      }
      setPaths(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    root.querySelectorAll("[data-flow-node]").forEach((element) => observer.observe(element));
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <svg ref={svgRef} aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full text-text-disabled xl:block">
      {paths.map((path) => <path key={path} d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />)}
    </svg>
  );
}
