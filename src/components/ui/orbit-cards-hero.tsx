import { useId, useLayoutEffect, useMemo, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getSmoothScroll } from "@/lib/smoothScroll";
import heroScholar from "@/assets/hero-scholar.jpg";
import expertTeacher from "@/assets/expert-teacher.jpg";
import individualLearning from "@/assets/individual-learning.jpg";
import serviceAcademic from "@/assets/services/service-academic.jpg";
import serviceDigital from "@/assets/services/service-digital-solutions.jpg";
import serviceTraining from "@/assets/services/service-training.jpg";
import serviceTranslation from "@/assets/services/service-translation.jpg";

/* -------------------------------------------------------------------------- */
/*  Copy                                                                       */
/* -------------------------------------------------------------------------- */

type OrbitLanguage = "ar" | "en" | "fr" | "ur";

type RingLabel = { title: string; desc: string };

type OrbitCopy = {
  badge: string;
  imageAlt: string;
  cardLeftTitle: string;
  cardLeftBody: string;
  cardRightTitle: string;
  cardRightBody: string;
  trustTitle: string;
  calmTitle: string;
  panels: RingLabel[];
};

const ORBIT_COPY: Record<OrbitLanguage, OrbitCopy> = {
  ar: {
    badge: "RAWASIKH • KNOWLEDGE • GROWTH •",
    imageAlt: "طالب من رواسخ يحمل كتبه",
    cardLeftTitle: "مسار واضح\nمن أول خطوة",
    cardLeftBody: "حتى الإنجاز.",
    cardRightTitle: "خبراء بجانبك\nطوال الرحلة",
    cardRightBody: "دعم ومتابعة.",
    trustTitle: "شراكات تعليمية\nمع مدارس وجامعات",
    calmTitle: "تعلّم بثقة\nبخطى راسخة.",
    panels: [
      { title: "التدريب", desc: "برامج معتمدة" },
      { title: "التعلّم", desc: "خطوة بخطوة" },
      { title: "التخطيط", desc: "مسار واضح" },
      { title: "المتابعة", desc: "تقدّم مستمر" },
      { title: "الشهادة", desc: "إنجاز موثّق" },
      { title: "الدعم", desc: "فريق متخصص" },
    ],
  },
  en: {
    badge: "RAWASIKH • KNOWLEDGE • GROWTH •",
    imageAlt: "A Rawasikh learner holding books",
    cardLeftTitle: "A clear path\nfrom the first step",
    cardLeftBody: "to completion.",
    cardRightTitle: "Experts beside you\nall the way",
    cardRightBody: "Support and follow-up.",
    trustTitle: "Educational partnerships\nwith schools and universities",
    calmTitle: "Learn with confidence.\nGrow with solid roots.",
    panels: [
      { title: "Training", desc: "Accredited programs" },
      { title: "Learning", desc: "Step by step" },
      { title: "Planning", desc: "A clear path" },
      { title: "Follow-up", desc: "Steady progress" },
      { title: "Certificate", desc: "Verified achievement" },
      { title: "Support", desc: "A specialist team" },
    ],
  },
  fr: {
    badge: "RAWASIKH • SAVOIR • CROISSANCE •",
    imageAlt: "Un apprenant Rawasikh tenant ses livres",
    cardLeftTitle: "Un parcours clair\ndès le premier pas",
    cardLeftBody: "jusqu'à la réussite.",
    cardRightTitle: "Des experts à vos côtés\nà chaque étape",
    cardRightBody: "Suivi et accompagnement.",
    trustTitle: "Partenariats éducatifs\navec écoles et universités",
    calmTitle: "Apprenez avec confiance.\nDes racines solides.",
    panels: [
      { title: "Formation", desc: "Programmes certifiés" },
      { title: "Apprentissage", desc: "Pas à pas" },
      { title: "Planification", desc: "Un chemin clair" },
      { title: "Suivi", desc: "Progrès continu" },
      { title: "Certificat", desc: "Réussite attestée" },
      { title: "Soutien", desc: "Équipe spécialisée" },
    ],
  },
  ur: {
    badge: "RAWASIKH • KNOWLEDGE • GROWTH •",
    imageAlt: "کتابیں تھامے رواسخ کا ایک طالب علم",
    cardLeftTitle: "واضح راستہ\nپہلے قدم سے",
    cardLeftBody: "کامیابی تک۔",
    cardRightTitle: "ماہرین آپ کے ساتھ\nہر مرحلے پر",
    cardRightBody: "مدد اور پیروی۔",
    trustTitle: "تعلیمی شراکتیں\nاسکولوں اور جامعات کے ساتھ",
    calmTitle: "اعتماد سے سیکھیں۔\nمضبوط بنیادوں کے ساتھ۔",
    panels: [
      { title: "تربیت", desc: "معتبر پروگرام" },
      { title: "سیکھنا", desc: "قدم بہ قدم" },
      { title: "منصوبہ بندی", desc: "واضح راستہ" },
      { title: "پیروی", desc: "مسلسل پیش رفت" },
      { title: "سند", desc: "تصدیق شدہ کامیابی" },
      { title: "معاونت", desc: "ماہر ٹیم" },
    ],
  },
};

const SUPPORTED_LANGUAGES: OrbitLanguage[] = ["ar", "en", "fr", "ur"];

/* -------------------------------------------------------------------------- */
/*  Assets                                                                     */
/* -------------------------------------------------------------------------- */

