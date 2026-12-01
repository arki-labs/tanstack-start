import { registerSentryCapture } from './sentry-bridge.js';
import { sentryDataCollection } from './sentry-data-collection.js';
/** How many errors are kept while the SDK loads. Past this, the oldest are dropped. */
const EARLY_ERROR_LIMIT = 50;
export function initSentryClient(options) {
    const { dsn, environment = import.meta.env.MODE, release, 
    // eslint-disable-next-line turbo/no-undeclared-env-vars -- Vite's build-mode flag, not an environment variable
    tracesSampleRate = import.meta.env.DEV ? 1 : 0.1, replaysSessionSampleRate = 0, replaysOnErrorSampleRate = 1, integrations: extraIntegrations = [], } = options;
    const normalizedDsn = typeof dsn === 'string' ? dsn.trim() : '';
    if (!normalizedDsn)
        return;
    // Until the SDK is ready, keep what fails: errors sent through the bridge, and uncaught ones.
    const early = [];
    const keep = (error, hint) => {
        if (early.length === EARLY_ERROR_LIMIT)
            early.shift();
        early.push({ error, hint });
    };
    const keepUncaught = (event) => keep(event.error ?? event.message);
    const keepRejection = (event) => keep(event.reason);
    registerSentryCapture(keep);
    globalThis.addEventListener('error', keepUncaught);
    globalThis.addEventListener('unhandledrejection', keepRejection);
    // Sentry installs its own global handlers in `init()`; ours stop just before it.
    const stopKeeping = () => {
        globalThis.removeEventListener('error', keepUncaught);
        globalThis.removeEventListener('unhandledrejection', keepRejection);
    };
    const stayOff = (reason, error) => {
        stopKeeping();
        early.length = 0;
        registerSentryCapture(() => {
            // From now on a capture goes nowhere, as with no DSN.
        });
        // eslint-disable-next-line no-console
        console.warn(`[arki/tanstack-start] Sentry disabled — ${reason}:`, error);
    };
    afterLoadAndIdle(() => {
        void import('@sentry/react').then((Sentry) => {
            stopKeeping();
            try {
                Sentry.init({
                    dsn: normalizedDsn,
                    environment,
                    release,
                    integrations: [Sentry.browserTracingIntegration(), ...extraIntegrations],
                    tracesSampleRate,
                    replaysSessionSampleRate,
                    replaysOnErrorSampleRate,
                    dataCollection: sentryDataCollection,
                });
            }
            catch (error) {
                // Malformed DSN or other init failure — stay off rather than crash the app.
                stayOff('init failed', error);
                return;
            }
            const send = (error, hint) => {
                Sentry.captureException(error, hint);
            };
            registerSentryCapture(send);
            for (const kept of early.splice(0))
                send(kept.error, kept.hint);
        }, (error) => stayOff('the SDK failed to load', error));
    });
}
/** Runs `run` after the page's `load` event, at the browser's next idle moment (at most 3 s later). */
function afterLoadAndIdle(run) {
    const whenIdle = () => {
        if ('requestIdleCallback' in globalThis)
            requestIdleCallback(() => run(), { timeout: 3000 });
        else
            setTimeout(run, 1);
    };
    if (document.readyState === 'complete')
        whenIdle();
    else
        globalThis.addEventListener('load', whenIdle, { once: true });
}
//# sourceMappingURL=sentry-client.js.map