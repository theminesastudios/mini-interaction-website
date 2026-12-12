type NodeHeaders = Record<string, string | string[] | undefined>;

type NodeRequestLike = {
  method?: string;
  url?: string;
  headers?: NodeHeaders;
  on?(event: "data" | "end" | "error", listener: (chunk?: unknown) => void): void;
};

type NodeResponseLike = {
  status(status: number): void;
  setHeader(name: string, value: string): void;
  send(body: string): void;
  end?(): void;
};

async function readBody(request: NodeRequestLike): Promise<string | undefined> {
  if (!request.on) return undefined;
  return new Promise((resolve, reject) => {
    let body = "";
    request.on?.("data", (chunk) => {
      body += typeof chunk === "string" ? chunk : Buffer.from(chunk as Uint8Array).toString("utf8");
    });
    request.on?.("end", () => resolve(body || undefined));
    request.on?.("error", () => reject(new Error("Failed to read request body")));
  });
}

export function adaptWebHandler(handler: (request: Request) => Promise<Response>) {
  return async function nodeHandler(request: NodeRequestLike, response: NodeResponseLike): Promise<void> {
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers ?? {})) {
      if (Array.isArray(value)) headers.set(name, value.join(","));
      else if (value) headers.set(name, value);
    }
    const host = headers.get("host") ?? "localhost";
    const body = await readBody(request);
    const webRequest = new Request(`https://${host}${request.url ?? "/"}`, {
      method: request.method ?? "GET",
      headers,
      body: body && !["GET", "HEAD"].includes(request.method ?? "GET") ? body : undefined,
    });

    try {
      const webResponse = await handler(webRequest);
      response.status(webResponse.status);
      webResponse.headers.forEach((value, name) => response.setHeader(name, value));
      response.send(await webResponse.text());
    } catch {
      response.status(500);
      response.setHeader("content-type", "application/json");
      response.send(JSON.stringify({ error: "Internal server error" }));
    }
  };
}
