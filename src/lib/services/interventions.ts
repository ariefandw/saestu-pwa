import { InterventionLog } from "@/types/schema";
import { apiRequest, hydrateIntervention } from "./_client";

export const addIntervention = async (
  data: Omit<InterventionLog, "id" | "createdAt">
): Promise<string> => {
  const res = await apiRequest<{ id: string }>("/api/interventions", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.id;
};

export const getInterventionsByChild = async (
  childId: string
): Promise<InterventionLog[]> => {
  const params = new URLSearchParams({ childId });
  const res = await apiRequest<{ interventions: InterventionLog[] }>(
    `/api/interventions?${params}`
  );
  return res.interventions.map(hydrateIntervention);
};

export const getInterventionsByPuskesmas = async (
  puskesmasId: string
): Promise<InterventionLog[]> => {
  const params = new URLSearchParams({ puskesmasId });
  const res = await apiRequest<{ interventions: InterventionLog[] }>(
    `/api/interventions?${params}`
  );
  return res.interventions.map(hydrateIntervention);
};
