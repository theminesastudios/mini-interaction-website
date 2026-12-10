import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  Position,
  Handle,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  Braces,
  ChevronRight,
  ClipboardCopy,
  Database,
  Download,
  GitBranch,
  Globe,
  MessageSquareReply,
  MousePointerClick,
  Plus,
  RotateCcw,
  Save,
  Search,
  Slash,
  Trash2,
  Variable,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "mini-interactions-flow-v2";
const LEGACY_STORAGE_KEY = "mini-interactions-flow-v1";

type FieldType = "text" | "textarea" | "select";
type Field = { key: string; label: string; type: FieldType; placeholder?: string; options?: { value: string; label: string }[]; help?: string };
type Definition = { group: string; category: string; title: string; description: string; inputs: string[]; outputs: string[]; fields: Field[]; defaults: Record<string, string> };

const definitions: Record<string, Definition> = {
  "slash-command": {
    group: "Triggers", category: "trigger", title: "Slash Command", description: "Starts when a slash command is used.", inputs: [], outputs: ["next"],
    fields: [
      { key: "name", label: "Command name", type: "text", placeholder: "hello" },
      { key: "description", label: "Description", type: "text", placeholder: "Say hello" },
    ],
    defaults: { name: "hello", description: "Say hello" },
  },
  button: {
    group: "Triggers", category: "trigger", title: "Button", description: "Starts when a message button is pressed.", inputs: [], outputs: ["next"],
    fields: [{ key: "customId", label: "Custom ID", type: "text", placeholder: "confirm" }], defaults: { customId: "confirm" },
  },
  condition: {
    group: "Logic", category: "logic", title: "Condition", description: "Routes execution using a boolean expression.", inputs: ["input"], outputs: ["true", "false"],
    fields: [{ key: "expression", label: "Expression", type: "textarea", placeholder: "{{ interaction.user.bot }} === false", help: "Stored as configuration and emitted as a generated-code branch." }],
    defaults: { expression: "{{ interaction.user.bot }} === false" },
  },
  reply: {
    group: "Discord", category: "discord", title: "Reply", description: "Responds to the current interaction.", inputs: ["input"], outputs: [],
    fields: [
      { key: "content", label: "Message", type: "textarea", placeholder: "Hello!" },
      { key: "visibility", label: "Visibility", type: "select", options: [{ value: "public", label: "Public" }, { value: "ephemeral", label: "Ephemeral" }] },
    ],
    defaults: { content: "Hello from Mini Interactions!", visibility: "public" },
  },
  "http-request": {
    group: "Actions", category: "logic", title: "HTTP Request", description: "Calls an external HTTP endpoint.", inputs: ["input"], outputs: ["next"],
    fields: [
      { key: "url", label: "URL", type: "text", placeholder: "https://api.example.com" },
      { key: "method", label: "Method", type: "select", options: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({ value, label: value })) },
    ],
    defaults: { url: "https://api.example.com", method: "GET" },
  },
  "set-variable": {
    group: "Data", category: "data", title: "Set Variable", description: "Stores a value for later nodes.", inputs: ["input"], outputs: ["next"],
    fields: [
      { key: "name", label: "Variable name", type: "text", placeholder: "username" },
      { key: "value", label: "Value", type: "text", placeholder: "{{ interaction.user.username }}" },
    ],
    defaults: { name: "username", value: "{{ interaction.user.username }}" },
  },
  "database-get": {
    group: "Data", category: "data", title: "Database Get", description: "Reads a value from the configured database.", inputs: ["input"], outputs: ["next"],
    fields: [{ key: "key", label: "Key", type: "text", placeholder: "user:{{ interaction.user.id }}" }], defaults: { key: "user:{{ interaction.user.id }}" },
  },
};

const icons: Record<string, typeof Slash> = {
  "slash-command": Slash,
  button: MousePointerClick,
  condition: GitBranch,
  reply: MessageSquareReply,
  "http-request": Globe,
  "set-variable": Variable,
  "database-get": Database,
};

function createInitial() {
  return {
    name: "Hello command",
    nodes: [
      nodeFromDefinition("node-1", "slash-command", { x: 80, y: 130 }),
      nodeFromDefinition("node-2", "reply", { x: 440, y: 130 }),
    ],
    edges: [{ id: "edge-1", source: "node-1", sourceHandle: "next", target: "node-2", targetHandle: "input", animated: true, type: "smoothstep" }] as Edge[],
  };
}

