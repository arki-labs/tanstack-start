import type { ErrorComponentProps } from '@tanstack/react-router';
type RootErrorComponentProps = ErrorComponentProps<unknown> & {
    /**
     * Optional className applied to the outer wrapper. Use this when an app
     * wants to override the default centered layout (e.g. embed inside a
     * narrower shell).
     */
    className?: string;
};
export declare function RootErrorComponent({ error, info, reset, className }: RootErrorComponentProps): import("react").JSX.Element;
/**
 * The dev-only diagnostics block: the error, its causes, the server requests
 * that logged an error since the page loaded (with `devTrace()` on the
 * server) and a "Copy for agent" button. `RootErrorComponent` renders it in
 * development; an app with its own error page renders it there, gated by
 * `import.meta.env.DEV`.
 *
 * @example
 * {import.meta.env.DEV ? <DevDiagnostics error={error} componentStack={info?.componentStack} /> : null}
 */
export declare function DevDiagnostics({ error, componentStack, }: {
    error: unknown;
    componentStack?: string | undefined;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=error.d.ts.map