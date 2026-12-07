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
    <a href="#overview" className="flex items-center gap-2.5 text-foreground no-underline">
      <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-[#828fff] to-[#5158c7] text-[13px] font-black text-white shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_0_28px_rgba(113,112,255,.22)]">MI</span>
      <span className="grid gap-0.5">
        <strong className="text-[13px] leading-none tracking-tight">mini-interaction</strong>
        <span className="text-[11px] leading-none text-muted-foreground">Docs & builder</span>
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
        <Input data-docs-search value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search docs" className="h-9 rounded-lg border-white/10 bg-white/[0.035] pl-9 pr-10 shadow-none placeholder:text-muted-foreground/80" />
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
                      <Button key={section.id} asChild variant="ghost" className={cn("h-8 w-full justify-start gap-2.5 rounded-md px-2 text-[13px] font-medium text-muted-foreground hover:bg-white/[0.045] hover:text-foreground", active === section.id && "bg-primary/12 text-[#b9bcff] shadow-[inset_2px_0_0_#7170ff] hover:bg-primary/15 hover:text-[#c4c5ff]")}>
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
        <Button asChild variant="ghost" size="sm" className="justify-start rounded-md text-muted-foreground hover:bg-white/[0.045]">
          <a href="#/builder"><Component className="size-4" /> Visual builder</a>
        </Button>
        <Button asChild variant="ghost" size="sm" className="justify-start rounded-md text-muted-foreground hover:bg-white/[0.045]">
          <a href="https://github.com/theminesastudios/mini-interaction" target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Library</a>
        </Button>
        <Button asChild variant="ghost" size="sm" className="justify-start rounded-md text-muted-foreground hover:bg-white/[0.045]">
          <a href="https://github.com/theminesastudios/mini-app" target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> mini-app template</a>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent lg:grid lg:grid-cols-[272px_minmax(0,1fr)_216px]">
      <aside className="sticky top-0 hidden h-screen border-r border-sidebar-border bg-sidebar/95 px-4 py-4 shadow-[inset_-1px_0_0_rgba(255,255,255,.015)] backdrop-blur lg:block">
        <div className="flex h-full flex-col gap-5">
          <Brand />
          {nav}
        </div>
      </aside>

      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/82 px-4 backdrop-blur-xl lg:hidden">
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

      <main className="min-w-0 px-4 py-5 sm:px-7 lg:px-9 lg:py-6">
        <div className="mx-auto max-w-[940px] pb-24">
          <div className="mb-4 hidden items-center justify-between text-xs text-muted-foreground sm:flex">
            <span className="flex items-center gap-2"><span className="text-foreground/80">Docs</span><span className="text-muted-foreground/50">/</span><span>{docsSections.find((section) => section.id === active)?.title ?? "Overview"}</span></span>
            <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.8)]" /> Edge-ready reference</span>
          </div>
          <div className="space-y-4">
            {docsSections.map((section) => (
              <Card key={section.id} id={section.id} className={cn("docs-card docs-content overflow-hidden border-border bg-card py-0 ring-foreground/5 shadow-none", section.id === "overview" && "docs-hero")}>
                <div className="p-5 sm:p-8" dangerouslySetInnerHTML={{ __html: section.html }} />
              </Card>
            ))}
          </div>
        </div>
      </main>

      <aside className="sticky top-0 hidden h-screen overflow-y-auto px-4 py-7 xl:block">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">On this page</div>
        <nav className="grid gap-0.5 border-l border-white/8 pl-3">
          {docsSections.map((section) => (
            <a key={section.id} href={`#${section.id}`} className={cn("rounded-md px-2 py-1.5 text-xs leading-snug text-muted-foreground transition hover:bg-white/[0.04] hover:text-foreground", active === section.id && "bg-primary/10 text-[#b9bcff]")}>{section.title}</a>
          ))}
        </nav>
        <Badge variant="outline" className="mt-6 border-primary/25 bg-primary/8 text-[#b9bcff]">mini-app centered</Badge>
      </aside>
    </div>
  );
}
