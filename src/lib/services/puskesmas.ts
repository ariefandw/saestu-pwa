import { Puskesmas } from "@/types/schema";
import { apiRequest, hydrateCreatedAt } from "./_client";

export const addPuskesmas = async (
  data: Omit<Puskesmas, "id" | "createdAt">
): Promise<string> => {
  const res = await apiRequest<{ id: string }>("/api/puskesmas", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.id;
};

export const getPuskesmasEntities = async (): Promise<Puskesmas[]> => {
  const res = await apiRequest<{ puskesmas: Puskesmas[] }>("/api/puskesmas");
  return res.puskesmas.map(hydrateCreatedAt);
};

export const getPuskesmasById = async (id: string): Promise<Puskesmas | null> => {
  try {
    const res = await apiRequest<{ puskesmas: Puskesmas }>(
      `/api/puskesmas/${encodeURIComponent(id)}`
    );
    return hydrateCreatedAt(res.puskesmas);
  } catch {
    return null;
  }
};

export const deletePuskesmas = async (id: string): Promise<void> => {
  await apiRequest(`/api/puskesmas/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
