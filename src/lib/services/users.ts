import { UserProfile } from "@/types/schema";
import { apiRequest, hydrateCreatedAt } from "./_client";

export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
  role: "puskesmas" | "kader" | "parent" | "master";
  posyanduId?: string;
  puskesmasId?: string;
}

export const createUser = async (data: CreateUserInput): Promise<string> => {
  const res = await apiRequest<{ uid: string }>("/api/users", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.uid;
};

export const getUsers = async (): Promise<UserProfile[]> => {
  const res = await apiRequest<{ users: UserProfile[] }>("/api/users");
  return res.users.map(hydrateCreatedAt);
};

export const getKadersByPuskesmas = async (
  puskesmasId: string
): Promise<UserProfile[]> => {
  const params = new URLSearchParams({ puskesmasId, role: "kader" });
  const res = await apiRequest<{ users: UserProfile[] }>(`/api/users?${params}`);
  return res.users.map(hydrateCreatedAt);
};

export const deleteUserFirestore = async (uid: string): Promise<void> => {
  await apiRequest(`/api/users/${encodeURIComponent(uid)}`, {
    method: "DELETE",
  });
};
