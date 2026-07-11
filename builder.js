const STORAGE_KEY = "mini-interactions-flow-v1";

const definitions = {
	"slash-command": {
		group: "Triggers",
		category: "trigger",
		icon: "/",
		title: "Slash Command",
		description: "Starts when a slash command is used.",
		inputs: [],
		outputs: [{ id: "next", label: "next" }],
		fields: [
			{ key: "name", label: "Command name", type: "text", placeholder: "hello" },
			{ key: "description", label: "Description", type: "text", placeholder: "Say hello" },
		],
		defaults: { name: "hello", description: "Say hello" },
	},
	button: {
		group: "Triggers",
		category: "trigger",
		icon: "B",
		title: "Button",
		description: "Starts when a message button is pressed.",
		inputs: [],
		outputs: [{ id: "next", label: "next" }],
		fields: [{ key: "customId", label: "Custom ID", type: "text", placeholder: "confirm" }],
		defaults: { customId: "confirm" },
	},
	condition: {
		group: "Logic",
		category: "logic",
		icon: "?",
		title: "Condition",
		description: "Routes execution using a boolean expression.",
		inputs: [{ id: "input", label: "in" }],
		outputs: [
			{ id: "true", label: "true" },
			{ id: "false", label: "false" },
		],
		fields: [
			{
				key: "expression",
				label: "Expression",
				type: "textarea",
				placeholder: "{{ interaction.user.bot }} === false",
				help: "Expressions are stored as configuration only in this prototype.",
			},
		],
		defaults: { expression: "{{ interaction.user.bot }} === false" },
	},
	reply: {
		group: "Discord",
		category: "discord",
		icon: "R",
		title: "Reply",
		description: "Responds to the current interaction.",
		inputs: [{ id: "input", label: "in" }],
		outputs: [],
		fields: [
			{ key: "content", label: "Message", type: "textarea", placeholder: "Hello!" },
			{
				key: "visibility",
				label: "Visibility",
				type: "select",
				options: [
					{ value: "public", label: "Public" },
					{ value: "ephemeral", label: "Ephemeral" },
				],
			},
		],
		defaults: { content: "Hello from Mini Interactions!", visibility: "public" },
	},
	"http-request": {
		group: "Actions",
		category: "discord",
		icon: "H",
		title: "HTTP Request",
		description: "Calls an external HTTP endpoint.",
		inputs: [{ id: "input", label: "in" }],
		outputs: [{ id: "next", label: "next" }],
		fields: [
			{ key: "url", label: "URL", type: "text", placeholder: "https://api.example.com" },
			{
				key: "method",
				label: "Method",
				type: "select",
				options: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({ value, label: value })),
			},
		],
		defaults: { url: "https://api.example.com", method: "GET" },
	},
	"set-variable": {
		group: "Data",
		category: "data",
		icon: "V",
		title: "Set Variable",
		description: "Stores a value for later nodes.",
		inputs: [{ id: "input", label: "in" }],
		outputs: [{ id: "next", label: "next" }],
		fields: [
			{ key: "name", label: "Variable name", type: "text", placeholder: "username" },
			{ key: "value", label: "Value", type: "text", placeholder: "{{ interaction.user.username }}" },
		],
		defaults: { name: "username", value: "{{ interaction.user.username }}" },
	},
	"database-get": {
		group: "Data",
		category: "data",
		icon: "D",
		title: "Database Get",
		description: "Reads a value from the configured database.",
		inputs: [{ id: "input", label: "in" }],
		outputs: [{ id: "next", label: "next" }],
		fields: [{ key: "key", label: "Key", type: "text", placeholder: "user:{{ interaction.user.id }}" }],
		defaults: { key: "user:{{ interaction.user.id }}" },
	},
};

const initialFlow = {
	name: "Hello command",
	nodes: [
		{
			id: "node-1",
			type: "slash-command",
			x: 220,
			y: 240,
			data: { name: "hello", description: "Say hello" },
		},
		{
			id: "node-2",
			type: "reply",
			x: 540,
			y: 240,
			data: { content: "Hello from Mini Interactions!", visibility: "public" },
		},
	],
	edges: [
		{
			id: "edge-1",
			from: { nodeId: "node-1", portId: "next" },
			to: { nodeId: "node-2", portId: "input" },
		},
	],
};

const state = loadFlow();
let selectedNodeId = null;
let pendingConnection = null;
let dragState = null;
let toastTimer = null;

