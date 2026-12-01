import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { ERROR_LEVEL, formatAgentReport } from './dev-report.js';
import { fetchServerTraces } from './dev-trace-client.js';
/** How often the panel re-reads the server trace while it is open. */
const POLL_MS = 2000;
const containerStyle = {
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
    fontSize: 12,
    lineHeight: 1.5,
    padding: 16,
    color: 'inherit',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    height: '100%',
    overflow: 'auto',
};
const rowStyle = {
    display: 'flex',
    gap: 12,
    alignItems: 'baseline',
    padding: '4px 8px',
    cursor: 'pointer',
    listStyle: 'none',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};
const mutedStyle = { opacity: 0.6 };
const preStyle = {
    margin: 0,
    padding: 8,
    fontSize: 11,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    background: 'rgba(127,127,127,0.1)',
    borderRadius: 4,
};
const buttonStyle = {
    font: 'inherit',
    padding: '2px 8px',
    borderRadius: 4,
    border: '1px solid rgba(127,127,127,0.4)',
    background: 'transparent',
    color: 'inherit',
    cursor: 'pointer',
};
function levelColor(level) {
    if (level >= ERROR_LEVEL)
        return '#ef4444';
    if (level >= 13)
        return '#f59e0b';
    return undefined;
}
function useServerTraceList() {
    const [requests, setRequests] = useState();
    useEffect(() => {
        const controller = new AbortController();
        async function read() {
            const next = await fetchServerTraces(controller.signal);
            if (!controller.signal.aborted)
                setRequests(next ?? null);
        }
        void read();
        const id = setInterval(() => void read(), POLL_MS);
        return () => {
            clearInterval(id);
            controller.abort();
        };
    }, []);
    return requests;
}
export function ServerTracePanel() {
    const requests = useServerTraceList();
    const [errorsOnly, setErrorsOnly] = useState(false);
    if (requests === undefined)
        return _jsx("div", { style: containerStyle, children: "Reading the server trace\u2026" });
    if (requests === null) {
        return (_jsxs("div", { style: containerStyle, children: [_jsx("p", { style: { margin: 0 }, children: "The server keeps no trace." }), _jsxs("p", { style: { ...mutedStyle, margin: 0 }, children: ["Create ", _jsx("code", { children: "devTrace()" }), " outside production, add it to ", _jsx("code", { children: "configure()" }), " as a channel, and pass it to ", _jsxs("code", { children: ["startServer(app, ", '{ trace }', ")"] }), " and ", _jsxs("code", { children: ["withServerErrorOverlay(handler, ", '{ trace }', ")"] }), "."] })] }));
    }
    const shown = errorsOnly ? requests.filter(request => request.level >= ERROR_LEVEL) : requests;
    return (_jsxs("div", { style: containerStyle, children: [_jsxs("label", { style: { display: 'flex', gap: 6, alignItems: 'center' }, children: [_jsx("input", { type: "checkbox", checked: errorsOnly, onChange: event => setErrorsOnly(event.currentTarget.checked) }), "Only requests that logged an error"] }), shown.length === 0 ? _jsx("p", { style: mutedStyle, children: "No requests yet." }) : null, shown.map(request => (_jsx(TraceRow, { request: request }, request.requestId)))] }));
}
function TraceRow({ request }) {
    const [copied, setCopied] = useState(false);
    const start = request.records[0]?.time ?? request.startedAt;
    const label = request.requestId === 'process' ? 'outside any request' : `${request.method ?? ''} ${request.path ?? ''}`;
    async function copy() {
        await navigator.clipboard.writeText(formatAgentReport({
            where: request.requestId === 'process' ? 'server, outside any request' : 'server request',
            ...(request.requestId === 'process'
                ? {}
                : {
                    request: {
                        method: request.method ?? 'GET',
                        url: `${window.location.origin}${request.path ?? ''}`,
                        requestId: request.requestId,
                    },
                }),
            traces: [request],
        }));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }
    return (_jsxs("details", { style: { border: '1px solid rgba(127,127,127,0.25)', borderRadius: 4 }, children: [_jsxs("summary", { style: rowStyle, children: [_jsx("span", { style: mutedStyle, children: new Date(request.startedAt).toLocaleTimeString() }), _jsx("span", { style: { color: levelColor(request.level), minWidth: 32 }, children: request.status ?? '…' }), _jsx("span", { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: label }), _jsxs("span", { style: mutedStyle, children: [request.records.length, " lines"] }), _jsx("button", { type: "button", style: buttonStyle, onClick: event => {
                            // Inside <summary>: copying must not also open or close the row.
                            event.preventDefault();
                            void copy();
                        }, children: copied ? 'Copied' : 'Copy for agent' })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 2, padding: 8 }, children: [request.dropped > 0 ? _jsxs("span", { style: mutedStyle, children: [request.dropped, " earlier lines dropped"] }) : null, request.records.map((record, index) => (_jsxs("details", { children: [_jsxs("summary", { style: { ...rowStyle, padding: '1px 0' }, children: [_jsxs("span", { style: { ...mutedStyle, minWidth: 56, textAlign: 'right' }, children: ["+", record.time - start, "ms"] }), _jsx("span", { style: { color: levelColor(record.level), minWidth: 40 }, children: record.levelName }), _jsx("span", { style: mutedStyle, children: record.category }), _jsx("span", { children: record.message })] }), _jsx("pre", { style: preStyle, children: record.line })] }, `${String(record.time)}-${String(index)}`)))] })] }));
}
//# sourceMappingURL=devtools-trace.js.map