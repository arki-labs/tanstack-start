import { z } from 'zod';
import { is } from '@arki/schema';
/** The dev-only path `startServer` serves traces under. */
export const DEV_TRACE_PATH = '/__arki/trace';
/** Records at or above this level mark a request as failed (`error`). */
export const ERROR_LEVEL = 17;
const errorLinkSchema = z.object({
    name: z.string().optional(),
    message: z.string().optional(),
    code: z.string().optional(),
    remediation: z.string().optional(),
    cause: z.unknown().optional(),
    causes: z.array(z.unknown()).optional(),
});
/** At most this many links: cause chains are user data and can be cyclic or deep. */
const MAX_LINKS = 20;
/**
 * The error and each of its causes, outermost first. Reads both shapes:
 * `serializeError` nests `cause`, `serializeFailure` lists `causes`.
 */
export function causeChain(error) {
    const links = [];
    const queue = [error];
    while (queue.length > 0 && links.length < MAX_LINKS) {
        const value = queue.shift();
        if (!is(value, errorLinkSchema))
            continue;
        links.push({
            name: value.name ?? 'Error',
            message: value.message ?? '',
            ...(value.code === undefined ? {} : { code: value.code }),
        });
        if (value.cause !== undefined)
            queue.push(value.cause);
        if (value.causes !== undefined)
            queue.push(...value.causes);
    }
    return links;
}
/** The fix hint a failure carries (`remediation`), if any. */
export function remediationOf(error) {
    // Widened first: narrowing `Fields` keeps its `Value` member types.
    const value = error;
    return is(value, errorLinkSchema) ? value.remediation : undefined;
}
/** The deepest cause: usually the one that names the real problem. */
export function rootCause(error) {
    return causeChain(error).at(-1);
}
/** The OpenTelemetry trace ids seen in the traces, without the all-zero "no tracer" id. */
export function traceIdsOf(traces) {
    const ids = new Set();
    for (const trace of traces) {
        for (const record of trace.records) {
            if (record.traceId !== undefined && !/^0+$/.test(record.traceId))
                ids.add(record.traceId);
        }
    }
    return [...ids];
}
function linkLine(link) {
    return `${link.name}${link.code === undefined ? '' : ` [${link.code}]`}: ${link.message}`;
}
function traceHeading(trace) {
    if (trace.requestId === 'process')
        return 'Process (outside any request)';
    const status = trace.status === undefined ? '' : ` → ${String(trace.status)}`;
    return `${trace.method ?? ''} ${trace.path ?? ''}${status} (request ${trace.requestId})`.trim();
}
/**
 * The report as Markdown, for pasting into an agent: the cause chain, the
 * fix hint, the request, the full serialized error and every trace record as
 * the JSON line the server logged.
 */
export function formatAgentReport(report) {
    const chain = report.error === undefined ? [] : causeChain(report.error);
    const root = chain.at(-1);
    const fix = report.error === undefined ? undefined : remediationOf(report.error);
    const traceIds = traceIdsOf(report.traces);
    const firstError = report.traces.flatMap(trace => trace.records).find(record => record.level >= ERROR_LEVEL);
    const title = root === undefined ? (firstError?.message ?? report.where) : linkLine(root);
    const out = [`# Dev error report: ${title}`, '', `- Where: ${report.where}`];
    if (report.request !== undefined) {
        out.push(`- Request: ${report.request.method} ${report.request.url}`);
        if (report.request.requestId !== undefined)
            out.push(`- Request id: ${report.request.requestId}`);
    }
    if (traceIds.length > 0)
        out.push(`- OpenTelemetry trace: ${traceIds.join(', ')}`);
    if (chain.length > 0) {
        out.push('', '## Cause chain (outermost first)', '');
        for (const [index, link] of chain.entries())
            out.push(`${String(index + 1)}. ${linkLine(link)}`);
    }
    if (fix !== undefined)
        out.push('', '## Fix hint', '', fix);
    if (report.error !== undefined)
        out.push('', '## Error', '', '```json', JSON.stringify(report.error, null, 2), '```');
    for (const [name, text] of Object.entries(report.extra ?? {})) {
        out.push('', `## ${name}`, '', '```', text, '```');
    }
    for (const trace of report.traces) {
        out.push('', `## Server log: ${traceHeading(trace)}`, '');
        if (trace.dropped > 0)
            out.push(`(${String(trace.dropped)} earlier records dropped)`, '');
        out.push('```jsonl', ...trace.records.map(record => record.line), '```');
    }
    return `${out.join('\n')}\n`;
}
//# sourceMappingURL=dev-report.js.map