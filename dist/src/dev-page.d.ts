/**
 * The development error page the server answers with: the cause chain first,
 * then the fix hint, the request, every log record of the request, and the
 * full error. "Copy for agent" copies `formatAgentReport(report)`.
 *
 * Development only. A production answer never carries causes or log lines.
 */
import type { DevErrorReport } from './dev-report.js';
/** The HTML page for a report. `title` is the page heading, such as `App failed to boot`. */
export declare function renderDevErrorPage(title: string, report: DevErrorReport): string;
export declare function escapeHtml(input: string): string;
//# sourceMappingURL=dev-page.d.ts.map