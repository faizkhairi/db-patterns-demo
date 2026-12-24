/** One node of a Postgres `EXPLAIN (FORMAT JSON)` plan tree. */
export interface ExplainPlanNode {
  'Node Type': string;
  'Actual Rows'?: number;
  Plans?: ExplainPlanNode[];
  [key: string]: unknown;
}

/** The single row Postgres returns for `EXPLAIN (FORMAT JSON) ...`. */
export interface ExplainRow {
  'QUERY PLAN': Array<{ Plan: ExplainPlanNode; [key: string]: unknown }>;
}
