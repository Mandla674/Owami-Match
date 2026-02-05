import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/utils/auth/useAuth";

export default function useUser() {
  const { auth, isReady } = useAuth();

  return useQuery({
    queryKey: ["user", auth?.user?.id],
    queryFn: async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) {
        if (response.status === 401) {
          return null;
        }
        throw new Error("Failed to fetch user");
      }
      const data = await response.json();
      return data.profile;
    },
    enabled: isReady && !!auth,
  });
}