const CARD_AVATARS = [expertTeacher, heroScholar, serviceAcademic];
const TRUST_AVATARS = [expertTeacher, heroScholar, serviceAcademic, individualLearning];

const TILE_IMAGES = {
  library: serviceDigital,
  books: serviceTranslation,
  study: individualLearning,
  training: serviceTraining,
} as const;

/* -------------------------------------------------------------------------- */
/*  Ring layout                                                                */
/* -------------------------------------------------------------------------- */

type RingPanel = {
  angle: number;
  arc: number;
  y: number;
  height: number;
  kind: "card" | "tile" | "drk" | "glass";
  icon?: string;
  label?: number;
  image?: keyof typeof TILE_IMAGES;
  imagePosition?: string;
  texture?: string;
};

// [angle, arc, y, height, kind, content]
const PANEL_LAYOUT: RingPanel[] = [
  { angle: -18.1, arc: 33.5, y: -34.3, height: 84.2, kind: "card", icon: "ic-g", label: 0, texture: TILE_IMAGES.books },
  { angle: -4.9, arc: 29.2, y: 102, height: 74.5, kind: "card", icon: "ic-p", label: 1 },
  { angle: 47.3, arc: 38.9, y: 43.6, height: 74.1, kind: "card", icon: "ic-o", label: 2 },
  { angle: -41.5, arc: 29.6, y: 86.4, height: 89.7, kind: "tile", image: "study" },
  { angle: 44.3, arc: 29, y: 157.6, height: 75.6, kind: "tile", image: "library", imagePosition: "70% 100%" },
  { angle: -103.8, arc: 24, y: -30, height: 92, kind: "card", icon: "ic-b", label: 3 },
  { angle: 112.6, arc: 20.8, y: -22, height: 90, kind: "tile", image: "training", imagePosition: "50% 55%" },
  { angle: -105.2, arc: 21, y: 90.9, height: 73, kind: "tile", image: "books" },
  { angle: -127.3, arc: 16, y: 72.5, height: 78, kind: "glass" },
  { angle: 115.5, arc: 25, y: 120, height: 70, kind: "card", icon: "ic-k", label: 4 },
  { angle: 150, arc: 22, y: -30, height: 92, kind: "card", icon: "ic-t", label: 5 },
  { angle: 178, arc: 26, y: 70, height: 84, kind: "tile", image: "study" },
  { angle: -150, arc: 22, y: -25, height: 100, kind: "glass" },
  { angle: -175, arc: 18, y: 150, height: 50, kind: "glass" },
];

/* -------------------------------------------------------------------------- */
/*  CSS                                                                        */
/* -------------------------------------------------------------------------- */

