"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { UserProfile } from "@/types/schema";

interface AuthContextType {
  user: UserProfile | null;
  userProfile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  logout: async () => {},
  refreshAuth: async () => null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshAuth = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUserProfile(null);
        return null;
      }
      const data = await res.json();
      const profile = data.user
        ? {
            ...data.user,
            createdAt: data.user.createdAt ? new Date(data.user.createdAt) : new Date(),
          }
        : null;
      setUserProfile(profile);
      return profile;
    } catch (error) {
      console.error("Error fetching session:", error);
      setUserProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUserProfile(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user: userProfile,
        userProfile,
        loading,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
