import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';
import { createAppRuntime } from '@arki/dot/runtime';
import { invariant, isFailure } from '@arki/failure';
import { getLogger, serializeFailure, withContext } from '@arki/log';
import { renderDevErrorPage } from './dev-page.js';
import { DEV_TRACE_PATH, formatAgentReport, rootCause } from './dev-report.js';
import { finishRequest, traceRequest } from './dev-trace.js';
import { ApplicationUnavailable, failureResponse, thrownResponse } from './failures.js';
export { withForwardedProto } from './forwarded-proto.js';
export { devTrace } from './dev-trace.js';
const log = getLogger('arki:tanstack-start');
/** Paths that look like files. Only these try the disk, so SSR routes never pay a failed read. */
const FILE_PATH = /\.[a-z0-9]+$/i;
const MIME_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.mjs': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
};
function mimeType(pathname) {
    return MIME_TYPES[pathname.slice(pathname.lastIndexOf('.'))] ?? 'application/octet-stream';
}
function defaultClientDir() {
    const script = process.argv[1];
    return script === undefined ? undefined : new URL('../client/', pathToFileURL(script));
}
/** A built client file, a 404 for a path no file can have, or `undefined` to fall through to Start. */
async function clientFile(request, client) {
    const { pathname } = new URL(request.url);
    if (!FILE_PATH.test(pathname))
        return undefined;
    let file;
    try {
        file = fileURLToPath(new URL(`.${pathname}`, client));
    }
    catch {
        // An encoded slash (`%2F`, scanner probes) makes the file URL invalid: no client file has that name.
        return new Response('Not Found', { status: 404 });
    }
    let data;
    try {
        data = new Uint8Array(await readFile(file));
    }
    catch {
        return undefined;
    }
    return new Response(data, {
        headers: {
            'Content-Type': mimeType(pathname),
            // Content-hashed files under /assets/ never change. Icons, manifest and service worker can.
            'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
        },
    });
}
/** The boot failure stays in the logs; the client only learns to retry. */
function unavailable(failure) {
    log.error('Application unavailable', { code: failure.code, failure });
    return failureResponse(ApplicationUnavailable());
}
/**
 * Development only: the boot failure in full. A browser navigation gets the
 * error page; any other caller gets the usual envelope plus `debug`, holding
 * the serialized failure and the agent report.
 */
function unavailableInDev(failure, request, trace, requestId) {
    log.error('Application unavailable', { code: failure.code, failure });
    const error = serializeFailure(failure);
    const served = trace.request(requestId);
    const report = {
        where: 'server boot (the Dot app did not start)',
        request: { method: request.method, url: request.url, requestId },
        error,
        traces: served === undefined ? [] : [served],
    };
    const unavailableFailure = ApplicationUnavailable();
    if (request.headers.get('accept')?.includes('text/html') === true) {
        return new Response(renderDevErrorPage('App failed to boot', report), {
            status: unavailableFailure.status,
            headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
        });
    }
    return Response.json({
        error: {
            code: unavailableFailure.code,
            message: unavailableFailure.message,
            debug: { cause: rootCause(error), failure: error, report: formatAgentReport(report) },
        },
    }, { status: unavailableFailure.status, headers: { 'cache-control': 'no-store' } });
}
/** `GET /__arki/trace` (recent requests) and `GET /__arki/trace/<requestId>` (one). */
function traceResponse(trace, pathname) {
    const headers = { 'cache-control': 'no-store' };
    if (pathname === DEV_TRACE_PATH)
        return Response.json({ requests: trace.requests() }, { headers });
    const one = trace.request(decodeURIComponent(pathname.slice(DEV_TRACE_PATH.length + 1)));
    return one === undefined
        ? Response.json({ error: { code: 'tanstack_start.trace_not_found', message: 'No trace for this request id.' } }, { status: 404, headers })
        : Response.json(one, { headers });
}
/** The response with an `x-request-id` header. A fresh `Response`, since a handler's own may have immutable headers. */
function withRequestId(response, requestId) {
    const headers = new Headers(response.headers);
    headers.set('x-request-id', requestId);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
/**
 * The app `build` returns, built on its first lifecycle call and kept. The runtime's first call is
 * `start()`, at boot, so `build` may read the process env: nothing runs when the module loads.
 */
function builtAtBoot(build) {
    let built;
    const app = () => (built ??= build());
    return { configure: () => app().configure(), boot: () => app().boot(), start: () => app().start() };
}
export function startServer(app, options = {}) {
    const runtime = createAppRuntime(typeof app === 'function' ? builtAtBoot(app) : app, {
        hot: options.hot,
        owner: options.owner,
        eager: options.eager,
    });
    const handler = options.handler ?? createStartHandler(defaultStreamHandler);
    const client = options.client ?? defaultClientDir();
    const trace = options.trace;
    invariant(trace === undefined || process.env['NODE_ENV'] !== 'production', '[@arki/tanstack-start] `startServer({ trace })` shows causes and log lines: pass it only outside production.');
    async function serve(request, requestId) {
        const started = await runtime.get();
        if (isFailure(started)) {
            return trace === undefined || requestId === undefined
                ? unavailable(started)
                : unavailableInDev(started, request, trace, requestId);
        }
        let own;
        try {
            own = await started.services.tanstackStart.context(request, request.signal, requestId);
        }
        catch (error) {
            // Identity lookups return `null` or a failure for expected outcomes. A throw is a refusal failure or a crash.
            log.error('Request context failed', { error: error instanceof Error ? error : String(error) });
            return thrownResponse(error);
        }
        return handler(request, { context: { services: started.services, ...own } });
    }
    return {
        async fetch(request) {
            const file = client === undefined ? undefined : await clientFile(request, client);
            if (file !== undefined)
                return file;
            if (trace === undefined)
                return serve(request);
            const url = new URL(request.url);
            if (url.pathname === DEV_TRACE_PATH || url.pathname.startsWith(`${DEV_TRACE_PATH}/`)) {
                return traceResponse(trace, url.pathname);
            }
            const requestId = crypto.randomUUID();
            const scope = { requestId, method: request.method, path: `${url.pathname}${url.search}`, startedAt: Date.now() };
            const response = await traceRequest(trace, scope, () => withContext({ requestId }, () => serve(request, requestId)));
            finishRequest(trace, requestId, response.status);
            return withRequestId(response, requestId);
        },
    };
}
//# sourceMappingURL=start-server.js.map