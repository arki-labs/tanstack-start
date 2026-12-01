/**
 * The development error report: what a dev error page shows and what its
 * "Copy for agent" button copies. Portable (no Node API): the server pages
 * and the browser error component both build it.
 *
 * The trace types here are the wire shape of `GET /__arki/trace`. They are
 * written once below; `dev-trace-schema.ts` holds the schemas the browser
 * parses the answer with, locked to them by a two-way type test.
 */
import type { Fields } from '@arki/log';
/** One log record kept by `devTrace()`. `line` is the record as the JSON formatter writes it. */
export type DevTraceRecord = {
    readonly time: number;
    readonly level: number;
    readonly levelName: string;
    readonly category: string;
    readonly message: string;
    /** The OpenTelemetry trace id, when a tracer was active. */
    readonly traceId?: string;
    readonly line: string;
};
/** The records of one request (or of the process, outside any request), oldest first. */
export type DevTraceRequest = {
    /** The request id, also sent as the `x-request-id` response header. `process` holds records outside any request. */
    readonly requestId: string;
    readonly method?: string;
    readonly path?: string;
    readonly startedAt: number;
    /** The response status, once the response is ready. */
    readonly status?: number;
    /** The highest level seen. */
    readonly level: number;
    /** Records dropped because the request logged more than the limit. */
    readonly dropped: number;
    readonly records: readonly DevTraceRecord[];
};
/** The dev-only path `startServer` serves traces under. */
export declare const DEV_TRACE_PATH = "/__arki/trace";
/** Records at or above this level mark a request as failed (`error`). */
export declare const ERROR_LEVEL = 17;
/**
 * Everything one report holds. `error` is a serialized error or failure
 * (`serializeError`, `serializeFailure`); a report on a trace alone has none.
 */
export type DevErrorReport = {
    /** Where the error happened, such as `server boot`, `server request` or `browser render`. */
    readonly where: string;
    readonly request?: {
        readonly method: string;
        readonly url: string;
        readonly requestId?: string;
    };
    readonly error?: Fields;
    /** The server traces that belong to this error. */
    readonly traces: readonly DevTraceRequest[];
    /** More named text blocks, such as the React component stack. */
    readonly extra?: Readonly<Record<string, string>>;
};
/** One link of an error's cause chain, as a one-line summary. */
export type CauseLink = {
    readonly name: string;
    readonly message: string;
    readonly code?: string;
};
/**
 * The error and each of its causes, outermost first. Reads both shapes:
 * `serializeError` nests `cause`, `serializeFailure` lists `causes`.
 */
export declare function causeChain(error: Fields): readonly CauseLink[];
/** The fix hint a failure carries (`remediation`), if any. */
export declare function remediationOf(error: Fields): string | undefined;
/** The deepest cause: usually the one that names the real problem. */
export declare function rootCause(error: Fields): CauseLink | undefined;
/** The OpenTelemetry trace ids seen in the traces, without the all-zero "no tracer" id. */
export declare function traceIdsOf(traces: readonly DevTraceRequest[]): readonly string[];
/**
 * The report as Markdown, for pasting into an agent: the cause chain, the
 * fix hint, the request, the full serialized error and every trace record as
 * the JSON line the server logged.
 */
export declare function formatAgentReport(report: DevErrorReport): string;
//# sourceMappingURL=dev-report.d.ts.map