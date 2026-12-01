import { MasterFood } from "@/types/schema";
import { apiRequest, hydrateCreatedAt } from "./_client";

export const addMasterFoods = async (
  foods: Omit<MasterFood, "id" | "createdAt" | "puskesmasId">[],
  puskesmasId: string
): Promise<boolean> => {
  await apiRequest("/api/nutrition", {
    method: "POST",
    body: JSON.stringify({ foods, puskesmasId }),
  });
  return true;
};

export const getMasterFoods = async (puskesmasId: string): Promise<MasterFood[]> => {
  const params = new URLSearchParams({ puskesmasId });
  const res = await apiRequest<{ foods: MasterFood[] }>(`/api/nutrition?${params}`);
  return res.foods.map(hydrateCreatedAt);
};

export const deleteMasterFood = async (id: string): Promise<void> => {
  await apiRequest(`/api/nutrition/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};

export const getAllMasterFoods = async (): Promise<MasterFood[]> => {
  try {
    const res = await apiRequest<{ foods: MasterFood[] }>("/api/nutrition");
    return res.foods.map(hydrateCreatedAt);
  } catch (error) {
    console.error("Error fetching all master foods:", error);
    return [];
  }
};