function nodeFromDefinition(id: string, type: string, position: { x: number; y: number }): Node {
  const definition = definitions[type];
  return {
    id,
    type: "builder",
    position,
    data: { nodeType: type, title: definition.title, description: definition.description, category: definition.category, config: { ...definition.defaults } },
  };
}

function loadStored() {
  const fresh = createInitial();
  try {
    const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!stored) return fresh;
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return fresh;
    return { name: parsed.name || fresh.name, nodes: parsed.nodes, edges: parsed.edges };
  } catch {
    return fresh;
  }
}

function BuilderNodeView({ data, selected }: any) {
  const definition = definitions[data.nodeType];
  const Icon = icons[data.nodeType] ?? Braces;
  const firstKey = definition.fields[0]?.key;
  const preview = firstKey ? data.config?.[firstKey] : "";
  const outputTop = (index: number) => definition.outputs.length === 1 ? "50%" : `${102 + index * 19}px`;
  return (
    <div className={cn("builder-node", selected && "selected")} data-category={definition.category}>
      {definition.inputs.map((input) => <Handle key={input} id={input} type="target" position={Position.Left} className="builder-node-port" />)}
      <div className="builder-node-service">
        <span className={cn("builder-node-icon", definition.category)}><Icon className="size-4" /></span>
        <span className="builder-node-meta">
          <span className="builder-node-title-row"><strong>{data.title}</strong><span className="builder-node-live-dot" /></span>
          <small>{definition.group} · local service</small>
        </span>
      </div>
      <div className="builder-node-config">
        <span>{firstKey ?? "config"}</span>
        <strong>{preview ? String(preview) : "Not configured"}</strong>
      </div>
      {definition.outputs.length > 1 && (
        <div className="builder-node-outputs">
          {definition.outputs.map((output) => <span key={output}>{output}</span>)}
        </div>
      )}
      <div className="builder-node-footer"><span className="builder-node-status-dot" /><span>{selected ? "Selected" : "Ready"}</span><span>{definition.category}</span></div>
      {definition.outputs.map((output, index) => (
        <Handle key={output} id={output} type="source" position={Position.Right} className="builder-node-port" style={{ top: outputTop(index) }} />
      ))}
    </div>
  );
}

const nodeTypes = { builder: BuilderNodeView };

