type Field<T> = { read: (value: unknown) => T };

type Range = { min?: number; max?: number };

export const setting = {
  text(fallback?: string): Field<string> {
    const or = fallback ?? "";
    return { read: (v) => (typeof v === "string" ? v.trim() : or) };
  },
  integer(fallback: number, range?: Range): Field<number> {
    const min = range?.min ?? -Infinity,
      max = range?.max ?? Infinity;
    return {
      read: (v) =>
        typeof v === "number" && isFinite(v)
          ? Math.min(max, Math.max(min, Math.round(v)))
          : fallback,
    };
  },
  flag(fallback: boolean): Field<boolean> {
    return { read: (v) => (typeof v === "boolean" ? v : fallback) };
  },
  choice<T extends string>(options: readonly T[], fallback: T): Field<T> {
    return {
      read: (v) =>
        typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback,
    };
  },
  color(fallback: string): Field<string> {
    return {
      read: (v) =>
        typeof v === "string" && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(v)
          ? (v.length === 7 ? `${v}FF` : v).toUpperCase()
          : fallback,
    };
  },
};

export type Settings<S extends Record<string, Field<unknown>>> = {
  [K in keyof S]: S[K] extends Field<infer T> ? T : never;
};

export function readSettings<S extends Record<string, Field<unknown>>>(
  values: Record<string, unknown> | null | undefined,
  schema: S,
): Settings<S> {
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(schema)) out[key] = schema[key]!.read(values?.[key]);
  return out as Settings<S>;
}
