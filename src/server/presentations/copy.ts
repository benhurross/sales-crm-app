/**
 * Fixed wording of the decks: the AP Plus company story, taken from www.applus.com.sa and the
 * printed Company Profile, and the frame around a client's part.
 */

interface Card {
  icon: string;
  heading: string;
  text: string;
}

export interface DeckCopy {
  preparedFor: (client: string) => string;
  presentedBy: string;
  confidential: string;
  photo: string;
  placeholder: { label: string; open: string; find: string };
  months: string[];
  profile: { kicker: string; title: string; subtitle: string; footer: string };
  question: { kicker: string; quote: string; lead: string; exposures: Card[]; answer: string };
  whoWeAre: { kicker: string; title: string; text: string; journey: { year: string; text: string }[] };
  numbers: { kicker: string; title: string; stats: { value: string; label: string; note: string }[] };
  values: { kicker: string; title: string; vision: [string, string]; mission: [string, string]; values: Card[] };
  process: { kicker: string; title: string; stages: Card[]; review: string };
  value: { kicker: string; title: string; items: Card[] };
  desks: { kicker: string; title: string; desks: { icon: string; name: string; lead: string; points: string[] }[] };
  products: { kicker: string; title: string; chartTitle: string; lines: { name: string; count: number; examples: string }[]; industries: string };
  programs: { kicker: string; title: string; label: string; packages: { name: string; title: string; text: string }[] };
  market: { kicker: string; title: string; rules: Card[] };
  proof: { kicker: string; title: string; stats: { value: string; label: string }[]; quote: string };
  governance: { kicker: string; title: string; badges: Card[]; registration: string; policy: string };
  team: { kicker: string; title: string; people: { initials: string; name: string; role: string; text: string }[] };
  closing: { kicker: string; title: string; line: string; thankYou: string; contacts: { icon: string; value: string; label: string }[] };
}

const yearsSince2004 = () => new Date().getFullYear() - 2004;

