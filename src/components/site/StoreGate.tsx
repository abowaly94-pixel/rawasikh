import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useStoreEnabled } from "@/hooks/useStoreEnabled";
import { useAuth } from "@/hooks/useAuth";

/**
 * Wraps storefront routes. When the store is disabled in site settings,
 * visitors are redirected home. Admins / staff with site_settings permission
 * can still preview the store.
 */
const StoreGate = ({ children }: { children: React.ReactNode }) => {
  const { storeEnabled, isLoading } = useStoreEnabled();
  const { userRole, hasPermission } = useAuth();
  const canPreview = userRole === "admin" || hasPermission("site_settings");

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!storeEnabled && !canPreview) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default StoreGate;
