import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
const configuredCorsOrigins = new Set(
  [
    process.env.PUBLIC_APP_URL,
    ...(process.env.CORS_ORIGINS ?? "").split(","),
  ]
    .filter((origin): origin is string => Boolean(origin?.trim()))
    .map((origin) => origin.trim().replace(/\/+$/, "")),
);

app.use(
  cors({
    credentials: true,
    origin: (origin: string | undefined, callback) => {
      const isDevelopment = process.env.NODE_ENV !== "production";
      const normalizedOrigin = origin?.replace(/\/+$/, "") ?? "";
      const isAllowed =
        !origin ||
        (isDevelopment && configuredCorsOrigins.size === 0) ||
        configuredCorsOrigins.has(normalizedOrigin);
      callback(null, isAllowed);
    },
    allowedHeaders: ["Content-Type", "Accept", "Authorization"],
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(getClerkProxyHost(req) ?? "", process.env.CLERK_PUBLISHABLE_KEY),
  })),
);

app.use("/api", router);

export default app;
