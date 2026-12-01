import type { DevTrace } from './dev-trace.js';
/** A fetch handler; whatever follows the request (Start's `{ context }`) passes through untouched. */
type FetchHandler<Rest extends readonly unknown[]> = (request: Request, ...rest: Rest) => Promise<Response> | Response;
/** Options of {@link withServerErrorOverlay}. */
export type ServerErrorOverlayOptions = {
    /** The `devTrace()` given to `startServer`: the dev page then shows and copies the request's server log. */
    readonly trace?: DevTrace | undefined;
};
export declare function withServerErrorOverlay<Rest extends readonly unknown[]>(handler: FetchHandler<Rest>, options?: ServerErrorOverlayOptions): (request: Request, ...rest: Rest) => Promise<Response>;
export {};
//# sourceMappingURL=server-error-overlay.d.ts.map