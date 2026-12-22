import { useState } from "react";
import { Loader2, Store } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useStoreEnabled } from "@/hooks/useStoreEnabled";

const StoreVisibilityCard = () => {
  const { storeEnabled, isLoading, setStoreEnabled } = useStoreEnabled();
  const [saving, setSaving] = useState(false);

  const handleChange = async (checked: boolean) => {
    setSaving(true);
    try {
      await setStoreEnabled(checked);
      toast.success(
        checked
          ? "تم فتح المتجر — أصبح ظاهرًا للزوار"
          : "تم إغلاق المتجر — لن يظهر للزوار"
      );
    } catch (error: any) {
      toast.error(error?.message || "تعذر تحديث حالة المتجر");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="h-5 w-5" />
          ظهور المتجر في الموقع
        </CardTitle>
        <CardDescription>
          عند الإغلاق يختفي رابط المتجر من القائمة الرئيسية وتُغلق صفحة المتجر وصفحات المنتجات تلقائيًا.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
          <div className="space-y-1">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {storeEnabled ? "المتجر مفتوح" : "المتجر مغلق"}
              <Badge variant={storeEnabled ? "default" : "secondary"}>
                {storeEnabled ? "ظاهر للزوار" : "مخفي عن الجميع"}
              </Badge>
            </p>
            <p className="text-sm text-muted-foreground">
              {storeEnabled
                ? "يمكن للزوار تصفح المنتجات وإضافتها للسلة."
                : "لا يمكن الوصول إلى صفحة المتجر أو صفحات المنتجات."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <Switch
              checked={storeEnabled}
              onCheckedChange={handleChange}
              disabled={isLoading || saving}
              aria-label="تفعيل أو إغلاق المتجر"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StoreVisibilityCard;
