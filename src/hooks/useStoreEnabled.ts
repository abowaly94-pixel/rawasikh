import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const STORE_ENABLED_KEY = "store_enabled";
export const STORE_ENABLED_QUERY_KEY = ["site_setting", STORE_ENABLED_KEY] as const;

// Missing setting => store is enabled (backwards compatible)
export const parseStoreEnabled = (value: string | null | undefined): boolean =>
  value !== "false";

export const useStoreEnabled = () => {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: STORE_ENABLED_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", STORE_ENABLED_KEY)
        .maybeSingle();
      if (error) throw error;
      return parseStoreEnabled(data?.setting_value as string | null);
    },
    staleTime: 60 * 1000,
  });

  const setStoreEnabled = async (enabled: boolean) => {
    const { error } = await supabase
      .from("site_settings")
      .upsert(
        { setting_key: STORE_ENABLED_KEY, setting_value: enabled ? "true" : "false" },
        { onConflict: "setting_key" }
      );
    if (error) throw error;
    queryClient.setQueryData(STORE_ENABLED_QUERY_KEY, enabled);
    await queryClient.invalidateQueries({ queryKey: STORE_ENABLED_QUERY_KEY });
  };

  return { storeEnabled: data ?? true, isLoading, setStoreEnabled };
};
