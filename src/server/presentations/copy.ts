import type { ICONS } from "./outline";

type Icon = (typeof ICONS)[number];

/** Fixed wording of each deck: the AP Plus introduction, taken from the Company Profile, and the frame around the client part. */
export interface DeckCopy {
  preparedFor: (client: string) => string;
  presentedBy: string;
  confidential: string;
  photo: string;
  thankYou: string;
  thankYouOther: string;
  contacts: { value: string; label: string; icon: Icon }[];
  months: string[];
  profile: { title: string; subtitle: string; closingLine: string };
  about: {
    kicker: string;
    title: string;
    text: string;
    facts: string;
    journey: { year: string; text: string }[];
  };
  values: {
    kicker: string;
    title: string;
    vision: [string, string];
    mission: [string, string];
    values: { icon: Icon; heading: string; text: string }[];
  };
  achievements: {
    kicker: string;
    title: string;
    stats: { value: string; label: string }[];
    iso: string;
  };
  whyUs: { kicker: string; title: string; reasons: { icon: Icon; heading: string; text: string }[] };
  services: { kicker: string; title: string; services: { icon: Icon; heading: string; text: string }[] };
}

const en: DeckCopy = {
  preparedFor: (client) => `Prepared for the management of ${client}`,
  presentedBy: "Presented by Authorized Policy Insurance Brokers (APPLUS)",
  confidential: "Confidential",
  photo: "Photo",
  thankYou: "Thank you",
  thankYouOther: "شكراً لكم",
  contacts: [
    { value: "920002570", label: "Unified number", icon: "phone" },
    { value: "info@applus.com.sa", label: "Email", icon: "mail" },
    { value: "www.applus.com.sa", label: "Website", icon: "globe" },
    { value: "Jeddah, Main Branch", label: "Prince Muhammad bin Abdul Aziz Road, Al-Andalus District", icon: "map-pin" },
    { value: "Riyadh Branch", label: "Othman Bin Affan Branch Road, Al-Wadi District", icon: "map-pin" },
  ],
  profile: {
    title: "Company Profile",
    subtitle: "Insurance brokerage and risk management, with our clients' interests first",
    closingLine: "We look forward to working with you.",
  },
  months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  about: {
    kicker: "About APPLUS",
    title: "The third-largest insurance broker in the Kingdom, focused on our clients' interests",
    text:
      "APPLUS provides insurance brokerage, risk management and advisory services to companies, government institutions, organizations and individuals. We use our experience and our relationships with insurers to put our clients' interests first and deliver efficient, added-value solutions. Our culture rests on integrity, transparency, impartiality and responsibility.",
    facts:
      "A limited liability company licensed and supervised by the Saudi Central Bank. Capital SAR 3 million. C.R. 4030197288. License No. 50/20111.",
    journey: [
      { year: "2004", text: "Company established" },
      { year: "2010", text: "Licensed by the Saudi Central Bank (formerly SAMA)" },
      { year: "2012", text: "Strategic partnership with Healthcare Development Holding Company" },
      { year: "2022", text: "Third-largest Saudi insurance broker, classified Class A" },
    ],
  },
  values: {
    kicker: "Vision, mission and values",
    title: "We aim to make a mark as a leading broker by adding real value for every client",
    vision: ["Our vision", "Making a mark in the insurance industry as a leading insurance broker."],
    mission: ["Our mission", "To add tangible value for our customers by using our expertise and relationships to protect their best interests."],
    values: [
      { icon: "scale", heading: "Impartiality", text: "Every employee signs a conflict of interest policy, so our advice stays objective and unbiased." },
      { icon: "shield-check", heading: "Integrity", text: "Zero tolerance for corruption and bribery, backed by clear ethical procedures." },
      { icon: "heart-handshake", heading: "Responsibility", text: "High-quality service and a safe workplace, mindful of our economic, social and environmental role." },
      { icon: "eye", heading: "Transparency", text: "Every policy comes with our business protocol: our fees, escalation routes and regulators." },
    ],
  },
  achievements: {
    kicker: "Our achievements",
    title: "Trusted with some of the largest insurance portfolios in the Kingdom",
    stats: [
      { value: "SAR 250B", label: "contract value of engineering projects managed" },
      { value: "300,000", label: "insured persons in our health portfolio" },
      { value: "1,500", label: "success partners" },
      { value: "85%", label: "customer retention" },
      { value: "90", label: "Net Promoter Score" },
      { value: "100%", label: "Saudi leadership" },
      { value: "87%", label: "local content" },
      { value: "92%", label: "employee engagement" },
    ],
    iso: "ISO 9001:2015 certified",
  },
  whyUs: {
    kicker: "Why clients choose us",
    title: "Experience, technical depth and market reach, with your interests first",
    reasons: [
      { icon: "clipboard-check", heading: "Experience since 2004", text: "We turn your requirements into an integrated risk management plan and manage the cover." },
      { icon: "users", heading: "Scale", text: "Proven in managing large programs of more than 300,000 insured persons." },
      { icon: "target", heading: "Client first", text: "Our strategic goals put the interests of our customers first." },
      { icon: "cpu", heading: "Technology", text: "Efficient digital services to manage policies and risks." },
      { icon: "award", heading: "Technical expertise", text: "We manage some of the largest general insurance portfolios in the Kingdom." },
      { icon: "handshake", heading: "Market knowledge", text: "Relationships with insurers that give the widest cover at the lowest cost." },
    ],
  },
  services: {
    kicker: "Our services",
    title: "Services built around your account, from placement to claims",
    services: [
      { icon: "briefcase", heading: "Account management", text: "A dedicated account manager, plus an accountant for the financial side of your account." },
      { icon: "stethoscope", heading: "#Your_advisor", text: "Medical advice from our doctors on approvals and claims." },
      { icon: "chart-line", heading: "Analytical reports", text: "Loss-ratio and claims experience reports, reviewed in regular meetings." },
      { icon: "percent", heading: "Long-term contracts", text: "A discount of up to 20% on the cost of insurance for long-term contracts." },
      { icon: "scan-search", heading: "#Lak technical review", text: "A free technical review of your current policies, with advice to improve the cover." },
      { icon: "globe", heading: "Electronic services", text: "Online access to monitor your policies and claims at any time." },
    ],
  },
};