const en: DeckCopy = {
  preparedFor: (client) => `Prepared for the management of ${client}`,
  presentedBy: "Presented by Authorized Policy Insurance Brokers (AP Plus)",
  confidential: "Confidential",
  photo: "Photo",
  placeholder: { label: "Photo", open: "Open the photo to download", find: "Find a photo" },
  months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  profile: {
    kicker: "Company Profile",
    title: "Our proposed solutions are your pursued safety",
    subtitle: "A Saudi insurance broker since 2004, licensed by the Insurance Authority",
    footer: "AP Plus  |  Company Profile",
  },
  question: {
    kicker: "Where it starts",
    quote: "What happens to your business on the day something goes wrong?",
    lead: "Most businesses hold a stack of policies, bought one at a time. A loss finds the gaps between them: income lost while a site is down, a liability a contract demanded, a sum insured that was only an estimate.",
    exposures: [
      { icon: "building-2", heading: "Tangible assets", text: "Buildings, stock, plant and equipment" },
      { icon: "chart-line", heading: "Intangible assets", text: "Income, liability, data and reputation" },
      { icon: "landmark", heading: "What the Kingdom requires", text: "CCHI health cover, motor third-party liability and licence-linked covers" },
    ],
    answer: "Our answer: one programme, designed around your risk.",
  },
  whoWeAre: {
    kicker: "Who we are",
    title: "Since 2004, one purpose: financial stability for business continuity",
    text: "AP Plus exists to provide risk solutions by studying the nature of each client's business. Our tool is industry positioning: where a company sits in its sector, what that exposes it to, and what a complete programme has to contain as a result.\n\nThat programme covers tangible and intangible risk, is placed with insurers licensed in the Kingdom, and is reviewed as the business changes.",
    journey: [
      { year: "2004", text: "AP Plus established, head office in Jeddah" },
      { year: "2010", text: "Licensed as an insurance broker" },
      { year: "2012", text: "Strategic partnership with Healthcare Development Holding Company" },
      { year: "2022", text: "Third-largest Saudi insurance broker, classified Class A" },
      { year: "2026", text: "ISO 9001:2015 renewed and ISO 22301:2019 certified" },
    ],
  },
  numbers: {
    kicker: "AP Plus in numbers",
    title: "A Saudi broker that has grown with this market",
    stats: [
      { value: String(yearsSince2004()), label: "years of service", note: "Established 2004" },
      { value: "2,700+", label: "clients served", note: "SME and corporate" },
      { value: "75+", label: "employees", note: "Across Jeddah and Riyadh" },
      { value: "35", label: "insurance products", note: "Across 7 lines of business" },
      { value: "2", label: "branches", note: "Jeddah head office and Riyadh" },
      { value: "100%", label: "Saudi entity", note: "Licensed by the Insurance Authority" },
    ],
  },
  values: {
    kicker: "Vision, mission and values",
    title: "Four commitments govern how we work with every client",
    vision: ["Our vision", "Making a mark in the insurance industry as a leading insurance broker."],
    mission: ["Our mission", "To embody a tangible added value to our customers by employing our expertise and relationships to ensure their best interests, and more."],
    values: [
      { icon: "shield-check", heading: "Integrity", text: "Zero tolerance for corruption, bribery and lack of integrity, with clear ethical procedures for every employee." },
      { icon: "scale", heading: "Impartiality", text: "Every employee signs a conflict-of-interest policy, so our advice stays objective and unbiased." },
      { icon: "heart-handshake", heading: "Responsibility", text: "High-quality service and a safe workplace, mindful of our economic, social and environmental role." },
      { icon: "eye", heading: "Transparency", text: "Our business protocol comes with every policy, disclosing our fees, escalation routes and regulators." },
    ],
  },
  process: {
    kicker: "How we work",
    title: "From the first conversation to the claim settlement, in four stages",
    stages: [
      { icon: "search", heading: "Understand the business", text: "We study your activity and industry position to identify every area exposed to risk." },
      { icon: "chart-no-axes-column", heading: "Analyse the exposure", text: "We assess current cover, find the gaps, and quantify what each gap could cost you." },
      { icon: "pencil-ruler", heading: "Design the programme", text: "We tailor terms and take them to the market, covering tangible and intangible risk." },
      { icon: "life-buoy", heading: "Support the claim", text: "We stay with you through review, submission, settlement and renewal." },
    ],
    review: "Every programme is benchmarked against the market and against how your business has changed, before anything is renewed.",
  },
  value: {
    kicker: "AP Plus Value",
    title: "Ten things that happen on every programme we place",
    items: [
      { icon: "search", heading: "Risk exposure analysis", text: "Activity, sites and contracts studied before any product is discussed" },
      { icon: "list-checks", heading: "Product recommendations", text: "Each exposure matched to the cover that answers it" },
      { icon: "badge-percent", heading: "Competitive market terms", text: "Negotiated with licensed insurers, compared like for like" },
      { icon: "layers", heading: "Tangible and intangible assets", text: "Buildings and stock, but also income, liability, data and reputation" },
      { icon: "hard-hat", heading: "Engineering surveys", text: "Arranged and attended, so sums insured rest on a valuation" },
      { icon: "shield", heading: "One risk programme", text: "Limits, deductibles and retentions set deliberately against each other" },
      { icon: "user-check", heading: "A specialist per line", text: "CII-certified specialists across the lines we place" },
      { icon: "ruler", heading: "Tailored to your business", text: "Shaped around your exposure and your contracts" },
      { icon: "file-text", heading: "Claim procedure manual", text: "Written before you need it: who to call and what to record" },
      { icon: "handshake", heading: "Support until settlement", text: "We prepare the claim, manage the adjuster and pursue settlement" },
    ],
  },
  desks: {
    kicker: "Who we serve",
    title: "A dedicated desk for every size of business",
    desks: [
      {
        icon: "store",
        name: "Small and medium enterprises",
        lead: "Proper cover for businesses that have no risk department to arrange it.",
        points: [
          "Compulsory covers checked first: CCHI health, motor third-party liability and licence-linked cover",
          "One point of contact and one renewal calendar",
          "Claims prepared and pursued with the insurer for you",
          "Sums insured checked against what you actually hold",
        ],
      },
      {
        icon: "building",
        name: "Corporate",
        lead: "An elite division of CII-certified specialists, with a dedicated account team.",
        points: [
          "Limits, deductibles and layers set against what your balance sheet can absorb",
          "Placed across licensed insurers, with reinsurance where local appetite runs out",
          "Every claim advocated and the loss adjuster managed",
          "Reviewed and benchmarked every year before renewal",
        ],
      },
    ],
  },
  products: {
    kicker: "What we place",
    title: "35 products across seven lines of business",
    chartTitle: "Products per line of business",
    lines: [
      { name: "General Accident", count: 13, examples: "General liability, professional indemnity, medical malpractice, cyber, money, fidelity" },
      { name: "Property", count: 5, examples: "Fire and allied perils, property all risks, machinery breakdown, business interruption" },
      { name: "Engineering", count: 5, examples: "Contractors and erection all risks, plant, electronic equipment, inherent defects" },
      { name: "Miscellaneous", count: 4, examples: "Aviation liability, political violence, forestry" },
      { name: "Health, Protection & Savings", count: 3, examples: "Group health, life, group personal accident" },
      { name: "Marine & Hull", count: 3, examples: "Marine cargo, hull, land transit" },
      { name: "Motor", count: 2, examples: "Motor comprehensive and third-party liability" },
    ],
    industries: "Risk assessments for 20 industries, from construction, energy and manufacturing to health, hospitality and public entities.",
  },
  programs: {
    kicker: "AP Plus Programs",
    title: "Three programmes, from full protection to what the law requires",
    label: "Package",
    packages: [
      { name: "A", title: "Full Risk Management", text: "Full risk transfer covering the entity's maximum exposure, so the day-to-day business cycle is never disturbed and every resource is covered." },
      { name: "B", title: "Tailored Program", text: "Risk transfer built to the client's requirements, covering tangible and intangible risks: comprehensive for some products, the legal minimum for others." },
      { name: "C", title: "Savings Program", text: "Risk transfer at the minimum insurance that the law makes mandatory." },
    ],
  },
  market: {
    kicker: "Built for the Kingdom",
    title: "A programme here is shaped by the Kingdom's rules as much as by your exposure",
    rules: [
      { icon: "landmark", heading: "Cooperative insurance, licensed carriers", text: "Only insurers licensed by the Insurance Authority may carry Saudi risk. We tell you which carrier sits behind each layer." },
      { icon: "file-check", heading: "Unified wordings on compulsory classes", text: "Motor third-party and health cover follow central wordings, so we benchmark on network, service and price." },
      { icon: "languages", heading: "Documentation in both languages", text: "Policies, endorsements and claims correspondence in Arabic and English for your legal, finance and HR teams." },
      { icon: "gavel", heading: "Claims, and where they go if they stall", text: "We prepare and advocate the claim, and assemble the file for the dispute committees if one cannot be agreed." },
    ],
  },
  proof: {
    kicker: "Proof of scale",
    title: "Trusted with some of the largest insurance portfolios in the Kingdom",
    stats: [
      { value: "300,000", label: "insured persons in our health portfolio" },
      { value: "SAR 250B", label: "contract value of engineering projects managed" },
      { value: "85%", label: "of our clients renew with us" },
      { value: "90", label: "Net Promoter Score" },
    ],
    quote: "We differentiate our approach from the conventional methods of broker service: our first role is to show a client the risks their business is exposed to.",
  },
  governance: {
    kicker: "Governance and quality",
    title: "Licensed, certified to international standards, and 100% Saudi",
    badges: [
      { icon: "landmark", heading: "Licensed broker", text: "Licensed and supervised by the Insurance Authority, licence No. 50/20111" },
      { icon: "badge-check", heading: "ISO 9001:2015", text: "Quality management, by Bluestar Management Systems (UAF accredited), valid to May 2029" },
      { icon: "shield-check", heading: "ISO 22301:2019", text: "Business continuity management, by Pacific Certification" },
      { icon: "award", heading: "CII-certified specialists", text: "A dedicated specialist for each line of business we place" },
    ],
    registration: "Authorized Policy Insurance Brokers Co. Ltd.  |  C.R. 4030197288  |  Capital SAR 3 million",
    policy: "Service of the highest possible level of quality: continually improving our processes, products and services, and meeting customer satisfaction at all times.",
  },
  team: {
    kicker: "Leadership",
    title: "The people behind the programmes we build",
    people: [
      { initials: "ME", name: "Eng. Mohannad Eed", role: "Founder and General Manager", text: "Founder of AP Plus with over a decade in the insurance industry; board member and member of the insurance broker committee." },
      { initials: "MA", name: "Majed Alzahrani", role: "Deputy General Manager", text: "A former Captive Business Director, bringing risk management and strategic insurance experience to governance and corporate captive strategies." },
      { initials: "SA", name: "Safaa AlOufi", role: "Central Region Director", text: "Known for her dedication, sharp professional insight and collaborative style, leading our Riyadh office." },
    ],
  },
  closing: {
    kicker: "Next step",
    title: "Let us look at your risk",
    line: "Start with a free assessment of your industry, or talk to us directly.",
    thankYou: "Thank you",
    contacts: [
      { icon: "phone", value: "800 244 0330", label: "General inquiries" },
      { icon: "stethoscope", value: "Ext. 171, 181, 176", label: "Medical" },
      { icon: "shield", value: "Ext. 177, 185, 189", label: "Non-medical" },
      { icon: "globe", value: "www.applus.com.sa", label: "Website" },
      { icon: "map-pin", value: "Jeddah head office", label: "6716 Abi Said An Naqash Rd, Al Andalus, Jeddah 23322" },
      { icon: "map-pin", value: "Riyadh office", label: "Uthman Ibn Affan Branch Rd, Al Wadi, Riyadh 13313" },
    ],
  },
};

