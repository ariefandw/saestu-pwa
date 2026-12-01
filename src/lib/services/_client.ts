import { Child, InterventionLog, Measurement } from "@/types/schema";

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function hydrateDate(val: Date | string | null | undefined): Date {
  if (val instanceof Date) return val;
  return val ? new Date(val) : new Date();
}

export function hydrateOptionalDate(
  val: Date | string | null | undefined
): Date | null {
  if (!val) return null;
  return val instanceof Date ? val : new Date(val);
}

export function hydrateChild(c: Child): Child {
  return {
    ...c,
    dob: hydrateDate(c.dob),
    createdAt: hydrateDate(c.createdAt),
    lastMeasurementDate: hydrateOptionalDate(c.lastMeasurementDate),
  };
}

export function hydrateMeasurement(m: Measurement): Measurement {
  return {
    ...m,
    date: hydrateDate(m.date),
    createdAt: hydrateDate(m.createdAt),
  };
}

export function hydrateIntervention(i: InterventionLog): InterventionLog {
  return {
    ...i,
    date: hydrateDate(i.date),
    createdAt: hydrateDate(i.createdAt),
  };
}

export function hydrateCreatedAt<T extends { createdAt: Date | string }>(item: T): T {
  return {
    ...item,
    createdAt: hydrateDate(item.createdAt),
  };
}
