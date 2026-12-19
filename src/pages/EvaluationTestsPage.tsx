import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEO from "@/components/SEO";
import Reveal from "@/components/site/Reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { ClipboardList, ChevronLeft, BookOpen } from "lucide-react";

interface ExamCategory {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  order_index: number;
}

interface CategoryWithCount extends ExamCategory {
  examsCount: number;
}

const EvaluationTestsPage = () => {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("exam_categories")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });

      if (categoriesError) throw categoriesError;

      // Fetch exam counts for each category
      const categoriesWithCounts = await Promise.all(
        (categoriesData || []).map(async (category) => {
          const { count } = await supabase
            .from("exams")
            .select("*", { count: "exact", head: true })
            .eq("category_id", category.id)
            .eq("is_public", true);

          return {
            ...category,
            examsCount: count || 0,
          };
        })
      );

      setCategories(categoriesWithCounts);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const getIconComponent = (iconName: string | null) => {
    // Default icon
    return <ClipboardList className="h-8 w-8" />;
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <SEO
        title="اختبارات تقييم المستوى"
        description="اختبارات تقييم مستوى مجانية من رواسخ لقياس مهاراتك وتحديد نقطة البداية المناسبة في مسارك التعليمي."
        path="/evaluation-tests"
        keywords={["اختبار تحديد مستوى", "تقييم مهارات", "اختبار مجاني", "رواسخ"]}
      />
      <Header />
      
      <main>
        <section className="relative overflow-hidden border-b border-border/70 bg-paper">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(80% 90% at 90% 0%, hsl(var(--primary) / 0.10) 0%, transparent 60%), radial-gradient(60% 70% at 0% 100%, hsl(var(--gold) / 0.12) 0%, transparent 65%)",
            }}
            aria-hidden
          />
          <div className="pattern-lattice pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
          <div className="shell relative z-10 py-10 lg:py-14">
            <div className="mx-auto max-w-2xl text-center">
              <Reveal>
                <h1 className="text-balance text-3xl font-bold leading-[1.45] text-foreground md:text-5xl">
                  اختبارات التقييم
                </h1>
              </Reveal>
              <Reveal delay={90}>
                <div className="rule-gold mx-auto" aria-hidden />
                <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-8 text-foreground/70 md:text-lg">
                  اختبر مستواك في مختلف المجالات واكتشف نقاط القوة والضعف لديك
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="section-y">
          <div className="shell">
            {/* Categories Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-8 w-8 rounded-full mb-2" />
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-full mt-2" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-10 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : categories.length === 0 ? (
              <Reveal>
              <Card className="text-center py-16">
                <CardContent>
                  <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold text-foreground mb-2">لا توجد تصنيفات متاحة</h3>
                  <p className="text-muted-foreground">
                    لم يتم إضافة أي تصنيفات لاختبارات التقييم بعد
                  </p>
                </CardContent>
              </Card>
              </Reveal>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categories.map((category, index) => (
                  <Reveal key={category.id} delay={Math.min(index, 5) * 60} className="h-full">
                  <Card className="h-full flex flex-col hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 rounded-full bg-primary/10 text-primary">
                          {getIconComponent(category.icon)}
                        </div>
                        <Badge variant="secondary">
                          {category.examsCount} اختبار
                        </Badge>
                      </div>
                      <CardTitle className="text-xl">{category.name}</CardTitle>
                      {category.description && (
                        <CardDescription className="line-clamp-2">
                          {category.description}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="mt-auto">
                      <Button asChild className="w-full gap-2">
                        <Link to={`/evaluation-tests/${category.id}`}>
                          عرض الاختبارات
                          <ChevronLeft className="h-4 w-4" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default EvaluationTestsPage;