const ar: DeckCopy = {
  preparedFor: (client) => `أُعد لإدارة ${client}`,
  presentedBy: "مقدم من الوثيقة المعتمدة لوساطة التأمين (AP Plus)",
  confidential: "سري",
  photo: "صورة",
  placeholder: { label: "صورة", open: "افتح الصورة لتنزيلها", find: "ابحث عن صورة" },
  months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  profile: {
    kicker: "الملف التعريفي",
    title: "حلولنا المقترحة هي السعي وراء سلامتك",
    subtitle: "وسيط تأمين سعودي منذ 2004، مرخص من هيئة التأمين",
    footer: "الوثيقة المعتمدة  |  الملف التعريفي",
  },
  question: {
    kicker: "من أين نبدأ",
    quote: "ماذا يحدث لأعمالك في اليوم الذي يقع فيه ما لم يكن في الحسبان؟",
    lead: "تحمل معظم المنشآت وثائق متفرقة اشتُريت كل منها على حدة. والخسارة تكشف الثغرات بينها: دخل ضائع أثناء توقف الموقع، أو مسؤولية اشترطها عقد، أو مبلغ تأمين لم يكن إلا تقديراً.",
    exposures: [
      { icon: "building-2", heading: "الأصول الملموسة", text: "المباني والمخزون والآلات والمعدات" },
      { icon: "chart-line", heading: "الأصول غير الملموسة", text: "الدخل والمسؤولية والبيانات والسمعة" },
      { icon: "landmark", heading: "ما تشترطه المملكة", text: "التأمين الصحي وفق مجلس الضمان الصحي، والمسؤولية تجاه الغير للمركبات، والتغطيات المرتبطة بالترخيص" },
    ],
    answer: "إجابتنا: برنامج واحد مصمم حول مخاطرك.",
  },
  whoWeAre: {
    kicker: "من نحن",
    title: "منذ 2004 وهدفنا واحد: الاستقرار المالي لاستمرارية الأعمال",
    text: "تعتمد منهجية الوثيقة المعتمدة على القيمة المضافة في تصميم منتجات التأمين التي تناسب احتياجات العملاء. ووجودنا قائم على تقديم حلول للمخاطر بدراسة طبيعة عمل كل عميل وموقعه في قطاعه.\n\nنصمم برنامجاً متكاملاً يغطي المخاطر الملموسة وغير الملموسة، لدى شركات تأمين مرخصة في المملكة، ونراجعه كلما تغيرت الأعمال.",
    journey: [
      { year: "2004", text: "تأسيس الشركة، والمركز الرئيسي في جدة" },
      { year: "2010", text: "الترخيص كوسيط تأمين" },
      { year: "2012", text: "شراكة استراتيجية مع الشركة القابضة للتطوير الصحي" },
      { year: "2022", text: "ثالث أكبر وسيط تأمين سعودي، مصنف فئة (أ)" },
      { year: "2026", text: "تجديد شهادة ISO 9001:2015 والحصول على ISO 22301:2019" },
    ],
  },
  numbers: {
    kicker: "AP Plus بالأرقام",
    title: "وسيط سعودي نما مع هذا السوق",
    stats: [
      { value: String(yearsSince2004()), label: "عاماً من الخدمة", note: "تأسست عام 2004" },
      { value: "+2,700", label: "عميل", note: "منشآت صغيرة وشركات كبرى" },
      { value: "+75", label: "موظف", note: "في جدة والرياض" },
      { value: "35", label: "منتجاً تأمينياً", note: "عبر 7 خطوط أعمال" },
      { value: "2", label: "فرعان", note: "المركز الرئيسي في جدة، والرياض" },
      { value: "100%", label: "كيان سعودي", note: "مرخص من هيئة التأمين" },
    ],
  },
  values: {
    kicker: "الرؤية والرسالة والقيم",
    title: "أربعة التزامات تحكم طريقة عملنا مع كل عميل",
    vision: ["رؤيتنا", "وضع بصمة في صناعة التأمين كوسيط تأمين رائد."],
    mission: ["مهمتنا", "أن نجسد إضافة ملموسة من خلال توظيف خبراتنا وعلاقاتنا لضمان الخيار الأنسب لمصالح عملائنا، وأكثر."],
    values: [
      { icon: "shield-check", heading: "النزاهة", text: "عدم التسامح مطلقاً مع الفساد والرشوة وعدم النزاهة، مع إجراءات أخلاقية واضحة لكل موظف." },
      { icon: "scale", heading: "الحياد", text: "يوقّع كل موظف على سياسة تضارب المصالح لتبقى مشورتنا موضوعية وغير متحيزة." },
      { icon: "heart-handshake", heading: "المسؤولية", text: "خدمات عالية الجودة وبيئة عمل آمنة، مع مراعاة دورنا الاقتصادي والاجتماعي والبيئي." },
      { icon: "eye", heading: "الشفافية", text: "نرفق بروتوكول أعمالنا مع كل وثيقة، ونفصح فيه عن أتعابنا وطرق التصعيد والجهات الرقابية." },
    ],
  },
  process: {
    kicker: "آلية العمل",
    title: "من أول حديث حتى تسوية المطالبة، في أربع مراحل",
    stages: [
      { icon: "search", heading: "فهم العمل", text: "ندرس نشاطك وموقعك في القطاع لتحديد كل مجال معرّض للمخاطر." },
      { icon: "chart-no-axes-column", heading: "تحليل الانكشاف", text: "نقيّم التغطية الحالية ونحدد الثغرات ونقدّر كلفة كل ثغرة عليك." },
      { icon: "pencil-ruler", heading: "تصميم البرنامج", text: "نصمم الشروط ونطرحها على السوق لتغطية المخاطر الملموسة وغير الملموسة." },
      { icon: "life-buoy", heading: "دعم المطالبة", text: "نبقى معك خلال المراجعة والتقديم والتسوية والتجديد." },
    ],
    review: "نقارن كل برنامج بالسوق وبما تغير في أعمالك، قبل أي تجديد.",
  },
  value: {
    kicker: "قيمة AP Plus",
    title: "عشرة أمور تتم في كل برنامج نضعه",
    items: [
      { icon: "search", heading: "تحليل التعرض للمخاطر", text: "دراسة النشاط والمواقع والعقود قبل طرح أي منتج" },
      { icon: "list-checks", heading: "توصية بالمنتجات", text: "كل انكشاف يقابله الغطاء الذي يعالجه" },
      { icon: "badge-percent", heading: "شروط سوق تنافسية", text: "تفاوض مع شركات مرخصة ومقارنة على أساس واحد" },
      { icon: "layers", heading: "الأصول الملموسة وغير الملموسة", text: "المباني والمخزون، والدخل والمسؤولية والبيانات والسمعة" },
      { icon: "hard-hat", heading: "دعم المسوحات الهندسية", text: "لتستند مبالغ التأمين إلى تقييم لا إلى تقدير" },
      { icon: "shield", heading: "برنامج متكامل للمخاطر", text: "حدود وتحملات واحتفاظات محددة بعضها مقابل بعض" },
      { icon: "user-check", heading: "متخصص لكل خط عمل", text: "متخصصون حاصلون على شهادة CII" },
      { icon: "ruler", heading: "مصمم على مقاس أعمالك", text: "تغطية مبنية حول انكشافك والتزامات عقودك" },
      { icon: "file-text", heading: "دليل إجراءات المطالبة", text: "يُعدّ قبل أن تحتاجه: بمن تتصل وما الذي توثقه" },
      { icon: "handshake", heading: "الدعم حتى التسوية", text: "نُعد المطالبة وندير خبير المعاينة حتى التسوية" },
    ],
  },
  desks: {
    kicker: "من نخدم",
    title: "إدارة مخصصة لكل حجم من الأعمال",
    desks: [
      {
        icon: "store",
        name: "المنشآت الصغيرة والمتوسطة",
        lead: "تغطية سليمة للمنشآت التي لا تملك إدارة مخاطر تتولى ذلك.",
        points: [
          "نبدأ بالتغطيات الإلزامية: التأمين الصحي والمسؤولية تجاه الغير للمركبات والتغطيات المرتبطة بالترخيص",
          "جهة تواصل واحدة وتقويم تجديد واحد",
          "نُعد المطالبات ونتابعها مع شركة التأمين نيابة عنك",
          "مبالغ تأمين مطابقة لما تملكه فعلاً",
        ],
      },
      {
        icon: "building",
        name: "الشركات الكبرى",
        lead: "قسم متميز من متخصصين حاصلين على شهادة CII، مع فريق حساب مخصص.",
        points: [
          "حدود وتحملات وطبقات تتناسب مع ما تتحمله ميزانيتك",
          "طرح لدى شركات مرخصة، مع إعادة التأمين حيث تنتهي قدرة السوق المحلي",
          "الدفاع عن كل مطالبة وإدارة خبير المعاينة",
          "مراجعة البرنامج ومقارنته بالسوق سنوياً قبل التجديد",
        ],
      },
    ],
  },
  products: {
    kicker: "ما نقدمه",
    title: "35 منتجاً عبر سبعة خطوط أعمال",
    chartTitle: "عدد المنتجات في كل خط أعمال",
    lines: [
      { name: "حوادث عامة", count: 13, examples: "المسؤولية العامة والمهنية، والأخطاء الطبية، والأمن السيبراني، والأموال، وخيانة الأمانة" },
      { name: "الممتلكات", count: 5, examples: "الحريق والأخطار المصاحبة، وجميع أخطار الممتلكات، وتعطل الآلات، وتوقف الأعمال" },
      { name: "الهندسة", count: 5, examples: "جميع أخطار المقاولين والتركيب، والمعدات، والأجهزة الإلكترونية، والعيوب الخفية" },
      { name: "تأمين متنوع", count: 4, examples: "مسؤولية الطيران، والعنف السياسي، والغابات" },
      { name: "الطبي والحماية والادخار", count: 3, examples: "التأمين الصحي الجماعي، والحياة، والحوادث الشخصية" },
      { name: "البحرية والبدن", count: 3, examples: "البضائع البحرية، وبدن السفن، والنقل البري" },
      { name: "المركبات", count: 2, examples: "التأمين الشامل والمسؤولية تجاه الغير" },
    ],
    industries: "تقييم مخاطر لعشرين قطاعاً، من الإنشاءات والطاقة والصناعة إلى الصحة والضيافة والجهات الحكومية.",
  },
  programs: {
    kicker: "برامج AP Plus",
    title: "ثلاثة برامج، من الحماية الكاملة إلى ما يشترطه النظام",
    label: "الحزمة",
    packages: [
      { name: "أ", title: "إدارة المخاطر الكاملة", text: "تحويل كامل للمخاطر يغطي الحد الأقصى من تعرض المنشأة، لتجنب أي اضطراب في دورة العمل اليومية وتغطية جميع مواردها." },
      { name: "ب", title: "برنامج مخصص", text: "حلول وفق متطلبات العميل تغطي المخاطر الملموسة وغير الملموسة: تغطية شاملة لبعض المنتجات والحد الأدنى النظامي لغيرها." },
      { name: "ج", title: "برنامج الادخار", text: "تحويل المخاطر بالحد الأدنى من التأمين الإلزامي نظاماً." },
    ],
  },
  market: {
    kicker: "مصمم للمملكة",
    title: "يتشكل البرنامج هنا بأنظمة المملكة بقدر ما يتشكل بمخاطرك",
    rules: [
      { icon: "landmark", heading: "تأمين تعاوني وشركات مرخصة", text: "لا تحمل المخاطر السعودية إلا شركات مرخصة من هيئة التأمين، ونوضح لك الشركة خلف كل طبقة." },
      { icon: "file-check", heading: "وثائق موحدة للتأمين الإلزامي", text: "تتبع تأمينات المركبات تجاه الغير والصحي صيغاً موحدة، فنقارن الشبكة والخدمة والسعر." },
      { icon: "languages", heading: "مستندات باللغتين", text: "الوثائق والملاحق ومراسلات المطالبات بالعربية والإنجليزية لفرقك القانونية والمالية والموارد البشرية." },
      { icon: "gavel", heading: "المطالبات عند التعثر", text: "نُعد المطالبة وندافع عنها، ونجهز الملف للجان الفصل في المنازعات إن تعذر الاتفاق." },
    ],
  },
  proof: {
    kicker: "حجم أعمالنا",
    title: "نحظى بثقة إدارة بعض أكبر محافظ التأمين في المملكة",
    stats: [
      { value: "300,000", label: "مؤمَّن عليه في محفظتنا الصحية" },
      { value: "250 مليار ريال", label: "قيمة عقود المشاريع الهندسية التي أدرناها" },
      { value: "85%", label: "من عملائنا يجددون معنا" },
      { value: "90", label: "صافي نقاط الترويج" },
    ],
    quote: "نميز نهجنا عن الأساليب التقليدية لخدمات الوساطة: دورنا الأول أن نوضح للعميل المخاطر التي تتعرض لها أعماله.",
  },
  governance: {
    kicker: "الحوكمة والجودة",
    title: "مرخصون، ومعتمدون وفق المعايير الدولية، وسعوديون 100%",
    badges: [
      { icon: "landmark", heading: "وسيط مرخص", text: "مرخص وخاضع لإشراف هيئة التأمين، ترخيص رقم 50/20111" },
      { icon: "badge-check", heading: "ISO 9001:2015", text: "إدارة الجودة، من Bluestar Management Systems، سارية حتى مايو 2029" },
      { icon: "shield-check", heading: "ISO 22301:2019", text: "إدارة استمرارية الأعمال، من Pacific Certification" },
      { icon: "award", heading: "متخصصون بشهادة CII", text: "متخصص مخصص لكل خط أعمال نتعامل به" },
    ],
    registration: "شركة الوثيقة المعتمدة لوساطة التأمين  |  سجل تجاري 4030197288  |  رأس المال 3 ملايين ريال",
    policy: "خدمة بأعلى مستوى ممكن من الجودة: نطور عملياتنا ومنتجاتنا وخدماتنا باستمرار، ونلبي رضا العملاء في كل الأوقات.",
  },
  team: {
    kicker: "القيادة",
    title: "الأشخاص الذين يقفون خلف البرامج التي نصممها",
    people: [
      { initials: "م ع", name: "م. مهند عيد", role: "المؤسس والمدير العام", text: "مؤسس AP Plus بخبرة تزيد على عشر سنوات في قطاع التأمين، وعضو مجلس الإدارة وعضو لجنة وسطاء التأمين." },
      { initials: "م ز", name: "ماجد الزهراني", role: "نائب المدير العام", text: "شغل منصب مدير أعمال التأمين الأسير، ويضيف خبرته في إدارة المخاطر والحلول الاستراتيجية إلى الحوكمة." },
      { initials: "ص ع", name: "صفاء العوفي", role: "مدير المنطقة الوسطى", text: "تُعرف بتفانيها وبصيرتها المهنية وأسلوبها التعاوني، وتقود مكتبنا في الرياض." },
    ],
  },
  closing: {
    kicker: "الخطوة التالية",
    title: "دعنا ندرس مخاطرك",
    line: "ابدأ بتقييم مجاني لقطاعك، أو تحدث إلينا مباشرة.",
    thankYou: "شكراً لكم",
    contacts: [
      { icon: "phone", value: "800 244 0330", label: "استفسارات عامة" },
      { icon: "stethoscope", value: "تحويلة 171، 181، 176", label: "الطبي" },
      { icon: "shield", value: "تحويلة 177، 185، 189", label: "غير الطبي" },
      { icon: "globe", value: "www.applus.com.sa", label: "الموقع الإلكتروني" },
      { icon: "map-pin", value: "المركز الرئيسي - جدة", label: "6716 طريق أبي سعيد النقاش، الأندلس، جدة 23322" },
      { icon: "map-pin", value: "مكتب الرياض", label: "طريق فرع عثمان بن عفان، الوادي، الرياض 13313" },
    ],
  },
};

export const COPY = { en, ar };
export type DeckLanguage = keyof typeof COPY;
