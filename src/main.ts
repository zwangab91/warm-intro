import { start } from "./app.ts";

type Hot = { ready?: (f: (data: unknown) => void) => void; data?: unknown };
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
const boot = (data: unknown) => start((data ?? {}) as Parameters<typeof start>[0]);
if (hot?.ready) hot.ready(boot);
else boot(hot?.data ?? {});
