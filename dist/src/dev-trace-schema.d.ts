/**
 * The schemas the browser reads `GET /__arki/trace` with. The types they
 * output are written once in `dev-report.ts`; `dev-trace-schema.test-d.ts`
 * locks the two together. Kept out of `dev-report.ts` so no public `.d.ts`
 * reaches a Zod type (`TYPES_E001`).
 */
import { z } from 'zod';
export declare const devTraceRecordSchema: z.ZodReadonly<z.ZodObject<{
    time: z.ZodNumber;
    level: z.ZodNumber;
    levelName: z.ZodString;
    category: z.ZodString;
    message: z.ZodString;
    traceId: z.ZodOptional<z.ZodString>;
    line: z.ZodString;
}, z.core.$strip>>;
export declare const devTraceRequestSchema: z.ZodReadonly<z.ZodObject<{
    requestId: z.ZodString;
    method: z.ZodOptional<z.ZodString>;
    path: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodNumber;
    status: z.ZodOptional<z.ZodNumber>;
    level: z.ZodNumber;
    dropped: z.ZodNumber;
    records: z.ZodReadonly<z.ZodArray<z.ZodReadonly<z.ZodObject<{
        time: z.ZodNumber;
        level: z.ZodNumber;
        levelName: z.ZodString;
        category: z.ZodString;
        message: z.ZodString;
        traceId: z.ZodOptional<z.ZodString>;
        line: z.ZodString;
    }, z.core.$strip>>>>;
}, z.core.$strip>>;
/** The answer of `GET /__arki/trace`: newest request first. */
export declare const devTraceListSchema: z.ZodReadonly<z.ZodObject<{
    requests: z.ZodReadonly<z.ZodArray<z.ZodReadonly<z.ZodObject<{
        requestId: z.ZodString;
        method: z.ZodOptional<z.ZodString>;
        path: z.ZodOptional<z.ZodString>;
        startedAt: z.ZodNumber;
        status: z.ZodOptional<z.ZodNumber>;
        level: z.ZodNumber;
        dropped: z.ZodNumber;
        records: z.ZodReadonly<z.ZodArray<z.ZodReadonly<z.ZodObject<{
            time: z.ZodNumber;
            level: z.ZodNumber;
            levelName: z.ZodString;
            category: z.ZodString;
            message: z.ZodString;
            traceId: z.ZodOptional<z.ZodString>;
            line: z.ZodString;
        }, z.core.$strip>>>>;
    }, z.core.$strip>>>>;
}, z.core.$strip>>;
//# sourceMappingURL=dev-trace-schema.d.ts.map