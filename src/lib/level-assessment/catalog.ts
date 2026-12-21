import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  Compass,
  Flag,
  GraduationCap,
  Handshake,
  HeartPulse,
  Lightbulb,
  MessageCircle,
  Presentation,
  Route,
  Timer,
} from "lucide-react";

import comArt from "@/assets/level-assessment/com.svg";
import leadArt from "@/assets/level-assessment/lead.svg";
import timeArt from "@/assets/level-assessment/time.svg";
import creArt from "@/assets/level-assessment/cre.svg";
import presArt from "@/assets/level-assessment/pres.svg";
import eqArt from "@/assets/level-assessment/eq.svg";
import negArt from "@/assets/level-assessment/neg.svg";
import planArt from "@/assets/level-assessment/plan.svg";
import trnArt from "@/assets/level-assessment/trn.svg";
import consArt from "@/assets/level-assessment/cons.svg";

export interface AssessmentMeta {
  /** Short domain label shown above the card title. */
  domain: string;
  /** One-line promise describing what the test measures. */
  tagline: string;
  /** Three concise sub-skills covered by the test. */
  skills: [string, string, string];
  icon: LucideIcon;
  image: string;
  imageAlt: string;
}

/**
 * Presentation layer for the ten public level-assessment banks. Keyed by the
 * bank's `skill_code`; copy and artwork stay here so the question bank JSON
 * remains untouched.
 */
export const assessmentMeta: Record<string, AssessmentMeta> = {
  COM: {
    domain: "مهارات التواصل",
    tagline: "استمع بعمق، وعبّر بوضوح، وابنِ علاقات عمل أكثر تأثيرًا.",
    skills: ["الإصغاء الفعّال", "لغة الجسد", "الحوارات الصعبة"],
    icon: MessageCircle,
    image: comArt,
    imageAlt: "رسم توضيحي لشخصين في حوار واعٍ مع فقاعات حديث وموجات إنصات",
  },
  LEAD: {
    domain: "القيادة والتأثير",
    tagline: "قد الاتجاه، وألهم فريقك، وقُد التغيير بثقة ووضوح.",
    skills: ["الرؤية والاتجاه", "تمكين الفريق", "قيادة التغيير"],
    icon: Flag,
    image: leadArt,
    imageAlt: "رسم توضيحي لقائد يرفع راية ذهبية على القمة بينما يصعد فريقه الدرجات",
  },
  TIME: {
    domain: "إدارة الوقت",
    tagline: "رتّب أولوياتك، واحمِ تركيزك، وأنجز ما يهم فعلًا.",
    skills: ["تحديد الأولويات", "حماية التركيز", "التفويض"],
    icon: Timer,
    image: timeArt,
    imageAlt: "رسم توضيحي لساعة وساعة رملية وبطاقات أولويات مرتبة",
  },
  CRE: {
    domain: "التفكير الإبداعي",
    tagline: "حوّل التحديات إلى أفكار مبتكرة وحلول قابلة للتنفيذ.",
    skills: ["تحليل المشكلة", "توليد الأفكار", "التنفيذ والتجريب"],
    icon: Lightbulb,
    image: creArt,
    imageAlt: "رسم توضيحي لمصباح فكرة مضيء من قطع أحجية ومسار متشابك يتحول إلى سهم ذهبي",
  },
  PRES: {
    domain: "العرض والإلقاء",
    tagline: "حضّر عرضًا مقنعًا وقدّمه بحضور يبقى في الأذهان.",
    skills: ["تحليل الجمهور", "بناء المحتوى", "الإلقاء والتفاعل"],
    icon: Presentation,
    image: presArt,
    imageAlt: "رسم توضيحي لمتحدث واثق يعرض شرائح أمام جمهور",
  },
  EQ: {
    domain: "الذكاء العاطفي",
    tagline: "افهم مشاعرك، ونظّم انفعالاتك، وتواصل بتعاطف واتزان.",
    skills: ["الوعي بالذات", "تنظيم الانفعالات", "التعاطف"],
    icon: HeartPulse,
    image: eqArt,
    imageAlt: "رسم توضيحي لميزان متوازن يحمل قلبًا ودماغًا مع شمس ونبتة",
  },
  NEG: {
    domain: "التفاوض والإقناع",
    tagline: "حقّق مصالحك بإقناع وذكاء، وأدر الخلافات بهدوء.",
    skills: ["التحضير للتفاوض", "الإقناع", "إدارة الخلاف"],
    icon: Handshake,
    image: negArt,
    imageAlt: "رسم توضيحي لشخصين على ضفتين يربط بينهما جسر ذهبي ومصافحة",
  },
  PLAN: {
    domain: "التخطيط والإدارة",
    tagline: "ارسم خريطة واضحة لأهدافك ومواردك ومخاطرك.",
    skills: ["التخطيط الاستراتيجي", "توزيع المسؤوليات", "المتابعة والمخاطر"],
    icon: Route,
    image: planArt,
    imageAlt: "رسم توضيحي لخريطة مطوية يتتبعها مسار ذهبي نحو راية هدف، وبجوارها بوصلة ودبوس تحديد ومفكرة مهام وقلم على مكتب",
  },
  TRN: {
    domain: "التدريب ونقل المعرفة",
    tagline: "صمّم تجربة تدريبية تُلهم المتدربين وتنقل المعرفة.",
    skills: ["تحليل الاحتياج", "أساليب التيسير", "قياس أثر التدريب"],
    icon: GraduationCap,
    image: trnArt,
    imageAlt: "رسم توضيحي لمدرّب يشرح على لوحة بينما يتلقى المتدربون المعرفة",
  },
  CONS: {
    domain: "الاستشارات والتوجيه",
    tagline: "وجّه عملاءك بأسئلة قوية ورؤية واضحة وقرارات واعية.",
    skills: ["بناء العلاقة", "التشخيص", "الأسئلة القوية"],
    icon: Compass,
    image: consArt,
    imageAlt: "رسم توضيحي لمستشار ومستفيد في جلسة توجيه حول طاولة عليها بوصلة",
  },
};

/** Safe presentation fallback if a new skill bank is added before its card copy. */
export const fallbackAssessmentMeta = (title: string, skills: string[]): AssessmentMeta => ({
  domain: "اختبار مهارات",
  tagline: "أسئلة متدرجة تقيس مهاراتك وتوضّح نقاط قوتك ومجالات تطويرك.",
  skills: [
    skills[0] ?? "تحليل الموقف",
    skills[1] ?? "اتخاذ القرار",
    skills[2] ?? "التطوير المستمر",
  ],
  icon: ClipboardList,
  image: comArt,
  imageAlt: `رسم توضيحي لاختبار ${title}`,
});