const CSS = `
:where(.oh *){box-sizing:border-box;margin:0;padding:0}
.oh{position:relative;width:100%;height:calc(981px * var(--oh-s,1));overflow:hidden;background:
  radial-gradient(52% 42% at 50% 16%,rgba(31,69,173,.055),transparent 70%),
  radial-gradient(34% 30% at 88% 30%,rgba(216,178,108,.16),transparent 72%),
  radial-gradient(30% 26% at 8% 38%,rgba(216,178,108,.1),transparent 72%),
  #fbfaf7;border-bottom:1px solid #e9e3d7}
.oh .oh-stage{position:absolute;left:0;top:0;width:1440px;height:981px;transform:scale(var(--oh-s,1));transform-origin:0 0;font-family:"Cairo",Inter,system-ui,sans-serif;color:#111;-webkit-font-smoothing:antialiased;line-height:normal;letter-spacing:normal;text-align:start;font-weight:400;direction:inherit}
.oh a{color:inherit;text-decoration:none}
.oh .abs{position:absolute}

/* headline */
.oh .h1{left:0;right:0;top:64px;text-align:center;color:#101828}
.oh .h1 .l1{display:block;font-weight:800;font-size:150px;line-height:148px;letter-spacing:-.055em;color:#0e1b33}
.oh .h1 .l2{display:block;margin-top:32px;font-weight:700;font-size:52px;line-height:66px;letter-spacing:-.025em;color:#1f45ad}
.oh .sub{left:50%;top:320px;width:800px;max-width:calc(100% - 120px);transform:translateX(-50%);text-align:center;font-size:16px;line-height:27px;font-weight:500;color:#6f6e69;letter-spacing:0}
.oh .sub span{display:inline}

/* actions */
.oh .btnrow{left:0;right:0;top:406px;display:flex;align-items:center;justify-content:center;gap:16px}
.oh .btn{height:50px;border-radius:25px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:15px;font-weight:700;letter-spacing:-.01em;cursor:pointer;white-space:nowrap}
.oh .btn svg{width:12px;height:12px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .go{width:220px;background:#1f45ad;color:#fff;box-shadow:0 14px 30px -14px rgba(31,69,173,.65)}
.oh .go:hover{background:#193a96}
.oh .go:hover svg{transform:translateX(3px)}
.oh .watch{width:168px;background:#fdfcfa;color:#17233d;box-shadow:inset 0 0 0 1px #e6e1d6,0 6px 18px -12px rgba(0,0,0,.18)}
.oh .watch i{width:21px;height:21px;border-radius:50%;background:#1f45ad;display:grid;place-items:center}
.oh .watch i svg{width:8px;height:8px;margin-inline-start:1.5px}
.oh[dir="rtl"] .go svg{transform:scaleX(-1)}
.oh[dir="rtl"] .go:hover svg{transform:scaleX(-1) translateX(3px)}

/* centre: the learner in the orbit of service cards */
.oh .manhalo{left:420px;top:452px;width:600px;height:500px;border-radius:50%;background:radial-gradient(circle at 50% 42%,rgba(216,178,108,.26),rgba(31,69,173,.08) 48%,transparent 70%);filter:blur(18px)}
.oh .scene{left:0;top:0;width:1440px;height:981px;perspective:1980px;perspective-origin:907px 747px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .man{position:absolute;left:505px;top:492px;width:430px;height:540px;max-width:none;object-fit:cover;object-position:50% 0%;border-radius:215px 215px 0 0;border:1px solid rgba(197,154,75,.55);box-shadow:inset 0 0 0 8px rgba(251,250,247,.58),0 34px 70px -42px rgba(14,27,51,.5);-webkit-mask-image:linear-gradient(to bottom,#000 76%,transparent 100%);mask-image:linear-gradient(to bottom,#000 76%,transparent 100%);filter:saturate(.96) contrast(1.02);transform:translateZ(0)}
.oh .ringwrap{position:absolute;left:729px;top:689px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.7deg) rotateZ(-2.8deg)}
.oh .spin,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(30,30,30,.15);clip-path:inset(0 0 50% 0)}
.oh .st{position:absolute;overflow:hidden;transition:opacity .5s}
.oh .pn{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden;direction:inherit;background:#ebebe9;transition:box-shadow .5s ease}
.oh .pn.glass{box-shadow:inset 0 0 0 1px #fff,inset 0 -14px 24px rgba(0,0,0,.04)}
.oh .pn.tile{box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .5s ease}
.oh .pn.glass .ct{background:linear-gradient(100deg,#efefed,#f8f8f7 42%,#e3e3e1)}
.oh .pn.tile .ct{background-size:cover;background-position:center;background-repeat:no-repeat}
.oh .pn.drk .ct{background:linear-gradient(90deg,#2c2c2c,#8d8d8d 65%,#d9d9d7)}
.oh .bk .pn .ct{opacity:0}
.oh .bk .pn,.oh .bk .pn.tile,.oh .bk .pn.drk{box-shadow:none}
.oh .pn i{position:absolute;left:20px;top:50%;width:27px;height:27px;margin-top:-13.5px;border-radius:8px;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}
.oh .pn i svg{width:13px;height:13px;fill:none;stroke:#22304d;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.oh .pn b{position:absolute;left:58px;right:6px;font-size:19.5px;font-weight:700;letter-spacing:0;color:#191919;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oh .pn small{position:absolute;left:58px;right:6px;font-size:10.4px;color:#6f6e69;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oh[dir="rtl"] .pn i{left:auto;right:20px}
.oh[dir="rtl"] .pn b,.oh[dir="rtl"] .pn small{left:6px;right:58px;text-align:right}
.oh .ic-g{background:linear-gradient(150deg,#f8e7bd,#d8b26c)}
.oh .ic-p{background:linear-gradient(150deg,#d9e1ff,#8fa8ee)}
.oh .ic-o{background:linear-gradient(150deg,#ffe0bd,#e9a35e)}
.oh .ic-b{background:linear-gradient(150deg,#c7dbff,#6e96ea)}
.oh .ic-k{background:linear-gradient(150deg,#f7d7c9,#d99a7d)}
.oh .ic-t{background:linear-gradient(150deg,#c7ece1,#58b69d)}
.oh .lines{left:0;top:0;width:1440px;height:981px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:#d3cbbc;stroke-width:1.1}
.oh .lines .pulse{stroke:#b58c45;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}
.oh[dir="rtl"] .lines{transform:scaleX(-1)}

/* floating cards */
.oh .card{position:absolute;border-radius:24px;background:#fdfdfc;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 0 0 1px rgba(0,0,0,.035),0 22px 40px -22px rgba(40,35,25,.28)}
.oh .cardL{left:110px;top:264px;width:201px;height:197px;transform:rotate(-6deg)}
.oh .cardR{left:1137px;top:366px;width:187px;height:185px;transform:rotate(8deg);border-radius:22px}
.oh .cardL .wave{position:absolute;left:30px;top:31px;width:33px;height:33px;border-radius:50%;background:#f0efec;display:flex;align-items:center;justify-content:center;gap:2.4px}
.oh .wave b{width:2px;border-radius:2px;background:#1f45ad;animation:oh-eq 1.2s ease-in-out infinite}
.oh .wave b:nth-child(1){height:5px;animation-delay:-.2s}.oh .wave b:nth-child(2){height:11px;animation-delay:-.5s}.oh .wave b:nth-child(3){height:16px;animation-delay:-.1s}.oh .wave b:nth-child(4){height:11px;animation-delay:-.7s}.oh .wave b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .card h4{font-size:17.5px;line-height:21px!important;font-weight:700;letter-spacing:0;color:#151515}
.oh .card p{font-size:13.5px;line-height:17px;color:#6f6e69;letter-spacing:0;margin-top:8px}
.oh .card > .float{display:flex;flex-direction:column;padding:78px 31px 20px}
.oh .cardR > .float{padding:74px 25px 20px 27px}
.oh .stack{position:absolute;left:30px;top:26px;display:flex}
.oh .stack i{width:30px;height:30px;border-radius:50%;background:#ccc center/cover;box-shadow:0 0 0 2px #fdfdfc;margin-right:-8px;filter:grayscale(.2)}
.oh .stack i.plus{background:#fff;display:grid;place-items:center;font-style:normal;font-size:17px;font-weight:400;color:#222;box-shadow:0 4px 12px -4px rgba(0,0,0,.18),0 0 0 2px #fdfdfc;filter:none}
.oh[dir="rtl"] .cardL{left:auto;right:110px;transform:rotate(6deg)}
.oh[dir="rtl"] .cardR{left:auto;right:1137px;transform:rotate(-8deg)}
.oh[dir="rtl"] .cardL .wave{left:auto;right:30px}
.oh[dir="rtl"] .stack{left:auto;right:30px}
.oh[dir="rtl"] .stack i{margin-right:0;margin-left:-8px}
.oh[dir="rtl"] .cardL h4,.oh[dir="rtl"] .cardL p{text-align:right}
.oh[dir="rtl"] .cardR h4,.oh[dir="rtl"] .cardR p{text-align:right}
.oh[dir="rtl"] .card h4{font-size:17.5px;line-height:24px!important}
.oh[dir="rtl"] .card > .float{padding-top:74px;padding-bottom:16px}
.oh[dir="rtl"] .cardR > .float{padding-top:64px;padding-bottom:16px}
.oh[data-lang="ur"] .card h4{font-size:16.5px;line-height:22px!important}
.oh[data-lang="ur"] .card p{font-size:13px;line-height:16px;margin-top:6px}
.oh[dir="ltr"] .card > .float{padding:72px 31px 14px}
.oh[dir="ltr"] .cardR > .float{padding:64px 25px 14px 27px}
.oh[dir="ltr"] .card h4{font-size:16px;line-height:19px!important}
.oh[dir="ltr"] .card p{font-size:12.6px;line-height:16px;margin-top:6px}

/* badge */
.oh .badge{left:1265px;top:165px;width:90px;height:90px}
.oh .badge .orb{width:90px;height:90px;direction:ltr;animation:oh-spin 22s linear infinite}
.oh .badge text{font-family:"Cairo",Inter,sans-serif;font-size:8.2px;font-weight:700;letter-spacing:.18em;fill:#6b604d}
.oh .badge .star{position:absolute;left:30.5px;top:30.5px;width:29px;height:29px}
.oh[dir="rtl"] .badge{left:85px;right:auto}

/* corners */
.oh .tl-line{left:96px;top:731px;width:29px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .trusted{left:96px;top:747px;font-size:15.5px;line-height:19.5px;color:#6f6e69;letter-spacing:0}
.oh .avs{left:96px;top:803px;display:flex}
.oh .avs i{width:32px;height:32px;border-radius:50%;background:#bbb center/cover;box-shadow:0 0 0 2.5px #fbfaf7;margin-right:-8px;filter:grayscale(.15)}
.oh .avs i.plus{background:#fff;display:grid;place-items:center;font-style:normal;font-size:20px;font-weight:400;color:#1d1d1d;box-shadow:0 6px 16px -6px rgba(0,0,0,.22),0 0 0 2.5px #fbfaf7;filter:none}
.oh .br-star{left:1271px;top:771px;width:22px;height:24px}
.oh .br-line{left:1224px;top:814px;width:28px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .calm{left:1270px;top:810px;font-size:16.2px;line-height:18.5px;color:#6f6e69;letter-spacing:0}
.oh[dir="rtl"] .tl-line{left:auto;right:96px}
.oh[dir="rtl"] .trusted{left:auto;right:96px;text-align:right}
.oh[dir="rtl"] .avs{left:auto;right:96px}
.oh[dir="rtl"] .avs i{margin-right:0;margin-left:-8px}
.oh[dir="rtl"] .br-star{left:96px;right:auto}
.oh[dir="rtl"] .br-line{left:96px;right:auto;top:790px}
.oh[dir="rtl"] .calm{left:96px;right:auto;text-align:left}

/* motion */
@keyframes oh-rise{from{opacity:0;translate:0 18px;filter:blur(12px)}to{opacity:1;translate:0 0;filter:blur(0)}}
@keyframes oh-head{from{opacity:0;transform:translateY(70px) scale(.96);filter:blur(14px)}to{opacity:1;transform:none;filter:none}}
@keyframes oh-popL{from{opacity:0;transform:rotate(-16deg) translate(-30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(-6deg);filter:none}}
@keyframes oh-popR{from{opacity:0;transform:rotate(18deg) translate(30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(8deg);filter:none}}
@keyframes oh-popL-rtl{from{opacity:0;transform:rotate(16deg) translate(30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(6deg);filter:none}}
@keyframes oh-popR-rtl{from{opacity:0;transform:rotate(-18deg) translate(-30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(-8deg);filter:none}}
@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes oh-pulse{0%{stroke-dashoffset:26;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
@keyframes oh-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes oh-ringin{from{transform:translateY(60px) scale(.72)}to{transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

.oh .h1 .l1{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .25s both}
.oh .h1 .l2{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .42s both}
.oh .sub{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .62s both}
.oh .go{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .78s both}
.oh .watch{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .86s both}
.oh .man{animation:oh-head 1.5s cubic-bezier(.2,.8,.2,1) .45s both}
.oh .ringwrap{animation:oh-ringin 1.8s cubic-bezier(.2,.8,.2,1) .7s both}
.oh .st,.oh .path{animation:oh-facein 1.2s ease .9s both}
.oh .cardL{animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both}
.oh .cardR{animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both}
.oh[dir="rtl"] .cardL{animation-name:oh-popL-rtl}
.oh[dir="rtl"] .cardR{animation-name:oh-popR-rtl}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2.2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.6s infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit}
.oh .lines .base{stroke-dasharray:var(--len);animation:oh-draw 1.3s cubic-bezier(.5,0,.2,1) 1.5s both}
.oh .badge{animation:oh-pop .9s cubic-bezier(.2,1.3,.4,1) 1s both}
.oh .badge .star,.oh .br-star{animation:oh-twinkle 4s ease-in-out 2s infinite}
.oh .corner{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) 1.25s both}
.oh .avs i{animation:oh-pop .6s cubic-bezier(.2,1.4,.4,1) both}
.oh .avs i:nth-child(1){animation-delay:1.4s}.oh .avs i:nth-child(2){animation-delay:1.48s}.oh .avs i:nth-child(3){animation-delay:1.56s}.oh .avs i:nth-child(4){animation-delay:1.64s}.oh .avs i:nth-child(5){animation-delay:1.74s}

/* screenshots and ?still: show the settled design */
.oh.still *,.oh.still *::before{animation:none!important}
.oh.still .lines .pulse{display:none}
@media (prefers-reduced-motion: reduce){.oh *,.oh *::before{animation:none!important}.oh .lines .pulse{display:none}}

@media (min-width: 1200px){
  .oh[dir="ltr"] .h1 .l2{font-size:46px;line-height:64px}
}

/* tablet + phone: stop scaling the 1440 stage and reflow the hero */
@media (max-width: 1199px){
  /* The learner + orbit cluster scales as one unit so the ring always stays around the student. */
  .oh{--oh-mw:clamp(186px,54vw,320px);--oh-mh:calc(var(--oh-mw) * 1.2558);--oh-top:calc(var(--oh-mw) * .07 + 6px);--oh-k:.475;--oh-ring-top:calc(var(--oh-top) + var(--oh-mw) * .454);height:auto;min-height:0;background:
    radial-gradient(70% 44% at 50% 12%,rgba(31,69,173,.06),transparent 72%),
    radial-gradient(50% 34% at 88% 34%,rgba(216,178,108,.16),transparent 72%),
    #fbfaf7}
  .oh .oh-stage{position:relative;left:auto;top:auto;width:100%;height:auto;min-height:0;transform:none;padding:22px 20px 0;display:flex;flex-direction:column;align-items:center;text-align:center}
  .oh .abs{position:relative;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important}
  .oh .h1{order:1;width:100%;margin-top:18px}
  .oh .h1 .l1{font-size:clamp(50px,7.4vw + 28px,100px);line-height:1.03;letter-spacing:-.045em}
  .oh .h1 .l2{font-size:clamp(20px,2.2vw + 10px,38px);line-height:1.32;margin-top:22px;letter-spacing:-.015em}
  .oh[dir="ltr"] .h1 .l2{font-size:clamp(18px,1.9vw + 7px,32px);line-height:1.25;letter-spacing:-.01em}
  .oh .sub{order:2;position:relative;left:auto;width:100%;max-width:640px;transform:none;margin-top:16px;font-size:clamp(14px,.7vw + 10px,17px);line-height:1.75}
  .oh .btnrow{order:3;position:relative;margin-top:22px;flex-wrap:wrap;gap:12px}
  .oh .btn{position:relative;left:auto;top:auto;width:auto;min-width:160px;max-width:100%;height:48px;padding:0 24px}
  .oh .go,.oh .watch{width:auto}
  .oh .manhalo{display:none}
  .oh .scene{order:4;position:relative;left:auto;top:auto;width:100%;height:calc(var(--oh-mh) + var(--oh-top));margin-top:16px;perspective:none}
  .oh .world{position:absolute;inset:0}
  .oh .man{left:50%;top:var(--oh-top);width:var(--oh-mw);height:var(--oh-mh);border-radius:999px 999px 0 0;transform:translateX(-50%);animation:none;-webkit-mask-image:linear-gradient(to bottom,#000 82%,transparent 100%);mask-image:linear-gradient(to bottom,#000 82%,transparent 100%)}
  .oh .ringwrap{left:50%;top:var(--oh-ring-top);animation:none;transform:translateX(-50%)}
  .oh .orb{transform:scale(var(--oh-k,.475)) rotateX(15.7deg) rotateZ(-2.8deg)}
  .oh .lines,.oh .cardL,.oh .cardR,.oh .badge,.oh .tl-line,.oh .trusted,.oh .avs,.oh .br-star,.oh .br-line,.oh .calm{display:none}
}
/* tablets: keep the floating cards, badge and trust markers around the orbit */
@media (min-width: 768px) and (max-width: 1199px){
  .oh .cardL,.oh .cardR,.oh .badge,.oh .tl-line,.oh .trusted,.oh .br-star,.oh .br-line,.oh .calm{display:block;z-index:2}
  .oh .avs{display:flex;z-index:2}
  .oh .badge,.oh .tl-line,.oh .trusted,.oh .avs,.oh .br-star,.oh .br-line,.oh .calm{position:absolute}
  .oh[dir="ltr"] .cardL{left:clamp(14px,calc(50% - 340px),150px);right:auto}
  .oh[dir="rtl"] .cardL{right:clamp(14px,calc(50% - 340px),150px);left:auto}
  .oh[dir="ltr"] .cardR{right:clamp(14px,calc(50% - 340px),150px);left:auto}
  .oh[dir="rtl"] .cardR{left:clamp(14px,calc(50% - 340px),150px);right:auto}
  .oh .cardL{top:auto!important;bottom:clamp(140px,18vw,210px);scale:.88}
  .oh .cardR{top:auto!important;bottom:calc(clamp(140px,18vw,210px) - clamp(20px,3vw,44px));scale:.88}
  .oh[dir="ltr"] .badge{right:clamp(16px,3vw,48px)!important;left:auto!important}
  .oh[dir="rtl"] .badge{left:clamp(16px,3vw,48px)!important;right:auto!important}
  .oh .badge{top:clamp(84px,10vw,130px)!important;bottom:auto!important;transform-origin:center;scale:.88}
  .oh .tl-line,.oh .trusted,.oh .avs,.oh .br-star,.oh .br-line,.oh .calm{bottom:auto;font-size:13.5px;line-height:1.5}
  .oh[dir="ltr"] .tl-line,.oh[dir="ltr"] .trusted,.oh[dir="ltr"] .avs{left:clamp(88px,8vw,96px)!important;right:auto!important;text-align:left}
  .oh[dir="rtl"] .tl-line,.oh[dir="rtl"] .trusted,.oh[dir="rtl"] .avs{right:clamp(88px,8vw,96px)!important;left:auto!important;text-align:right}
  .oh .tl-line{bottom:109px!important}
  .oh .trusted{bottom:58px!important}
  .oh .avs{bottom:14px!important}
  .oh[dir="ltr"] .calm{right:clamp(88px,8vw,96px)!important;left:auto!important;text-align:right}
  .oh[dir="rtl"] .calm{left:clamp(88px,8vw,96px)!important;right:auto!important;text-align:left}
  .oh[dir="ltr"] .br-star{right:calc(clamp(88px,8vw,96px) + 1px)!important;left:auto!important}
  .oh[dir="rtl"] .br-star{left:calc(clamp(88px,8vw,96px) + 1px)!important;right:auto!important}
  .oh[dir="ltr"] .br-line{right:calc(clamp(88px,8vw,96px) + 46px)!important;left:auto!important}
  .oh[dir="rtl"] .br-line{left:clamp(88px,8vw,96px)!important;right:auto!important}
  .oh .calm{bottom:16px!important}
  .oh .br-star{bottom:68px!important;top:auto!important}
  .oh .br-line{bottom:47px!important;top:auto!important}
}
/* tablets: the corner trust markers only where the sides are wide enough */
@media (min-width: 768px) and (max-width: 1023px){
  .oh .tl-line,.oh .trusted,.oh .avs,.oh .br-star,.oh .br-line,.oh .calm{display:none}
}
@media (max-width: 480px){
  .oh .oh-stage{padding-inline:16px}
  .oh .h1{margin-top:14px}
  .oh .sub{font-size:14px;line-height:1.7;margin-top:14px}
  .oh .btnrow{margin-top:18px;gap:10px}
  .oh .btn{min-width:0;height:46px;padding:0 20px;font-size:14px}
  .oh .scene{margin-top:12px}
}
@media (max-width: 430px){
  .oh .btnrow{flex-direction:column;width:100%}
  .oh .btn{width:100%;max-width:280px}
}
`;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

