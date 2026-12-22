import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useStoreEnabled } from "@/hooks/useStoreEnabled";

/**
 * Wraps storefront routes. When the store is disabled in site settings,
 * everyone (including admins) is redirected home, so the hidden store can
 * never be reached from public links such as "browse store".
 */
const StoreGate = ({ children }: { children: React.ReactNode }) => {
  const { storeEnabled, isLoading } = useStoreEnabled();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!storeEnabled) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default StoreGate;
