import { Child } from "@/types/schema";
import { apiRequest, hydrateChild } from "./_client";

export interface CreateChildInput {
  name: string;
  nik: string;
  gender: "L" | "P";
  pob: string;
  dob: string;
  parentName: string;
  parentId?: string;
  posyanduId: string;
  initialWeight: number;
  initialHeight: number;
}

export const addChild = async (data: CreateChildInput): Promise<string> => {
  const res = await apiRequest<{ id: string }>("/api/children", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.id;
};

export const getChildrenByPosyandu = async (posyanduId: string): Promise<Child[]> => {
  const params = new URLSearchParams({ posyanduId });
  const res = await apiRequest<{ children: Child[] }>(`/api/children?${params}`);
  return res.children.map(hydrateChild);
};

export const getChildrenByParent = async (parentId: string): Promise<Child[]> => {
  const params = new URLSearchParams({ parentId });
  const res = await apiRequest<{ children: Child[] }>(`/api/children?${params}`);
  return res.children.map(hydrateChild);
};

export const getChildById = async (id: string): Promise<Child | null> => {
  try {
    const res = await apiRequest<{ child: Child }>(
      `/api/children/${encodeURIComponent(id)}`
    );
    return hydrateChild(res.child);
  } catch {
    return null;
  }
};

export const getAllChildren = async (): Promise<Child[]> => {
  const res = await apiRequest<{ children: Child[] }>("/api/children");
  return res.children.map(hydrateChild);
};

export const updateChild = async (
  id: string,
  data: Partial<{
    name: string;
    nik: string;
    pob: string;
    dob: Date | string;
    parentName: string;
    parentId: string | null;
  }>
): Promise<Child> => {
  const res = await apiRequest<{ child: Child }>(
    `/api/children/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
  return hydrateChild(res.child);
};

export const deleteChild = async (id: string): Promise<void> => {
  await apiRequest(`/api/children/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