const elements = {
	library: document.getElementById("node-library"),
	search: document.getElementById("node-search"),
	nodeLayer: document.getElementById("node-layer"),
	edgeLayer: document.getElementById("edge-layer"),
	viewport: document.getElementById("canvas-viewport"),
	world: document.getElementById("canvas-world"),
	inspectorEmpty: document.getElementById("inspector-empty"),
	inspectorForm: document.getElementById("inspector-form"),
	inspectorPanel: document.querySelector(".inspector"),
	nodeCount: document.getElementById("node-count"),
	flowName: document.getElementById("flow-name"),
	deleteNode: document.getElementById("delete-node"),
	canvasHint: document.getElementById("canvas-hint"),
	toast: document.getElementById("toast"),
};

renderLibrary();
render();
requestAnimationFrame(() => centerFlow(false));

window.addEventListener("resize", renderEdges);
elements.viewport.addEventListener("scroll", renderEdges, { passive: true });
elements.search.addEventListener("input", () => renderLibrary(elements.search.value));

document.getElementById("save-flow").addEventListener("click", () => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	showToast("Flow saved locally");
});

document.getElementById("reset-flow").addEventListener("click", () => {
	if (!window.confirm("Reset this flow to the starter example?")) return;
	Object.assign(state, structuredClone(initialFlow));
	selectedNodeId = null;
	pendingConnection = null;
	localStorage.removeItem(STORAGE_KEY);
	render();
	requestAnimationFrame(() => centerFlow());
	showToast("Flow reset");
});

document.getElementById("export-flow").addEventListener("click", async () => {
	const payload = JSON.stringify({ version: 1, name: state.name, nodes: state.nodes, edges: state.edges }, null, 2);
	try {
		await navigator.clipboard.writeText(payload);
		showToast("Flow JSON copied");
	} catch {
		const blob = new Blob([payload], { type: "application/json" });
		const link = document.createElement("a");
		link.href = URL.createObjectURL(blob);
		link.download = "mini-interactions-flow.json";
		link.click();
		URL.revokeObjectURL(link.href);
		showToast("Flow JSON downloaded");
	}
});

document.getElementById("center-flow").addEventListener("click", () => centerFlow());
elements.deleteNode.addEventListener("click", deleteSelectedNode);

function loadFlow() {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (!stored) return structuredClone(initialFlow);
		const parsed = JSON.parse(stored);
		if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return structuredClone(initialFlow);
		return parsed;
	} catch {
		return structuredClone(initialFlow);
	}
}

function renderLibrary(filter = "") {
	const query = filter.trim().toLowerCase();
	const groups = new Map();
	for (const [type, definition] of Object.entries(definitions)) {
		const text = `${definition.title} ${definition.description} ${definition.group}`.toLowerCase();
		if (query && !text.includes(query)) continue;
		if (!groups.has(definition.group)) groups.set(definition.group, []);
		groups.get(definition.group).push([type, definition]);
	}

	elements.library.replaceChildren();
	for (const [group, items] of groups) {
		const section = document.createElement("section");
		section.className = "node-group";
		section.innerHTML = `<h3>${escapeHtml(group)}</h3>`;
		for (const [type, definition] of items) {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "library-node";
			button.innerHTML = `<span class="node-icon ${definition.category}">${definition.icon}</span><span><strong>${escapeHtml(definition.title)}</strong><small>${escapeHtml(definition.description)}</small></span>`;
			button.addEventListener("click", () => addNode(type));
			section.append(button);
		}
		elements.library.append(section);
	}
}

function render() {
	elements.nodeLayer.replaceChildren();
	elements.nodeCount.textContent = String(state.nodes.length);
	elements.flowName.textContent = state.name;
	elements.deleteNode.disabled = !selectedNodeId;
	for (const node of state.nodes) elements.nodeLayer.append(createNodeElement(node));
	renderInspector();
	requestAnimationFrame(renderEdges);
}

function createNodeElement(node) {
	const definition = definitions[node.type];
	const element = document.createElement("article");
	element.className = `flow-node${node.id === selectedNodeId ? " selected" : ""}`;
	element.dataset.nodeId = node.id;
	element.style.left = `${node.x}px`;
	element.style.top = `${node.y}px`;
	const input = definition.inputs[0];

	element.innerHTML = `
		<div class="node-header">
			<span class="node-icon ${definition.category}">${definition.icon}</span>
			<span class="node-title"><strong>${escapeHtml(definition.title)}</strong><small>${escapeHtml(definition.group)}</small></span>
		</div>
		<div class="node-body">${escapeHtml(definition.description)}<code>${escapeHtml(getNodeSummary(node))}</code></div>
		<div class="port-row">
			${input ? `<span class="port-wrap"><button class="port input" type="button" data-kind="input" data-port-id="${input.id}"></button>${input.label}</span>` : "<span></span>"}
			<div class="port-stack">${definition.outputs.map((output) => `<span class="port-wrap output"><button class="port output${isPendingPort(node.id, output.id) ? " active" : ""}" type="button" data-kind="output" data-port-id="${output.id}"></button>${output.label}</span>`).join("")}</div>
		</div>`;

	element.addEventListener("pointerdown", (event) => {
		if (!event.target.closest(".port")) selectNode(node.id);
	});
	element.querySelector(".node-header").addEventListener("pointerdown", (event) => beginDrag(event, node, element));
	for (const port of element.querySelectorAll(".port")) {
		port.addEventListener("click", (event) => {
			event.stopPropagation();
			handlePortClick(node.id, port.dataset.kind, port.dataset.portId);
		});
	}
	return element;
}

