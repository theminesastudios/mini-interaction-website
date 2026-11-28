import { useEffect, useMemo, useState } from "react";
import {
  Blocks,
  BookOpen,
  Braces,
  Cloud,
  Code2,
  Component,
  Database,
  ExternalLink,
  FileCode2,
  Home,
  KeyRound,
  LayoutDashboard,
  Menu,
  Rocket,
  Search,
  ShieldCheck,
  SquareTerminal,
  Webhook,
  Wrench,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { docsSections } from "@/data/docsSections";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const groups = [
  { label: "Start", icon: Rocket, ids: ["overview", "discord-setup", "quickstart", "deployment"] },
  { label: "Core", icon: ShieldCheck, ids: ["verification", "router", "context", "miniinteraction", "interaction-objects"] },
  { label: "Build", icon: Component, ids: ["commands", "components", "embeds", "modals"] },
  { label: "Platform", icon: Cloud, ids: ["rest", "oauth", "database", "webhooks"] },
  { label: "Reference", icon: BookOpen, ids: ["utilities", "recipes", "errors", "api-index"] },
];

const iconById: Record<string, typeof Rocket> = {
  overview: Home,
  "discord-setup": Rocket,
  quickstart: LayoutDashboard,
  deployment: Cloud,
  verification: ShieldCheck,
  router: SquareTerminal,
  context: Braces,
  miniinteraction: Blocks,
  "interaction-objects": FileCode2,
  commands: SquareTerminal,
  components: Component,
  embeds: Code2,
  modals: LayoutDashboard,
  rest: Cloud,
  oauth: KeyRound,
  database: Database,
  webhooks: Webhook,
  utilities: Wrench,
  recipes: BookOpen,
  errors: ShieldCheck,
  "api-index": Braces,
};

function textOf(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").toLowerCase();
}

function Brand() {
  return (
    <a href="#overview" className="flex items-center gap-3 text-foreground no-underline">
      <span className="grid size-10 place-items-center rounded-xl bg-primary text-sm font-black text-primary-foreground shadow-lg shadow-black/25">MI</span>
      <span className="grid">
        <strong className="text-sm tracking-tight">mini-interaction</strong>
        <span className="text-xs text-muted-foreground">Documentation</span>
      </span>
    </a>
  );
}

export default function DocsPage() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("overview");
  const [open, setOpen] = useState(false);

  const visibleIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return new Set(docsSections.map((section) => section.id));
    return new Set(docsSections.filter((section) => `${section.title} ${textOf(section.html)}`.includes(q)).map((section) => section.id));
  }, [query]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-12% 0px -72% 0px", threshold: [0.02, 0.15, 0.4] },
    );
    docsSections.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onClick = async (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>("[data-copy]");
      if (!button) return;
      try {
        await navigator.clipboard.writeText(button.dataset.copy ?? "");
        button.textContent = "Copied";
        toast.success("Copied to clipboard");
        window.setTimeout(() => { button.textContent = "Copy"; }, 1400);
      } catch {
        toast.error("Copy failed; select the text manually");
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (event.key === "/" && tag !== "input" && tag !== "textarea") {
        event.preventDefault();
        if (window.innerWidth < 1024) setOpen(true);
        window.setTimeout(() => Array.from(document.querySelectorAll<HTMLElement>("[data-docs-search]")).find((input) => input.offsetParent)?.focus(), 50);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const nav = (
    <div className="flex h-full flex-col gap-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input data-docs-search value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search docs" className="h-10 border-input bg-background/70 pl-9 pr-10" />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 text-[10px] text-muted-foreground">/</kbd>
      </div>
      <ScrollArea className="min-h-0 flex-1 pr-3">
        <nav className="space-y-6 pb-6">
          {groups.map((group) => {
            const sections = docsSections.filter((section) => group.ids.includes(section.id));
            const visible = sections.filter((section) => visibleIds.has(section.id));
            if (!visible.length) return null;
            return (
              <div key={group.label}>
                <div className="mb-2 flex items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  <group.icon className="size-3.5 text-primary" />
                  {group.label}
                </div>
                <div className="space-y-1">
                  {visible.map((section) => {
                    const Icon = iconById[section.id] ?? BookOpen;
                    return (
                      <Button key={section.id} asChild variant="ghost" className={cn("h-9 w-full justify-start gap-2.5 px-2.5 text-[13px] text-muted-foreground hover:text-foreground", active === section.id && "bg-primary/15 text-primary hover:bg-primary/15 hover:text-primary")}>
                        <a href={`#${section.id}`} onClick={() => setOpen(false)}>
                          <Icon className="size-4" />
                          <span className="truncate">{section.title}</span>
                        </a>
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {!visibleIds.size && <p className="px-2 text-sm text-muted-foreground">No matching documentation sections.</p>}
        </nav>
      </ScrollArea>
      <Separator />
      <div className="grid gap-1 pb-2">
        <Button asChild variant="ghost" className="justify-start text-muted-foreground">
          <a href="#/builder"><Component className="size-4" /> Visual builder</a>
        </Button>
        <Button asChild variant="ghost" className="justify-start text-muted-foreground">
          <a href="https://github.com/theminesastudios/mini-interaction" target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Library</a>
        </Button>
        <Button asChild variant="ghost" className="justify-start text-muted-foreground">
          <a href="https://github.com/theminesastudios/mini-app" target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> mini-app template</a>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[280px_minmax(0,1fr)_230px]">
      <aside className="sticky top-0 hidden h-screen border-r border-sidebar-border bg-sidebar px-4 py-5 lg:block">
        <div className="flex h-full flex-col gap-6">
          <Brand />
          {nav}
        </div>
      </aside>

      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open navigation"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[320px] border-sidebar-border bg-sidebar p-5">
            <SheetHeader className="mb-5 flex-row items-center justify-between space-y-0 text-left">
              <SheetTitle><Brand /></SheetTitle>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="size-5" /></Button>
            </SheetHeader>
            {nav}
          </SheetContent>
        </Sheet>
      </div>

      <main className="min-w-0 px-4 py-6 sm:px-7 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[940px] space-y-5 pb-24">
          {docsSections.map((section) => (
            <Card key={section.id} id={section.id} className={cn("docs-card docs-content overflow-hidden border-border bg-card py-0 shadow-2xl shadow-black/15", section.id === "overview" && "docs-hero")}>
              <div className="p-6 sm:p-9" dangerouslySetInnerHTML={{ __html: section.html }} />
            </Card>
          ))}
        </div>
      </main>

      <aside className="sticky top-0 hidden h-screen overflow-y-auto px-4 py-8 xl:block">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">On this page</div>
        <nav className="grid gap-1 border-l border-border pl-3">
          {docsSections.map((section) => (
            <a key={section.id} href={`#${section.id}`} className={cn("rounded px-2 py-1 text-xs text-muted-foreground transition hover:text-foreground", active === section.id && "bg-primary/10 text-primary")}>{section.title}</a>
          ))}
        </nav>
        <Badge variant="outline" className="mt-6 border-primary/30 text-primary">mini-app centered</Badge>
      </aside>
    </div>
  );
}
