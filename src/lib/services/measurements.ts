import { Measurement } from "@/types/schema";
import { apiRequest, hydrateMeasurement } from "./_client";

export interface CreateMeasurementInput {
  childId: string;
  posyanduId: string;
  date: string;
  weight: number;
  height: number;
  headCircumference?: number;
  kaderId: string;
}

export const addMeasurement = async (
  data: CreateMeasurementInput
): Promise<string> => {
  const res = await apiRequest<{ id: string }>("/api/measurements", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.id;
};

export const getMeasurementsByPosyandu = async (
  posyanduId: string
): Promise<Measurement[]> => {
  const params = new URLSearchParams({ posyanduId });
  const res = await apiRequest<{ measurements: Measurement[] }>(
    `/api/measurements?${params}`
  );
  return res.measurements.map(hydrateMeasurement);
};

export const getMeasurementsByChild = async (
  childId: string
): Promise<Measurement[]> => {
  const params = new URLSearchParams({ childId });
  const res = await apiRequest<{ measurements: Measurement[] }>(
    `/api/measurements?${params}`
  );
  return res.measurements.map(hydrateMeasurement);
};

export const updateMeasurement = async (
  id: string,
  data: {
    date?: Date | string;
    weight?: number;
    height?: number;
    notes?: string;
  }
): Promise<Measurement> => {
  const res = await apiRequest<{ measurement: Measurement }>(
    `/api/measurements/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
  return hydrateMeasurement(res.measurement);
};

export const saveMeasurementAiRecommendation = async (
  id: string,
  aiRecommendation: any
): Promise<void> => {
  await apiRequest(`/api/measurements/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ aiRecommendation }),
  });
};

export const deleteMeasurement = async (id: string): Promise<void> => {
  await apiRequest(`/api/measurements/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
