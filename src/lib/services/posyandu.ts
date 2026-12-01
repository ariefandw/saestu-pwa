import { Posyandu } from "@/types/schema";
import { apiRequest, hydrateCreatedAt } from "./_client";

export const addPosyandu = async (
  data: Omit<Posyandu, "id" | "createdAt">
): Promise<string> => {
  const res = await apiRequest<{ id: string }>("/api/posyandus", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.id;
};

export const getPosyandusByPuskesmas = async (
  puskesmasId: string
): Promise<Posyandu[]> => {
  const params = new URLSearchParams({ puskesmasId });
  const res = await apiRequest<{ posyandus: Posyandu[] }>(`/api/posyandus?${params}`);
  return res.posyandus.map(hydrateCreatedAt);
};

export const getPosyandus = async (): Promise<Posyandu[]> => {
  const res = await apiRequest<{ posyandus: Posyandu[] }>("/api/posyandus");
  return res.posyandus.map(hydrateCreatedAt);
};

export const getPosyanduById = async (id: string): Promise<Posyandu | null> => {
  try {
    const res = await apiRequest<{ posyandu: Posyandu }>(
      `/api/posyandus/${encodeURIComponent(id)}`
    );
    return hydrateCreatedAt(res.posyandu);
  } catch {
    return null;
  }
};

export const deletePosyandu = async (id: string): Promise<void> => {
  await apiRequest(`/api/posyandus/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