const ar: DeckCopy = {
  preparedFor: (client) => `أُعد لإدارة ${client}`,
  presentedBy: "مقدم من الوثيقة المعتمدة لوساطة التأمين (APPLUS)",
  confidential: "سري",
  photo: "صورة",
  thankYou: "شكراً لكم",
  thankYouOther: "Thank you",
  contacts: [
    { value: "920002570", label: "الرقم الموحد", icon: "phone" },
    { value: "info@applus.com.sa", label: "البريد الإلكتروني", icon: "mail" },
    { value: "www.applus.com.sa", label: "الموقع الإلكتروني", icon: "globe" },
    { value: "جدة، الفرع الرئيسي", label: "طريق الأمير محمد بن عبدالعزيز، حي الأندلس", icon: "map-pin" },
    { value: "فرع الرياض", label: "طريق عثمان بن عفان الفرعي، حي الوادي", icon: "map-pin" },
  ],
  profile: {
    title: "الملف التعريفي",
    subtitle: "وساطة التأمين وإدارة المخاطر، ومصلحة عملائنا أولاً",
    closingLine: "نتطلع إلى العمل معكم.",
  },
  months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  about: {
    kicker: "عن الوثيقة المعتمدة",
    title: "ثالث أكبر وسيط تأمين في المملكة، ومصلحة عملائنا أولويتنا",
    text:
      "تقدم الوثيقة المعتمدة خدمات وساطة التأمين وإدارة المخاطر والاستشارات للشركات والجهات الحكومية والمنظمات والأفراد. نوظف خبرتنا وعلاقاتنا مع شركات التأمين لنضع مصلحة عملائنا أولاً ونقدم حلولاً عالية الكفاءة ذات قيمة مضافة. وتقوم ثقافتنا على النزاهة والشفافية والحياد والمسؤولية.",
    facts: "شركة ذات مسؤولية محدودة مرخصة وخاضعة لرقابة وإشراف البنك المركزي السعودي، برأس مال 3 ملايين ريال. السجل التجاري 4030197288. ترخيص رقم 50/20111/و س ط.",
    journey: [
      { year: "2004", text: "تأسيس الشركة" },
      { year: "2010", text: "الترخيص من البنك المركزي السعودي (ساما سابقاً)" },
      { year: "2012", text: "شراكة استراتيجية مع الشركة القابضة للتطوير الصحي" },
      { year: "2022", text: "ثالث أكبر وسيط تأمين سعودي، مصنف فئة (أ)" },
    ],
  },
  values: {
    kicker: "الرؤية والرسالة والقيم",
    title: "نسعى لنترك بصمة كوسيط رائد بقيمة حقيقية نضيفها لكل عميل",
    vision: ["رؤيتنا", "أن نترك بصمة في قطاع التأمين كوسيط تأمين رائد."],
    mission: ["رسالتنا", "أن نجسد قيمة مضافة ملموسة لعملائنا بتوظيف خبراتنا وعلاقاتنا لضمان مصالحهم."],
    values: [
      { icon: "scale", heading: "الحياد", text: "يوقع كل موظف على سياسة تعارض المصالح، لتبقى مشورتنا موضوعية وغير منحازة." },
      { icon: "shield-check", heading: "النزاهة", text: "لا تهاون مع الفساد والرشوة، مع إجراءات أخلاقية واضحة." },
      { icon: "heart-handshake", heading: "المسؤولية", text: "خدمة عالية الجودة وبيئة عمل آمنة، مع مراعاة دورنا الاقتصادي والاجتماعي والبيئي." },
      { icon: "eye", heading: "الشفافية", text: "نرفق بروتوكول أعمالنا مع كل وثيقة: أتعابنا وطرق التصعيد والجهات الرقابية." },
    ],
  },
  achievements: {
    kicker: "إنجازاتنا",
    title: "موضع ثقة لإدارة بعض أكبر محافظ التأمين في المملكة",
    stats: [
      { value: "250 مليار ريال", label: "قيمة عقود المشاريع الهندسية المدارة" },
      { value: "300,000", label: "مؤمن عليهم في محفظة التأمين الصحي" },
      { value: "1,500", label: "شريك نجاح" },
      { value: "85%", label: "نسبة الاحتفاظ بالعملاء" },
      { value: "90", label: "مؤشر صافي نقاط الترويج" },
      { value: "100%", label: "قيادات سعودية" },
      { value: "87%", label: "نسبة المحتوى المحلي" },
      { value: "92%", label: "ارتباط الموظفين" },
    ],
    iso: "حاصلون على شهادة ISO 9001:2015",
  },
  whyUs: {
    kicker: "لماذا يختارنا عملاؤنا",
    title: "خبرة وعمق فني وانتشار في السوق، ومصلحتكم أولاً",
    reasons: [
      { icon: "clipboard-check", heading: "خبرة منذ 2004", text: "نحول متطلباتكم إلى خطة متكاملة لإدارة المخاطر وندير التغطية." },
      { icon: "users", heading: "حجم الأعمال", text: "خبرة مثبتة في إدارة برامج تتجاوز 300 ألف مؤمن عليه." },
      { icon: "target", heading: "العميل أولاً", text: "أهدافنا الاستراتيجية تضع مصلحة عملائنا في المقدمة." },
      { icon: "cpu", heading: "التقنية", text: "خدمات رقمية عالية الكفاءة لإدارة الوثائق والمخاطر." },
      { icon: "award", heading: "خبرة فنية", text: "ندير بعضاً من أكبر محافظ التأمين العام في المملكة." },
      { icon: "handshake", heading: "معرفة بالسوق", text: "علاقات مع شركات التأمين تحقق أشمل تغطية بأقل تكلفة." },
    ],
  },
  services: {
    kicker: "خدماتنا",
    title: "خدمات مصممة حول حسابكم، من الإصدار حتى المطالبات",
    services: [
      { icon: "briefcase", heading: "إدارة الحساب", text: "مدير حساب مخصص، ومحاسب لإدارة الجانب المالي لحسابكم." },
      { icon: "stethoscope", heading: "#مستشارك", text: "استشارات طبية من أطبائنا حول الموافقات والمطالبات." },
      { icon: "chart-line", heading: "تقارير تحليلية", text: "تقارير نسب الخسائر وتجربة المطالبات تُناقش في اجتماعات دورية." },
      { icon: "percent", heading: "العقود طويلة الأجل", text: "خصم يصل إلى 20% على تكلفة التأمين عند التعاقد طويل الأجل." },
      { icon: "scan-search", heading: "خدمة #لك", text: "مراجعة فنية مجانية لوثائقكم الحالية، مع مشورة لتحسين التغطية." },
      { icon: "globe", heading: "الخدمات الإلكترونية", text: "وصول إلكتروني لمتابعة وثائقكم ومطالباتكم في أي وقت." },
    ],
  },
};

export const COPY = { en, ar };
export type DeckLanguage = keyof typeof COPY;
