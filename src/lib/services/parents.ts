import { UserProfile } from "@/types/schema";
import { apiRequest, hydrateCreatedAt } from "./_client";

export const createParentAccount = async (
  posyanduId: string,
  data: { name: string; email: string; password: string }
): Promise<string> => {
  const res = await apiRequest<{ uid: string }>("/api/users", {
    method: "POST",
    body: JSON.stringify({
      ...data,
      role: "parent",
      posyanduId,
    }),
  });
  return res.uid;
};

export const getParentsByPosyandu = async (
  posyanduId: string
): Promise<UserProfile[]> => {
  const params = new URLSearchParams({ posyanduId, role: "parent" });
  const res = await apiRequest<{ users: UserProfile[] }>(`/api/users?${params}`);
  return res.users.map(hydrateCreatedAt);
};
