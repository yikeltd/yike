/**
 * Typed façade for PostgREST filter chains on `properties`.
 * Avoids `any` while matching Supabase client chaining.
 */
export interface PropertiesFilterBuilder<TResult = unknown> {
  eq(column: string, value: unknown): PropertiesFilterBuilder<TResult>;
  ilike(column: string, pattern: string): PropertiesFilterBuilder<TResult>;
  gt(column: string, value: number | string): PropertiesFilterBuilder<TResult>;
  gte(column: string, value: number | string): PropertiesFilterBuilder<TResult>;
  lte(column: string, value: number | string): PropertiesFilterBuilder<TResult>;
  in(column: string, values: readonly string[]): PropertiesFilterBuilder<TResult>;
  or(filters: string, options?: { foreignTable?: string }): PropertiesFilterBuilder<TResult>;
  order(
    column: string,
    options?: { ascending?: boolean; nullsFirst?: boolean }
  ): PropertiesFilterBuilder<TResult>;
  range(from: number, to: number): PropertiesFilterBuilder<TResult>;
  select(
    columns?: string,
    options?: { count?: "exact"; head?: boolean }
  ): PropertiesFilterBuilder<TResult>;
}

export function asPropertiesFilterBuilder<T>(query: T): PropertiesFilterBuilder {
  return query as unknown as PropertiesFilterBuilder;
}