function beginDrag(event, node, element) {
	if (event.button !== 0) return;
	event.preventDefault();
	event.stopPropagation();
	selectedNodeId = node.id;
	elements.deleteNode.disabled = false;
	elements.inspectorPanel.classList.add("open");
	for (const candidate of elements.nodeLayer.querySelectorAll(".flow-node")) {
		candidate.classList.toggle("selected", candidate.dataset.nodeId === node.id);
	}
	renderInspector();
	try { element.setPointerCapture(event.pointerId); } catch {}
	dragState = {
		node,
		element,
		pointerId: event.pointerId,
		startX: event.clientX,
		startY: event.clientY,
		nodeX: node.x,
		nodeY: node.y,
	};
	window.addEventListener("pointermove", dragNode);
	window.addEventListener("pointerup", endDrag, { once: true });
}

function dragNode(event) {
	if (!dragState || event.pointerId !== dragState.pointerId) return;
	dragState.node.x = clamp(dragState.nodeX + event.clientX - dragState.startX, 20, 1960);
	dragState.node.y = clamp(dragState.nodeY + event.clientY - dragState.startY, 20, 1240);
	dragState.element.style.left = `${dragState.node.x}px`;
	dragState.element.style.top = `${dragState.node.y}px`;
	renderEdges();
}

function endDrag() {
	dragState = null;
	window.removeEventListener("pointermove", dragNode);
}

function handlePortClick(nodeId, kind, portId) {
	if (kind === "output") {
		pendingConnection = { nodeId, portId };
		elements.canvasHint.textContent = "Now select an input port.";
		render();
		return;
	}
	if (!pendingConnection) return showToast("Select an output port first");
	if (pendingConnection.nodeId === nodeId) return showToast("A node cannot connect to itself");
	const duplicate = state.edges.some((edge) => edge.from.nodeId === pendingConnection.nodeId && edge.from.portId === pendingConnection.portId && edge.to.nodeId === nodeId && edge.to.portId === portId);
	if (!duplicate) {
		state.edges.push({ id: createId("edge"), from: { ...pendingConnection }, to: { nodeId, portId } });
	}
	pendingConnection = null;
	elements.canvasHint.textContent = "Select an output port, then an input port.";
	render();
}

function renderEdges() {
	elements.edgeLayer.replaceChildren();
	const worldRect = elements.world.getBoundingClientRect();
	for (const edge of state.edges) {
		const from = findPort(edge.from.nodeId, "output", edge.from.portId);
		const to = findPort(edge.to.nodeId, "input", edge.to.portId);
		if (!from || !to) continue;
		const a = from.getBoundingClientRect();
		const b = to.getBoundingClientRect();
		const start = { x: a.left + a.width / 2 - worldRect.left, y: a.top + a.height / 2 - worldRect.top };
		const end = { x: b.left + b.width / 2 - worldRect.left, y: b.top + b.height / 2 - worldRect.top };
		const distance = Math.max(80, Math.abs(end.x - start.x) * 0.48);
		const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
		path.setAttribute("class", "flow-edge");
		path.setAttribute("d", `M ${start.x} ${start.y} C ${start.x + distance} ${start.y}, ${end.x - distance} ${end.y}, ${end.x} ${end.y}`);
		elements.edgeLayer.append(path);
	}
}

function findPort(nodeId, kind, portId) {
	return elements.nodeLayer.querySelector(`[data-node-id="${CSS.escape(nodeId)}"] .port.${kind}[data-port-id="${CSS.escape(portId)}"]`);
}

