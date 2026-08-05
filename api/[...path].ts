type VercelRequest = {
  method?: string;
  url?: string;
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array>;
};

type VercelResponse = {
  statusCode: number;
  setHeader(name: string, value: string | string[]): void;
  end(body?: string | Uint8Array): void;
};

const hopByHopHeaders = new Set([
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
]);
const clerkProxyPath = "__clerk";
const clerkFrontendApi = "https://frontend-api.clerk.dev";

function getServerEnv(name: string): string {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  return runtime.process?.env?.[name]?.trim() ?? "";
}

function concatBytes(chunks: Uint8Array[]): ArrayBuffer | undefined {
  if (chunks.length === 0) return undefined;
  const length = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  const result = new ArrayBuffer(length);
  const view = new Uint8Array(result);
  let offset = 0;
  for (const chunk of chunks) {
    view.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

async function readBody(request: VercelRequest): Promise<ArrayBuffer | undefined> {
  if (!request[Symbol.asyncIterator]) return undefined;

  const chunks: Uint8Array[] = [];
  for await (const chunk of request as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }
  return concatBytes(chunks);
}

function getPath(request: VercelRequest): string {
  const rawPath = request.query.path;
  const segments = Array.isArray(rawPath) ? rawPath : rawPath ? [rawPath] : [];
  return segments.map((segment) => encodeURIComponent(segment)).join("/");
}

function getPathSegments(request: VercelRequest): string[] {
  const rawPath = request.query.path;
  return (Array.isArray(rawPath) ? rawPath : rawPath ? [rawPath] : []).filter(
    (segment): segment is string => typeof segment === "string" && segment.length > 0,
  );
}

function getRequestOrigin(request: VercelRequest): string {
  const forwardedProto = request.headers["x-forwarded-proto"];
  const forwardedHost = request.headers["x-forwarded-host"];
  const protocol = (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto)?.split(",")[0]?.trim() || "https";
  const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost)?.split(",")[0]?.trim()
    || (Array.isArray(request.headers.host) ? request.headers.host[0] : request.headers.host)
    || "";
  return `${protocol}://${host}`;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const pathSegments = getPathSegments(request);
  const isClerkProxyRequest = pathSegments[0] === clerkProxyPath;
  const apiOrigin = (getServerEnv("API_ORIGIN") || getServerEnv("VITE_API_URL")).replace(/\/+$/, "");
  if (!isClerkProxyRequest && !apiOrigin) {
    response.statusCode = 500;
    response.setHeader("content-type", "application/json; charset=utf-8");
    response.end(JSON.stringify({ error: "API_ORIGIN is not configured." }));
    return;
  }

  const target = isClerkProxyRequest
    ? new URL(`/${pathSegments.slice(1).map((segment) => encodeURIComponent(segment)).join("/")}`, clerkFrontendApi)
    : new URL(`/api/${getPath(request)}`, apiOrigin);
  const requestUrl = new URL(request.url ?? "/", "https://vercel.internal");
  target.search = requestUrl.search;

  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined || hopByHopHeaders.has(name.toLowerCase())) continue;
    headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }
  if (isClerkProxyRequest) {
    const clerkSecretKey = getServerEnv("CLERK_SECRET_KEY");
    if (!clerkSecretKey) {
      response.statusCode = 500;
      response.setHeader("content-type", "application/json; charset=utf-8");
      response.end(JSON.stringify({ error: "CLERK_SECRET_KEY is not configured." }));
      return;
    }
    headers.set("clerk-proxy-url", `${getRequestOrigin(request)}/api/__clerk`);
    headers.set("clerk-secret-key", clerkSecretKey);
  }

  const method = (request.method ?? "GET").toUpperCase();
  const body = method === "GET" || method === "HEAD" ? undefined : await readBody(request);
  const upstream = await fetch(target, {
    method,
    headers,
    body,
    redirect: "manual",
  });

  response.statusCode = upstream.status;
  upstream.headers.forEach((value, name) => {
    if (!hopByHopHeaders.has(name.toLowerCase()) && name.toLowerCase() !== "set-cookie") {
      response.setHeader(name, value);
    }
  });

  const getSetCookie = (upstream.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  if (getSetCookie) {
    const cookies = getSetCookie.call(upstream.headers);
    if (cookies.length > 0) response.setHeader("set-cookie", cookies);
  } else {
    const cookie = upstream.headers.get("set-cookie");
    if (cookie) response.setHeader("set-cookie", cookie);
  }

  response.end(new Uint8Array(await upstream.arrayBuffer()));
}

export const config = {
  api: {
    bodyParser: false,
  },
};