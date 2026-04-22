import type { DqResult, DqRule, PipelineMetric } from "./types";

export const DEFAULT_DQ_RULES: DqRule[] = [
  { id: "rc-min", field: "rowCount", type: "row_count_min", min: 50 },
  { id: "null-range", field: "nullRate", type: "value_range", min: 0, max: 0.05 },
  { id: "lat-range", field: "latencyMs", type: "value_range", min: 0, max: 5000 },
  { id: "schema-not-null", field: "schemaHash", type: "not_null" },
];

export function evaluateDqContracts(
  metric: PipelineMetric,
  rules: DqRule[] = DEFAULT_DQ_RULES,
): DqResult {
  const failures: DqResult["failures"] = [];
  for (const rule of rules) {
    const v = metric[rule.field] as unknown;
    switch (rule.type) {
      case "not_null":
        if (v === null || v === undefined || v === "")
          failures.push({ rule, reason: `${rule.field} is null` });
        break;
      case "row_count_min":
        if (typeof v === "number" && rule.min !== undefined && v < rule.min)
          failures.push({ rule, reason: `${rule.field}=${v} < min ${rule.min}` });
        break;
      case "value_range":
        if (typeof v === "number") {
          if (rule.min !== undefined && v < rule.min)
            failures.push({ rule, reason: `${rule.field}=${v} < ${rule.min}` });
          if (rule.max !== undefined && v > rule.max)
            failures.push({ rule, reason: `${rule.field}=${v} > ${rule.max}` });
        }
        break;
      case "accepted_values":
        if (rule.values && !rule.values.includes(String(v)))
          failures.push({ rule, reason: `${rule.field}=${v} not accepted` });
        break;
      case "unique":
        // single-row context — treated as pass
        break;
    }
  }
  return { passed: failures.length === 0, failures };
}
