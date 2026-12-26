/**
 * @param {(value: string, index: number) => string} encoder
 */
export default function counterStyleReducer(encoder: (value: string, index: number) => string): {
    collect(index: import("../../../ir/blockRecord.js").ArenaIndex, records: import("../../../ir/blockRecords.js").BlockRecords, context: import("../../../run/runContext.js").RunContext): void;
    transform(records: import("../../../ir/blockRecords.js").BlockRecords, context: import("../../../run/runContext.js").RunContext, custom: import("./declarations.js").CustomPropertyNames): void;
};
//# sourceMappingURL=counter-style.d.ts.map