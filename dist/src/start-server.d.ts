/**
 * `startServer(app, { hot })` — the server entry of a Dot app on TanStack Start.
 *
 * Per request it serves a built client file when one matches, otherwise it
 * gets the started app (or answers 503), builds the typed request context
 * and calls Start's handler with it:
 *
 * ```ts
 * // start/src/server.ts
 * export const server = startServer(app, { hot: import.meta.hot, owner: import.meta.url });
 * export default createServerEntry(server);
 *
 * declare module '@tanstack/react-start' {
 *   interface Register {
 *     server: { requestContext: RequestContextOf<typeof app> };
 *   }
 * }
 * ```
 *
 * The app's runtime is `createAppRuntime` from `@arki/dot/runtime`: one
 * started app per process, and a hot update disposes the old app before the
 * new one starts.
 */
import type { DotAppLifecycle, UnitPhases, ServiceRecord } from '@arki/dot';
import type { Failure } from '@arki/failure';
import { createAppRuntime } from '@arki/dot/runtime';
import type { DevTrace } from './dev-trace.js';
import type { StartRequestContext, WithStart } from './request-context.js';
export { withForwardedProto } from './forwarded-proto.js';
export { devTrace, type DevTrace, type DevTraceOptions } from './dev-trace.js';
export type { DevTraceRecord, DevTraceRequest } from './dev-report.js';
/** Start's request handler, as `startServer` calls it. */
export type StartHandler<Context> = (request: Request, options: {
    readonly context: Context;
}) => Response | Promise<Response>;
/** The options `createAppRuntime` accepts; `hot` and `eager` pass through unchanged. */
type RuntimeOptions = NonNullable<Parameters<typeof createAppRuntime>[1]>;
/**
 * Options of {@link startServer}.
 *
 * @example
 * startServer(app, { hot: import.meta.hot, owner: import.meta.url, eager: env.NODE_ENV === 'production', client: new URL('../client/', import.meta.url) });
 */
export type StartServerOptions<Context> = {
    /** `import.meta.hot`: dispose the old app before a hot update starts the new one. */
    readonly hot?: RuntimeOptions['hot'];
    /**
     * The server entry's `import.meta.url` (`createAppRuntime`'s `owner`). A re-run of the entry
     * disposes the old app before the new one starts, even when the dev server calls no
     * `hot.dispose` (Nitro's dev worker does not).
     */
    readonly owner?: RuntimeOptions['owner'];
    /**
     * Boot the app when the server is created, not on the first request
     * (`createAppRuntime`'s `eager`). Pass `env.NODE_ENV === 'production'`: a
     * production server pays no boot on its first request and shows a boot
     * failure at process start. Leave it off in dev, where Vite re-runs the module.
     */
    readonly eager?: RuntimeOptions['eager'];
    /** Start's handler. Defaults to `createStartHandler(defaultStreamHandler)`. */
    readonly handler?: StartHandler<Context>;
    /**
     * The built client directory (Vite's `dist/client/`), as a URL ending in `/`.
     * Defaults to `../client/` next to the running server script (`dist/server/server.js`).
     */
    readonly client?: URL;
    /**
     * Development diagnostics, from `devTrace()` (the same object the app adds to
     * `configure()` as a channel). With it, each request runs in a log context
     * carrying `requestId` and answers with an `x-request-id` header; a boot
     * failure answers with its full cause chain, fix hint and server log (an HTML
     * page for a browser, JSON otherwise); and `GET /__arki/trace` lists recent
     * requests with their log records (`/__arki/trace/<requestId>` for one).
     * Refused when `NODE_ENV` is `production`: it shows causes and log lines.
     */
    readonly trace?: DevTrace | undefined;
};
/** What `createServerEntry` takes. */
export type StartServer = {
    readonly fetch: (request: Request) => Promise<Response>;
};
/** A Dot app with the `tanstackStart()` entrypoint, as `startServer` serves it. */
type StartApp<Services extends ServiceRecord, Rpc, Session> = DotAppLifecycle<WithStart<Services, Rpc, Session>, Failure, Failure, UnitPhases>;
/**
 * The server entry of a Dot app on TanStack Start. Pass the result to
 * `createServerEntry`.
 *
 * Per request: a built client file under the `client` directory is served
 * directly (immutable cache under `/assets/`, one hour elsewhere, 404 for
 * `%2F` probes). Otherwise the started app is fetched; a boot failure is
 * logged and answered 503 without its cause (in full with `trace`, see
 * {@link StartServerOptions.trace}). The request context
 * (`services`, `rpc`, `session`, `requestId`, `signal`) then goes to Start
 * as `handler(request, { context })`. Its type is `RequestContextOf<typeof app>`.
 *
 * `app` may also be a function that returns the app. It runs once, at boot (the first request, or
 * at once with `eager`), never when the module loads. Use it when building the app reads the env,
 * for example to pick its entrypoints: `vite build` loads the server entry without the app's env.
 * A throw from it is a boot failure: logged, and answered 503.
 *
 * @example
 * export const server = startServer(app, { hot: import.meta.hot, owner: import.meta.url });
 * export default createServerEntry(server);
 *
 * @example
 * // The entrypoints depend on the env, so the app is built at boot.
 * export const server = startServer(() => (env.ROLE === 'all' ? withWorker : webOnly), { owner: import.meta.url });
 */
export declare function startServer<Services extends ServiceRecord, Rpc, Session>(app: StartApp<Services, Rpc, Session>, options?: StartServerOptions<StartRequestContext<WithStart<Services, Rpc, Session>, Rpc, Session>>): StartServer;
export declare function startServer<Services extends ServiceRecord, Rpc, Session>(build: () => StartApp<Services, Rpc, Session>, options?: StartServerOptions<StartRequestContext<WithStart<Services, Rpc, Session>, Rpc, Session>>): StartServer;
//# sourceMappingURL=start-server.d.ts.map