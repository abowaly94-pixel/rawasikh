import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Lock, Home } from "lucide-react";
import rawasikhLogo from "@/assets/rawasikh-logo.png";
import Reveal from "@/components/site/Reveal";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase يضع التوكن في الـ hash ويُنشئ جلسة تلقائياً عبر detectSessionInUrl
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasRecoverySession(true);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setHasRecoverySession(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: "كلمة مرور ضعيفة", description: "يجب أن تكون 6 أحرف على الأقل.", variant: "destructive" });
      return;
    }
    if (password !== confirm) {
      toast({ title: "غير متطابقتين", description: "كلمتا المرور غير متطابقتين.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast({ title: "حدث خطأ", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "تم بنجاح", description: "تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن." });
        await supabase.auth.signOut();
        navigate("/auth");
      }
    } catch (err: any) {
      toast({ title: "حدث خطأ", description: err?.message || "تعذر التحديث", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink p-4 py-10" dir="rtl">
      <div className="pattern-lattice-light pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(80% 90% at 90% 0%, hsl(var(--primary) / 0.28) 0%, transparent 55%), radial-gradient(60% 70% at 0% 100%, hsl(var(--gold) / 0.16) 0%, transparent 60%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full blur-3xl"
        style={{ background: "hsl(var(--primary) / 0.28)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 start-1/4 h-64 w-64 rounded-full blur-3xl"
        style={{ background: "hsl(var(--gold) / 0.16)" }}
        aria-hidden
      />

      <div className="relative z-10 w-full max-w-md space-y-5">
        <Reveal variant="scale">
        <Card className="auth-card overflow-hidden shadow-2xl shadow-black/30">
          <div className="h-1 bg-gradient-to-r from-primary via-gold to-primary" aria-hidden />
          <CardHeader className="text-center">
            <Link to="/" className="group relative z-10 mb-2 mx-auto flex w-full max-w-md items-center justify-center">
              <span className="flex w-full items-center justify-center rounded-[15px] bg-white px-6 py-8 shadow-sm">
                <img
                  src={rawasikhLogo}
                  alt="رواسخ"
                  className="h-20 w-auto transition-transform group-hover:scale-105"
                />
              </span>
            </Link>
            <CardTitle className="text-2xl font-bold">إعادة تعيين كلمة المرور</CardTitle>
            <CardDescription>
              {hasRecoverySession
                ? "أدخل كلمة المرور الجديدة لحسابك."
                : "جارٍ التحقق من رابط إعادة التعيين..."}
            </CardDescription>
            <div className="rule-gold mx-auto" aria-hidden />
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password" className="flex items-center gap-2 justify-end">
                  <Lock className="h-4 w-4" />
                  كلمة المرور الجديدة
                </Label>
                <PasswordInput
                  id="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  dir="ltr"
                  disabled={!hasRecoverySession}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="flex items-center gap-2 justify-end">
                  <Lock className="h-4 w-4" />
                  تأكيد كلمة المرور
                </Label>
                <PasswordInput
                  id="confirm-password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  dir="ltr"
                  disabled={!hasRecoverySession}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading || !hasRecoverySession}>
                {isLoading ? "جارٍ الحفظ..." : "تحديث كلمة المرور"}
              </Button>
            </form>
          </CardContent>
        </Card>
        </Reveal>
        <Reveal delay={150}>
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-gold transition-colors">
            <Home className="h-4 w-4" />
            العودة للرئيسية
          </Link>
        </div>
        </Reveal>
      </div>
    </div>
  );
};

export default ResetPassword;
