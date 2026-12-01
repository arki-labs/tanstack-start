import type { Sink } from '@arki/log';
import type { DevTraceRequest } from './dev-report.js';
/** The request a log record belongs to. */
type RequestScope = {
    readonly requestId: string;
    readonly method: string;
    readonly path: string;
    readonly startedAt: number;
};
/**
 * The trace channel. Pass it to `configure()` as a channel and to
 * `startServer(app, { trace })`. Development only: it keeps causes and log
 * lines that a production answer must never show.
 */
export type DevTrace = Sink & {
    /** The kept requests, newest first. The process bucket comes first when it has records. */
    readonly requests: () => readonly DevTraceRequest[];
    /** One request's records, or `undefined` when it logged nothing or was evicted. */
    readonly request: (requestId: string) => DevTraceRequest | undefined;
};
/** Options of {@link devTrace}. */
export type DevTraceOptions = {
    /** How many requests to keep. Older ones are dropped first. Default 50. */
    readonly requests?: number;
    /** How many records to keep per request. Later records push out earlier ones. Default 300. */
    readonly recordsPerRequest?: number;
};
/**
 * A development log channel that keeps recent records grouped by request.
 *
 * @example
 * const trace = env.NODE_ENV === 'production' ? undefined : devTrace();
 * if (trace !== undefined) {
 *   configure({ channels: { stdout: stdout(), trace }, default: { level: 'info', channels: ['stdout', 'trace'] } });
 * }
 * export const server = startServer(app, { trace });
 */
export declare function devTrace(options?: DevTraceOptions): DevTrace;
/** Runs `serve` inside a request scope: every record written meanwhile lands in this request's bucket. */
export declare function traceRequest<Result>(trace: DevTrace, scope: RequestScope, serve: () => Result): Result;
/** Records the response status of a traced request. */
export declare function finishRequest(trace: DevTrace, requestId: string, status: number): void;
/** The id of the request being served, when `startServer` traces it. */
export declare function currentRequestId(): string | undefined;
export {};
//# sourceMappingURL=dev-trace.d.ts.map