import type { DevTraceRequest } from './dev-report.js';
/**
 * The server's recent requests, newest first. `undefined` when the server
 * keeps no trace: `startServer` got no `trace`, or this is not a dev server.
 */
export declare function fetchServerTraces(signal?: AbortSignal): Promise<readonly DevTraceRequest[] | undefined>;
/**
 * Requests that logged an error since `since` (epoch ms), newest first. A
 * page's own SSR request starts after navigation start, so pass
 * `performance.timeOrigin` to get the server errors behind this page.
 */
export declare function failedSince(requests: readonly DevTraceRequest[], since: number): readonly DevTraceRequest[];
//# sourceMappingURL=dev-trace-client.d.ts.map