function FlowEditor() {
  const initial = useMemo(loadStored, []);
  const [flowName, setFlowName] = useState(initial.name);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [desktopCanvas, setDesktopCanvas] = useState(() => window.innerWidth >= 1024);
  const { screenToFlowPosition, fitView } = useReactFlow();

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktopCanvas(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    setEdges((current) => addEdge({ ...connection, animated: true, type: "smoothstep" }, current.filter((edge) => !(edge.target === connection.target && edge.targetHandle === connection.targetHandle) && !(edge.source === connection.source && edge.sourceHandle === connection.sourceHandle))));
  }, []);

  const addNode = useCallback((type: string, position?: { x: number; y: number }) => {
    const id = `node-${crypto.randomUUID()}`;
    setNodes((current) => {
      const pane = document.querySelector(".react-flow")?.getBoundingClientRect();
      const fallback = screenToFlowPosition({ x: (pane?.left ?? 0) + (pane?.width ?? window.innerWidth) / 2, y: (pane?.top ?? 0) + (pane?.height ?? window.innerHeight) / 2 });
      const rightEdge = current.length ? Math.max(...current.map((item) => item.position.x + 240), fallback.x - 120) : fallback.x - 120;
      const candidate = position ?? { x: rightEdge + 90, y: fallback.y - 55 };
      const node = nodeFromDefinition(id, type, candidate);
      return [...current.map((item) => ({ ...item, selected: false })), { ...node, selected: true }];
    });
    window.setTimeout(() => fitView({ nodes: [{ id }], padding: 0.5, maxZoom: 1, duration: 500 }), 50);
    toast.success(`${definitions[type].title} added`);
  }, [screenToFlowPosition, fitView]);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    const type = event.dataTransfer.getData("application/mini-interaction-node");
    if (!type || !definitions[type]) return;
    addNode(type, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  }, [addNode, screenToFlowPosition]);

  const selectedNode = nodes.find((node) => node.selected);
  const selectedDefinition = selectedNode ? definitions[(selectedNode.data as any).nodeType] : null;

  function updateSelected(key: string, value: string) {
    if (!selectedNode) return;
    setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, config: { ...(node.data as any).config, [key]: value } } } : node));
  }

  function deleteSelected() {
    if (!selectedNode) return;
    setNodes((current) => current.filter((node) => node.id !== selectedNode.id));
    setEdges((current) => current.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
    toast.success("Service deleted");
  }

  function saveFlow() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: flowName, nodes, edges }));
    toast.success("Flow saved locally");
  }

  function resetFlow() {
    if (!window.confirm("Reset this flow and discard the saved local copy?")) return;
    const fresh = createInitial();
    setFlowName(fresh.name);
    setNodes(fresh.nodes);
    setEdges(fresh.edges);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    window.setTimeout(() => fitView({ padding: 0.24, maxZoom: 1, duration: 500 }), 50);
    toast.success("Flow reset");
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Clipboard unavailable");
    }
  }

  function exportFlow() {
    const payload = JSON.stringify({ version: 2, name: flowName, nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${flowName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "mini-interaction-flow"}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success("Flow JSON downloaded");
  }

  const generated = useMemo(() => generateTypeScript(nodes, edges), [nodes, edges]);
  const grouped = useMemo(() => {
    const query = libraryQuery.trim().toLowerCase();
    const result = new Map<string, [string, Definition][]>();
    for (const entry of Object.entries(definitions)) {
      const [, definition] = entry;
      const haystack = `${definition.title} ${definition.description} ${definition.group}`.toLowerCase();
      if (query && !haystack.includes(query)) continue;
      result.set(definition.group, [...(result.get(definition.group) ?? []), entry]);
    }
    return [...result.entries()];
  }, [libraryQuery]);

  return (
    <div className="railway-builder flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      <header className="railway-topbar flex min-h-13 flex-wrap items-center justify-between gap-3 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm" className="railway-icon-button" aria-label="Back to documentation"><a href="#/docs/overview"><ArrowLeft className="size-4" /></a></Button>
          <img src="/assets/mini-interaction.svg" alt="" className="h-4 w-auto shrink-0 opacity-90" />
          <nav className="railway-breadcrumb" aria-label="Project">
            <span>mini-interactions</span>
            <ChevronRight className="size-3" />
            <span>production</span>
            <ChevronRight className="size-3" />
            <Input id="flow-name" name="flow-name" value={flowName} onChange={(event) => setFlowName(event.target.value)} className="railway-flow-name h-6 w-40 border-transparent bg-transparent px-0 text-xs font-semibold shadow-none focus-visible:ring-1" aria-label="Flow name" />
          </nav>
        </div>
        <nav className="railway-nav" aria-label="Builder views">
          <button type="button" className="active" onClick={() => fitView({ padding: 0.24, duration: 500 })}>Architecture</button>
          <button type="button" onClick={() => copyText(generated, "TypeScript copied")}>TypeScript</button>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="railway-status-badge hidden xl:inline-flex"><span className="railway-status-dot" /> Local prototype</Badge>
          <Button variant="outline" size="sm" onClick={resetFlow}><RotateCcw /> Reset</Button>
          <Button variant="outline" size="sm" onClick={saveFlow}><Save /> Save</Button>
          <Button variant="outline" size="sm" onClick={exportFlow}><Download /> Export</Button>
          <Button size="sm" className="railway-primary-action" onClick={() => copyText(generated, "TypeScript copied")}><ClipboardCopy /> <span className="hidden xl:inline">Copy TypeScript</span><span className="xl:hidden">Copy TS</span></Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[288px_minmax(0,1fr)_344px]">
        <aside className="railway-panel railway-library order-2 flex max-h-80 min-h-0 flex-col border-r lg:order-none lg:max-h-none">
          <div className="p-4 pb-3">
            <div className="mb-3 flex items-center justify-between"><span className="railway-panel-kicker">Create service</span><Badge variant="secondary" className="railway-count-badge">{Object.keys(definitions).length}</Badge></div>
            <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="service-search" name="service-search" value={libraryQuery} onChange={(event) => setLibraryQuery(event.target.value)} placeholder="Search services" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="railway-input pl-9 shadow-none" /></div>
          </div>
          <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
            {grouped.map(([group, items]) => (
              <div key={group} className="mb-5">
                <h2 className="railway-panel-kicker mb-2">{group}</h2>
                <div className="grid gap-2">
                  {items.map(([type, definition]) => {
                    const Icon = icons[type] ?? Braces;
                    return (
                      <button key={type} type="button" draggable onDragStart={(event) => event.dataTransfer.setData("application/mini-interaction-node", type)} onClick={() => addNode(type)} className="railway-library-item">
                        <span className={cn("builder-node-icon", definition.category)}><Icon className="size-4" /></span>
                        <span className="min-w-0"><strong className="block text-xs">{definition.title}</strong><small className="block truncate text-[10px] text-muted-foreground">{definition.description}</small></span>
                        <Plus className="ml-auto size-3.5 text-muted-foreground" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </ScrollArea>
        </aside>

        <main className="railway-canvas-shell order-first relative min-h-[360px] min-w-0 lg:order-none lg:min-h-[420px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
            isValidConnection={(connection) => connection.source !== connection.target}
            deleteKeyCode={["Backspace", "Delete"]}
            preventScrolling={desktopCanvas}
            panOnDrag={desktopCanvas}
            fitView
            proOptions={{ hideAttribution: false }}
          >
            <Background gap={24} size={1.2} color="rgba(255,255,255,.075)" />
            <Controls showInteractive={false} />
          </ReactFlow>
          <div className="railway-canvas-hint pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 px-4 py-2 text-xs sm:block">Drag services onto the canvas, connect outputs to inputs, then select a service to configure it.</div>
        </main>

        <aside className="railway-panel railway-inspector order-3 flex max-h-96 min-h-0 flex-col border-l lg:order-none lg:max-h-none">
          <div className="p-4 pb-3">
            <div className="railway-panel-kicker">Service details</div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">Inspector</h2>
          </div>
          <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
            {selectedNode && selectedDefinition ? (
              <div className="grid gap-4">
                <Card className="railway-node-summary py-3 shadow-none">
                  <CardContent className="flex items-center gap-3 px-3 py-0">
                    <span className={cn("builder-node-icon", selectedDefinition.category)}>{(() => { const Icon = icons[(selectedNode.data as any).nodeType] ?? Braces; return <Icon className="size-4" />; })()}</span>
                    <div className="min-w-0"><div className="flex items-center gap-2"><strong className="truncate text-sm">{selectedDefinition.title}</strong><span className="railway-configured-badge">Configured</span></div><p className="mt-0.5 text-xs text-muted-foreground">{selectedDefinition.description}</p></div>
                  </CardContent>
                </Card>
                {selectedDefinition.fields.map((field) => {
                  const value = String((selectedNode.data as any).config?.[field.key] ?? "");
                  return (
                    <div key={field.key} className="grid gap-2">
                      <Label htmlFor={`field-${field.key}`}>{field.label}</Label>
                      {field.type === "textarea" ? <Textarea id={`field-${field.key}`} value={value} placeholder={field.placeholder} onChange={(event) => updateSelected(field.key, event.target.value)} className="min-h-24" /> : field.type === "select" ? (
                        <Select value={value} onValueChange={(next) => updateSelected(field.key, next)}>
                          <SelectTrigger id={`field-${field.key}`}><SelectValue /></SelectTrigger>
                          <SelectContent>{field.options?.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
                        </Select>
                      ) : <Input id={`field-${field.key}`} value={value} placeholder={field.placeholder} onChange={(event) => updateSelected(field.key, event.target.value)} />}
                      {field.help && <p className="text-xs leading-relaxed text-muted-foreground">{field.help}</p>}
                    </div>
                  );
                })}
                <Button variant="destructive" size="sm" onClick={deleteSelected}><Trash2 /> Delete service</Button>
              </div>
            ) : (
              <div className="railway-empty-state grid place-items-center rounded-lg border border-dashed py-16 text-center">
                <div className="w-full min-w-0 px-4"><MousePointerClick className="mx-auto mb-4 block size-7" /><strong className="block text-sm">Select a service</strong><p className="mt-1 text-xs text-muted-foreground">Configuration and status appear here.</p></div>
              </div>
            )}
            <Separator className="my-5" />
            <Card className="railway-code-card py-3 shadow-none">
              <CardHeader className="px-3 py-0"><CardTitle className="flex items-center justify-between text-sm">Generated TypeScript<span className="railway-configured-badge">Live</span></CardTitle></CardHeader>
              <CardContent className="px-3 pb-0"><pre className="railway-code-preview max-h-64 w-full max-w-full overflow-auto whitespace-pre-wrap break-words rounded-md p-3 text-[10px] leading-relaxed">{generated}</pre></CardContent>
            </Card>
          </ScrollArea>
        </aside>
      </div>
    </div>
  );
}

function generateTypeScript(nodes: Node[], edges: Edge[]) {
  const startNode = nodes.find((node) => (node.data as any).nodeType === "slash-command") ?? nodes.find((node) => (node.data as any).nodeType === "button");
  if (!startNode) return "// Add a Slash Command or Button trigger to generate TypeScript.";
  const startType = (startNode.data as any).nodeType;
  const trigger = (startNode.data as any).config ?? {};
  const body: string[] = [];

  const edgeFrom = (nodeId: string, handles: string[]) => edges.find((edge) => edge.source === nodeId && handles.includes(edge.sourceHandle ?? "next"));
  const emitChain = (nodeId: string | undefined, depth: number, inherited: Set<string>) => {
    const path = new Set(inherited);
    let current = nodes.find((node) => node.id === nodeId);
    while (current && !path.has(current.id)) {
      path.add(current.id);
      const type = (current.data as any).nodeType;
      const config = (current.data as any).config ?? {};
      const pad = "    ".repeat(depth);
      if (type === "reply") {
        body.push(`${pad}return interaction.reply({`, `${pad}  content: ${JSON.stringify(config.content || "Hello!")},`);
        if (config.visibility === "ephemeral") body.push(`${pad}  flags: MessageFlags.Ephemeral,`);
        body.push(`${pad}});`);
        return;
      }
      if (type === "set-variable") body.push(`${pad}const ${camel(config.name || "value")} = ${JSON.stringify(config.value || "")};`);
      if (type === "database-get") body.push(`${pad}const storedValue = await database.get(${JSON.stringify(config.key || "key")});`);
      if (type === "http-request") body.push(`${pad}const response = await fetch(${JSON.stringify(config.url || "https://api.example.com")}, { method: ${JSON.stringify(config.method || "GET")} });`);
      if (type === "condition") {
        const trueEdge = edgeFrom(current.id, ["true"]);
        const falseEdge = edgeFrom(current.id, ["false"]);
        body.push(`${pad}if (${expressionCode(config.expression || "true")}) {`);
        emitChain(trueEdge?.target, depth + 1, path);
        body.push(`${pad}} else {`);
        emitChain(falseEdge?.target, depth + 1, path);
        body.push(`${pad}}`);
        return;
      }
      current = nodes.find((node) => node.id === edgeFrom(current!.id, ["next", ""])?.target);
    }
  };
  emitChain(edgeFrom(startNode.id, ["next", ""])?.target, 1, new Set([startNode.id]));
  if (!body.some((line) => line.includes("return interaction.reply"))) body.push('    return interaction.reply({ content: "Configure this generated flow before production use." });');

  if (startType === "button") {
    return [
      'import { MessageFlags } from "@minesa-org/mini-interaction";',
      'import type { ComponentHandler } from "@minesa-org/mini-interaction";',
      "",
      "export const generatedButton = {",
      `  customId: ${JSON.stringify(trigger.customId || "generated_button")},`,
      "",
      "  handler: (async (interaction) => {",
      ...body,
      "  }) satisfies ComponentHandler,",
      "};",
    ].join("\n");
  }

  return [
    'import { CommandBuilder, MessageFlags } from "@minesa-org/mini-interaction";',
    'import type { SlashCommandHandler } from "@minesa-org/mini-interaction";',
    "",
    `export const ${camel(trigger.name || "generated")}Command = {`,
    "  data: new CommandBuilder()",
    `    .setName(${JSON.stringify(trigger.name || "generated")})`,
    `    .setDescription(${JSON.stringify(trigger.description || "Generated command")}),`,
    "",
    "  handler: (async (interaction) => {",
    ...body,
    "  }) satisfies SlashCommandHandler,",
    "};",
  ].join("\n");
}

function expressionCode(value: string) {
  return value.replace(/{{\s*(.*?)\s*}}/g, "$1") || "true";
}

function camel(value: string) {
  const result = value.replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase()).replace(/^[A-Z]/, (char) => char.toLowerCase());
  return /^[a-zA-Z_$]/.test(result) ? result : "generated";
}

export default function BuilderPage() {
  return <ReactFlowProvider><FlowEditor /></ReactFlowProvider>;
}