const PANEL_ICONS = [
  // Training — graduation cap
  '<svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
  // Learning — open book
  '<svg viewBox="0 0 24 24"><path d="M2 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H2Z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h7Z"/></svg>',
  // Planning — compass
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></svg>',
  // Follow-up — growth chart
  '<svg viewBox="0 0 24 24"><path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
  // Certificate — award
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M8.2 12.2 7 21l5-3 5 3-1.2-8.8"/></svg>',
  // Support — headset
  '<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v5H5a1 1 0 0 1-1-1Z"/><path d="M20 14h-3v5h2a1 1 0 0 0 1-1Z"/></svg>',
];

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const Lines = ({ value }: { value: string }) =>
  value.split("\n").map((line, index) => (
    <span key={`${line}-${index}`}>
      {index > 0 && <br />}
      {line}
    </span>
  ));

function panelMarkup(panel: RingPanel, copy: OrbitCopy, width: string, height: number) {
  if (panel.kind === "card") {
    const label = panel.label != null ? copy.panels[panel.label] : null;
    const title = label?.title ?? "";
    const titleSize = title.length >= 11 ? 15.5 : title.length >= 9 ? 17 : title.length >= 7 ? 18.5 : 19.5;
    const texture = panel.texture
      ? `background:linear-gradient(90deg,rgba(251,251,250,.96) 38%,rgba(251,251,250,.3)),url(${panel.texture}) center/cover;`
      : "";
    return (
      '<div class="pn glass" style="width:' +
      width +
      "px;height:" +
      height +
      'px"><div class="ct" style="' +
      texture +
      '"><i class="' +
      panel.icon +
      '">' +
      (panel.label != null ? PANEL_ICONS[panel.label] ?? "" : "") +
      '</i><b style="top:' +
      (height / 2 - 21) +
      "px;font-size:" +
      titleSize +
      'px">' +
      escapeHtml(title) +
      '</b><small style="top:' +
      (height / 2 + 4) +
      'px">' +
      escapeHtml(label?.desc ?? "") +
      "</small></div></div>"
    );
  }
  if (panel.kind === "tile") {
    const image = panel.image ? TILE_IMAGES[panel.image] : "";
    return (
      '<div class="pn tile" style="width:' +
      width +
      "px;height:" +
      height +
      'px"><div class="ct" style="background-image:url(' +
      image +
      ");background-position:" +
      (panel.imagePosition ?? "50% 40%") +
      '"></div></div>'
    );
  }
  return (
    '<div class="pn ' +
    panel.kind +
    '" style="width:' +
    width +
    "px;height:" +
    height +
    'px"><div class="ct"></div></div>'
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

export interface OrbitHeroProps {
  brand?: string;
  titleLine1?: string;
  titleLine2?: string;
  /** Use "\n" for the line break. */
  subtitle?: string;
  primaryCta?: string;
  secondaryCta?: string;
  /** Where the primary action goes. Internal paths use react-router. */
  primaryHref?: string;
  /** Where the secondary action goes. */
  secondaryHref?: string;
  /** Seconds for one full turn of the card ring. */
  ringSeconds?: number;
  className?: string;
}

export function OrbitHero({
  brand = "رواسخ",
  titleLine1 = "رواسخ",
  titleLine2 = "للخدمات التعليمية وتنمية المهارات",
  subtitle = "منظومة تعليمية متكاملة تجمع الدورات المعتمدة والخدمات الأكاديمية والترجمة والحلول الرقمية — بمعايير راسخة.",
  primaryCta = "تصفح الدورات التدريبية",
  secondaryCta = "شاهد الفيديو",
  primaryHref = "/courses",
  secondaryHref = "#home-video",
  ringSeconds = 46,
  className,
}: OrbitHeroProps) {
  const root = useRef<HTMLElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const badgeId = `oh-circ-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { i18n } = useTranslation();

  const language = (i18n.language || "ar").split("-")[0] as OrbitLanguage;
  const copy = ORBIT_COPY[SUPPORTED_LANGUAGES.includes(language) ? language : "ar"];

  const panels = useMemo(
    () =>
      PANEL_LAYOUT.map((panel) => ({
        ...panel,
        title: panel.label != null ? copy.panels[panel.label].title : "",
      })),
    [copy],
  );

  // Scale the 1440px stage to the section's width.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const setScale = (width: number) => {
      el.style.setProperty("--oh-s", String(width / 1440));
      el.style.setProperty("--oh-rs", String(Math.min(0.56, Math.max(0.45, width / 1250))));
      if (width <= 1199) {
        const mw = Math.min(320, Math.max(186, width * 0.54));
        const ringScale = Math.min(mw / 430, (width - 24) / 745);
        el.style.setProperty("--oh-mw", `${mw}px`);
        el.style.setProperty("--oh-mh", `${mw * 1.2558}px`);
        el.style.setProperty("--oh-top", `${mw * 0.07 + 6}px`);
        el.style.setProperty("--oh-ring-top", `${mw * 0.07 + 6 + mw * 0.454}px`);
        el.style.setProperty("--oh-k", String(ringScale));
      }
    };
    setScale(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A ring of curved glass panels around the learner. Each panel is cut into thin vertical strips placed on a
  // cylinder (R), so it bends. The ring is tilted (pitch/roll on .orb) and seen from below.
  useLayoutEffect(() => {
    const rootEl = root.current;
    const spin = spinRef.current;
    if (!rootEl || !spin) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (navigator.webdriver || /[?&]still/.test(location.search) || reduceMotion) {
      rootEl.classList.add("still");
    }

    const R = 339;
    const MAXSTEP = 3.4;
    const SPEED = 360 / Math.max(ringSeconds, 1);
    spin.innerHTML = "";
    spin.parentNode?.querySelector(".path")?.remove();

    const path = document.createElement("div");
    path.className = "path";
    path.style.cssText =
      "width:" +
      2 * (R + 3) +
      "px;height:" +
      2 * (R + 3) +
      "px;left:" +
      -(R + 3) +
      "px;top:" +
      -(R + 3) +
      "px;transform:translateY(-52px) rotateX(90deg)";
    spin.parentNode?.insertBefore(path, spin);

    const mounted = panels.map((panel) => {
      const { angle: phi, arc, y, height: H, kind } = panel;
      const n = Math.ceil(arc / MAXSTEP);
      const d = arc / n;
      const rad = Math.PI / 180;
      const W = R * arc * rad;
      const slice = W / n;
      const chord = 2 * R * Math.sin((d * rad) / 2) + 1.2;
      const el = document.createElement("div");
      el.className = "pnl";

      let html = "";
      for (let i = 0; i < n; i += 1) {
        const a = phi - arc / 2 + d * (i + 0.5);
        html +=
          '<div class="st" style="width:' +
          chord.toFixed(2) +
          "px;height:" +
          H +
          "px;left:" +
          (-chord / 2).toFixed(2) +
          "px;top:" +
          (y - H / 2) +
          "px;transform:rotateY(" +
          a.toFixed(3) +
          "deg) translateZ(" +
          (R * Math.cos((d * rad) / 2)).toFixed(2) +
          'px)"><div style="position:absolute;top:0;left:' +
          (-(i * slice) - (chord - slice) / 2).toFixed(2) +
          'px">' +
          panelMarkup({ ...panel, kind }, copy, W.toFixed(1), H) +
          "</div></div>";
      }

      el.innerHTML = html;
      spin.appendChild(el);
      return { el, phi, back: null as boolean | null };
    });

    const place = (angle: number) => {
      spin.style.transform = "rotateY(" + angle.toFixed(2) + "deg)";
      mounted.forEach((panel) => {
        const isBack = Math.cos(((panel.phi + angle) * Math.PI) / 180) < 0.02;
        if (isBack !== panel.back) {
          panel.back = isBack;
          panel.el.classList.toggle("bk", isBack);
        }
      });
    };

    place(0);
    if (rootEl.classList.contains("still")) return () => path.remove();

    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      place(((now - t0) / 1000) * SPEED);
      raf = requestAnimationFrame(frame);
    };
    frame(t0);
    return () => {
      cancelAnimationFrame(raf);
      path.remove();
    };
  }, [copy, panels, ringSeconds]);

  const sub = subtitle.split("\n");

  return (
    <section
      ref={root}
      className={"oh" + (className ? " " + className : "")}
      dir={i18n.dir()}
      data-lang={language}
      aria-label={brand}
    >
      <style>{CSS}</style>
      <div className="oh-stage">
        <h1 className="abs h1">
          <span className="l1">{titleLine1}</span>
          <span className="l2">{titleLine2}</span>
        </h1>
        <p className="abs sub">
          {sub.map((line, index) => (
            <span key={`${line}-${index}`}>
              {index > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
        <div className="abs btnrow">
          <ActionLink href={primaryHref} className="btn go">
            {primaryCta} <Arrow d="M1.5 6h9M7 2.5L10.5 6 7 9.5" />
          </ActionLink>
          <ActionLink href={secondaryHref} className="btn watch">
            <i>
              <svg viewBox="0 0 8 8" aria-hidden>
                <path d="M1 .6v6.8L7 4z" fill="#fff" />
              </svg>
            </i>
            {secondaryCta}
          </ActionLink>
        </div>

        <div className="abs manhalo" aria-hidden />
        <svg className="abs lines" viewBox="0 0 1440 981" aria-hidden>
          <path className="base" style={{ "--len": "240" } as CSSProperties} d="M219 446C219 520 262 598 420 612" />
          <path className="base" style={{ "--len": "230" } as CSSProperties} d="M1216 548C1214 604 1176 646 1016 662" />
          <path className="pulse" d="M219 446C219 520 262 598 420 612" />
          <path className="pulse r" d="M1216 548C1214 604 1176 646 1016 662" />
        </svg>
        <div className="abs scene">
          <div className="world">
            <img
              className="man"
              src={heroScholar}
              alt={copy.imageAlt}
              width={864}
              height={1080}
              decoding="async"
              {...({ fetchpriority: "high" } as Record<string, string>)}
            />
            <div className="ringwrap" aria-hidden>
              <div className="orb">
                <div className="spin" ref={spinRef} />
              </div>
            </div>
          </div>
        </div>

        <div className="card cardL">
          <div
            className="float card"
            style={{ position: "absolute", inset: 0, boxShadow: "none", background: "transparent" }}
          >
            <span className="wave" aria-hidden>
              <b />
              <b />
              <b />
              <b />
              <b />
            </span>
            <h4>
              <Lines value={copy.cardLeftTitle} />
            </h4>
            <p>
              <Lines value={copy.cardLeftBody} />
            </p>
          </div>
        </div>
        <div className="card cardR">
          <div
            className="float card"
            style={{ position: "absolute", inset: 0, boxShadow: "none", background: "transparent" }}
          >
            <span className="stack" aria-hidden>
              {CARD_AVATARS.map((avatar, index) => (
                <i key={`${avatar}-${index}`} style={{ backgroundImage: `url(${avatar})` }} />
              ))}
              <i className="plus">+</i>
            </span>
            <h4>
              <Lines value={copy.cardRightTitle} />
            </h4>
            <p>
              <Lines value={copy.cardRightBody} />
            </p>
          </div>
        </div>

        <div className="abs badge" aria-hidden>
          <svg className="orb" viewBox="0 0 90 90">
            <defs>
              <path id={badgeId} d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" />
            </defs>
            <text>
              <textPath href={`#${badgeId}`} startOffset="0" textLength="222">
                {copy.badge}
              </textPath>
            </text>
          </svg>
          <svg className="star" viewBox="-15 -15 30 30">
            <path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" fill="#1f45ad" />
          </svg>
        </div>

        <span className="abs tl-line corner" aria-hidden />
        <p className="abs trusted corner">
          <Lines value={copy.trustTitle} />
        </p>
        <div className="abs avs" aria-hidden>
          {TRUST_AVATARS.map((avatar, index) => (
            <i key={`${avatar}-${index}`} style={{ backgroundImage: `url(${avatar})` }} />
          ))}
          <i className="plus">+</i>
        </div>

        <svg className="abs br-star" viewBox="-11 -12 22 24" aria-hidden>
          <path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" fill="#c59a4b" />
        </svg>
        <span className="abs br-line corner" aria-hidden />
        <p className="abs calm corner">
          <Lines value={copy.calmTitle} />
        </p>
      </div>
    </section>
  );
}

function ActionLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }

  const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
    if (!href.startsWith("#") || !target) return;

    event.preventDefault();
    event.stopPropagation();
    const headerHeight =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--site-header-height"),
      ) || 0;
    const offset = -(headerHeight + 16);
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    const lenis = getSmoothScroll();

    if (lenis) {
      lenis.scrollTo(top, { duration: 1.1, force: true });
    } else {
      window.scrollTo({ top, behavior: "smooth" });
    }
    window.history.pushState(null, "", href);
  };

  return (
    <a href={href} className={className} onClick={handleAnchorClick}>
      {children}
    </a>
  );
}

export default OrbitHero;