function addNode(type) {
	const definition = definitions[type];
	const offset = state.nodes.length * 18;
	const node = {
		id: createId("node"),
		type,
		x: clamp(elements.viewport.scrollLeft + elements.viewport.clientWidth / 2 - 109 + (offset % 120), 20, 1960),
		y: clamp(elements.viewport.scrollTop + elements.viewport.clientHeight / 2 - 80 + (offset % 90), 20, 1240),
		data: structuredClone(definition.defaults),
	};
	state.nodes.push(node);
	selectedNodeId = node.id;
	render();
	showToast(`${definition.title} added`);
}

function selectNode(nodeId) {
	selectedNodeId = nodeId;
	elements.inspectorPanel.classList.add("open");
	render();
}

function renderInspector() {
	const node = state.nodes.find((candidate) => candidate.id === selectedNodeId);
	if (!node) {
		elements.inspectorEmpty.hidden = false;
		elements.inspectorForm.hidden = true;
		elements.inspectorForm.replaceChildren();
		return;
	}
	const definition = definitions[node.type];
	elements.inspectorEmpty.hidden = true;
	elements.inspectorForm.hidden = false;
	elements.inspectorForm.replaceChildren();

	const card = document.createElement("div");
	card.className = "inspector-type";
	card.innerHTML = `<span class="node-icon ${definition.category}">${definition.icon}</span><span><strong>${escapeHtml(definition.title)}</strong><small>${escapeHtml(definition.description)}</small></span>`;
	elements.inspectorForm.append(card);

	for (const field of definition.fields) {
		const wrapper = document.createElement("div");
		wrapper.className = "field";
		const label = document.createElement("label");
		const inputId = `field-${node.id}-${field.key}`;
		label.htmlFor = inputId;
		label.textContent = field.label;
		wrapper.append(label);

		let input;
		if (field.type === "textarea") input = document.createElement("textarea");
		else if (field.type === "select") {
			input = document.createElement("select");
			for (const option of field.options) {
				const item = document.createElement("option");
				item.value = option.value;
				item.textContent = option.label;
				input.append(item);
			}
		} else {
			input = document.createElement("input");
			input.type = field.type;
		}
		input.id = inputId;
		input.value = node.data[field.key] ?? "";
		if (field.placeholder) input.placeholder = field.placeholder;
		input.addEventListener("input", () => {
			node.data[field.key] = input.value;
			const summary = elements.nodeLayer.querySelector(`[data-node-id="${CSS.escape(node.id)}"] code`);
			if (summary) summary.textContent = getNodeSummary(node);
		});
		wrapper.append(input);
		if (field.help) {
			const help = document.createElement("small");
			help.textContent = field.help;
			wrapper.append(help);
		}
		elements.inspectorForm.append(wrapper);
	}
}

function deleteSelectedNode() {
	if (!selectedNodeId) return;
	state.nodes = state.nodes.filter((node) => node.id !== selectedNodeId);
	state.edges = state.edges.filter((edge) => edge.from.nodeId !== selectedNodeId && edge.to.nodeId !== selectedNodeId);
	selectedNodeId = null;
	pendingConnection = null;
	render();
	showToast("Node deleted");
}

function centerFlow(smooth = true) {
	if (!state.nodes.length) return;
	const minX = Math.min(...state.nodes.map((node) => node.x));
	const maxX = Math.max(...state.nodes.map((node) => node.x + 218));
	const minY = Math.min(...state.nodes.map((node) => node.y));
	const maxY = Math.max(...state.nodes.map((node) => node.y + 170));
	elements.viewport.scrollTo({
		left: Math.max(0, (minX + maxX) / 2 - elements.viewport.clientWidth / 2),
		top: Math.max(0, (minY + maxY) / 2 - elements.viewport.clientHeight / 2),
		behavior: smooth ? "smooth" : "auto",
	});
}

function getNodeSummary(node) {
	switch (node.type) {
		case "slash-command": return `/${node.data.name || "command"}`;
		case "button": return node.data.customId || "custom-id";
		case "condition": return node.data.expression || "expression";
		case "reply": return node.data.content || "Empty message";
		case "http-request": return `${node.data.method || "GET"} ${node.data.url || "URL"}`;
		case "set-variable": return `${node.data.name || "variable"} = ${node.data.value || "value"}`;
		case "database-get": return node.data.key || "database key";
		default: return "";
	}
}

function isPendingPort(nodeId, portId) {
	return pendingConnection?.nodeId === nodeId && pendingConnection?.portId === portId;
}

function createId(prefix) {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}

function showToast(message) {
	window.clearTimeout(toastTimer);
	elements.toast.textContent = message;
	elements.toast.classList.add("visible");
	toastTimer = window.setTimeout(() => elements.toast.classList.remove("visible"), 1800);
}

function escapeHtml(value) {
	return String(value)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#039;");
}
