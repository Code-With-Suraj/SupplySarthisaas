import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Building2,
  ChevronLeft,
  ChevronRight,
  Croissant,
  Droplets,
  Factory,
  FileSpreadsheet,
  Handshake,
  Leaf,
  Milk,
  Package,
  Pause,
  Play,
  Receipt,
  Repeat,
  ShoppingBasket,
  Store,
  Truck,
  UtensilsCrossed,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type ReelLang = 'en' | 'hi';

interface BusinessTypeItem {
  title: string;
  titleHi: string;
  desc: string;
  descHi: string;
  icon: LucideIcon;
}

interface ProductSample {
  name: string;
  nameHi: string;
  unit: string;
  rate: string;
}

interface VerticalCatalog {
  id: string;
  label: string;
  labelHi: string;
  summary: string;
  summaryHi: string;
  icon: LucideIcon;
  products: [ProductSample, ProductSample, ProductSample];
}

const BUSINESS_TYPES: BusinessTypeItem[] = [
  {
    title: 'Manufacturers',
    titleHi: 'मैन्युफैक्चरर्स',
    desc: 'Factory dispatches, bulk buyer orders & GST billing',
    descHi: 'फैक्ट्री डिस्पैच, बल्क ऑर्डर और GST बिलिंग',
    icon: Factory,
  },
  {
    title: 'Distributors',
    titleHi: 'डिस्ट्रीब्यूटर्स',
    desc: 'Multi-route delivery, credit limits & stock control',
    descHi: 'मल्टी-रूट डिलीवरी, क्रेडिट लिमिट और स्टॉक',
    icon: Truck,
  },
  {
    title: 'Wholesalers',
    titleHi: 'होलसेलर्स',
    desc: 'Customer-wise rates & consolidated monthly bills',
    descHi: 'ग्राहक-वार रेट और एकमुश्त मासिक बिल',
    icon: Boxes,
  },
  {
    title: 'Suppliers',
    titleHi: 'सप्लायर्स',
    desc: 'Daily recurring supply, challans & digital POD',
    descHi: 'रोज़ाना सप्लाई, चालान और डिजिटल POD',
    icon: Repeat,
  },
  {
    title: 'Dealers',
    titleHi: 'डीलर्स',
    desc: 'Branch/site-wise orders, ledger & ageing',
    descHi: 'ब्रांच/साइट-वार ऑर्डर, लेजर और एजिंग',
    icon: Store,
  },
  {
    title: 'Traders',
    titleHi: 'ट्रेडर्स',
    desc: 'Fast order-to-invoice, payments & Tally XML',
    descHi: 'तेज़ ऑर्डर-टू-बिल, पेमेंट और Tally XML',
    icon: Handshake,
  },
];

const VERTICAL_CATALOGS: VerticalCatalog[] = [
  {
    id: 'dairy',
    label: 'Dairy & Milk',
    labelHi: 'डेयरी व दूध',
    summary: 'Milk, paneer, curd, ghee',
    summaryHi: 'दूध, पनीर, दही, घी',
    icon: Milk,
    products: [
      { name: 'Full Cream Milk', nameHi: 'फुल क्रीम दूध', unit: 'Ltr', rate: '₹58.00' },
      { name: 'Fresh Paneer', nameHi: 'ताज़ा पनीर', unit: 'KG', rate: '₹340.00' },
      { name: 'Fresh Curd / Dahi', nameHi: 'ताज़ा दही', unit: 'KG / Tub', rate: '₹75.00' },
    ],
  },
  {
    id: 'produce',
    label: 'Vegetables & Fruits',
    labelHi: 'सब्जी व फल',
    summary: 'Daily mandi produce',
    summaryHi: 'रोज़ की मंडी सप्लाई',
    icon: Leaf,
    products: [
      { name: 'Fresh Tomato (Grade A)', nameHi: 'टमाटर (ग्रेड A)', unit: 'KG / Crate', rate: '₹32.00' },
      { name: 'Potato (New Crop)', nameHi: 'आलू (नई फसल)', unit: 'KG / Bag', rate: '₹24.00' },
      { name: 'Fresh Apple (Himachal)', nameHi: 'सेब (हिमाचल)', unit: 'KG / Box', rate: '₹140.00' },
    ],
  },
  {
    id: 'grocery',
    label: 'Grocery / Kirana',
    labelHi: 'किराना / ग्रोसरी',
    summary: 'Rice, dal, oil, spices',
    summaryHi: 'चावल, दाल, तेल, मसाले',
    icon: ShoppingBasket,
    products: [
      { name: 'Basmati Rice', nameHi: 'बासमती चावल', unit: 'KG / Bag', rate: '₹92.00' },
      { name: 'Toor Dal (Unpolished)', nameHi: 'तूर दाल', unit: 'KG / Bag', rate: '₹155.00' },
      { name: 'Sunflower Cooking Oil', nameHi: 'सनफ्लावर तेल', unit: 'Tin / Ltr', rate: '₹145.00' },
    ],
  },
  {
    id: 'bakery',
    label: 'Bakery & Confectionery',
    labelHi: 'बेकरी व कन्फेक्शनरी',
    summary: 'Bread, buns, cakes, rusks',
    summaryHi: 'ब्रेड, बन, केक, रस्क',
    icon: Croissant,
    products: [
      { name: 'Sandwich Bread Loaf', nameHi: 'सैंडविच ब्रेड', unit: 'Pack / Nos', rate: '₹35.00' },
      { name: 'Burger & Pav Buns', nameHi: 'बर्गर व पाव बन', unit: 'Pack / Dozen', rate: '₹40.00' },
      { name: 'Cream Cake / Pastry', nameHi: 'क्रीम केक / पेस्ट्री', unit: 'Box / KG', rate: '₹420.00' },
    ],
  },
  {
    id: 'horeca',
    label: 'HORECA & Catering',
    labelHi: 'होटल व कैटरिंग',
    summary: 'Hotels, restaurants, canteens',
    summaryHi: 'होटल, रेस्टोरेंट, कैंटीन',
    icon: UtensilsCrossed,
    products: [
      { name: 'Bulk Gravy Base / Puree', nameHi: 'बल्क ग्रेवी बेस', unit: 'Tin / KG', rate: '₹180.00' },
      { name: 'Frozen French Fries', nameHi: 'फ्रोज़न फ्रेंच फ्राइज़', unit: 'Pack / KG', rate: '₹115.00' },
      { name: 'Disposable Meal Trays', nameHi: 'डिस्पोज़ेबल मील ट्रे', unit: 'Pack / Box', rate: '₹260.00' },
    ],
  },
  {
    id: 'beverages',
    label: 'Water & Beverages',
    labelHi: 'पानी व बेवरेज',
    summary: '20L jars, bottles, crates',
    summaryHi: '20L जार, बोतल, क्रेट',
    icon: Droplets,
    products: [
      { name: '20L Mineral Water Jar', nameHi: '20L मिनरल वाटर जार', unit: 'Jar', rate: '₹40.00' },
      { name: '500ml Water Bottles', nameHi: '500ml पानी बोतल', unit: 'Case / Crate', rate: '₹120.00' },
      { name: 'Soft Drink / Juice Crate', nameHi: 'कोल्ड ड्रिंक / जूस क्रेट', unit: 'Crate / Box', rate: '₹380.00' },
    ],
  },
  {
    id: 'fmcg',
    label: 'FMCG & Packaged Goods',
    labelHi: 'FMCG व पैक्ड गुड्स',
    summary: 'Boxes, cartons, distributor stock',
    summaryHi: 'बॉक्स, कार्टन, स्टॉक',
    icon: Package,
    products: [
      { name: 'Biscuit & Snack Cartons', nameHi: 'बिस्किट व स्नैक कार्टन', unit: 'Box / Carton', rate: '₹540.00' },
      { name: 'Detergent & Soap Packs', nameHi: 'डिटर्जेंट व साबुन पैक', unit: 'Carton / Case', rate: '₹890.00' },
      { name: 'Noodles & Instant Food', nameHi: 'नूडल्स व इंस्टेंट फूड', unit: 'Carton / Pack', rate: '₹460.00' },
    ],
  },
  {
    id: 'hardware',
    label: 'Hardware, Bldg & Pharma',
    labelHi: 'हार्डवेयर, बिल्डिंग व फार्मा',
    summary: 'Pipes, paints, electricals, packaging',
    summaryHi: 'पाइप, पेंट, इलेक्ट्रिकल, पैकेजिंग',
    icon: Wrench,
    products: [
      { name: 'PVC Pipes & Fittings', nameHi: 'PVC पाइप व फिटिंग', unit: 'Length / Nos', rate: '₹210.00' },
      { name: 'Interior Emulsion Paint', nameHi: 'इंटीरियर इमल्शन पेंट', unit: 'Bucket / Ltr', rate: '₹1,450.00' },
      { name: 'Corrugated Boxes / Packaging', nameHi: 'कोरोगेटेड बॉक्स', unit: 'Box / Bundle', rate: '₹18.00' },
    ],
  },
];

interface SceneMeta {
  id: string;
  chip: string;
  chipHi: string;
  durationMs: number;
  bgImage: string;
}

const SCENES: SceneMeta[] = [
  {
    id: 'intro',
    chip: 'Overview',
    chipHi: 'परिचय',
    durationMs: 4800,
    bgImage: '/images/landing/hero-supply-chain.jpg',
  },
  {
    id: 'business-types',
    chip: 'Business Types',
    chipHi: 'बिज़नेस टाइप',
    durationMs: 5600,
    bgImage: '/images/landing/industries-showcase.jpg',
  },
  {
    id: 'industries',
    chip: 'Industries',
    chipHi: 'इंडस्ट्रीज़',
    durationMs: 5600,
    bgImage: '/images/landing/billing-office.jpg',
  },
  {
    id: 'products',
    chip: 'Products (24)',
    chipHi: 'प्रोडक्ट्स (24)',
    durationMs: 16000,
    bgImage: '/images/landing/industries-showcase.jpg',
  },
  {
    id: 'workflow',
    chip: 'Workflow',
    chipHi: 'वर्कफ्लो',
    durationMs: 5200,
    bgImage: '/images/landing/workflow-dispatch.jpg',
  },
];

export function LoginShowcaseReel() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [catalogIndex, setCatalogIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lang, setLang] = useState<ReelLang>('en');
  const [elapsedMs, setElapsedMs] = useState(0);

  const activeScene = SCENES[sceneIndex];
  const isPlaying = !paused && !hovered && !tabHidden && !reducedMotion;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Progress bar ticker & auto-advance for scenes
  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = 100;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + stepMs;
        if (next >= activeScene.durationMs) {
          setSceneIndex((idx) => (idx + 1) % SCENES.length);
          setCatalogIndex(0);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeScene.durationMs]);

  // Inside Scene 4 (Products), smoothly cycle across all 8 verticals × 3 products
  useEffect(() => {
    if (activeScene.id !== 'products' || !isPlaying) return;
    const perVerticalMs = Math.floor(activeScene.durationMs / VERTICAL_CATALOGS.length);
    const nextCatalogIdx = Math.min(
      VERTICAL_CATALOGS.length - 1,
      Math.floor(elapsedMs / perVerticalMs)
    );
    if (nextCatalogIdx !== catalogIndex) {
      setCatalogIndex(nextCatalogIdx);
    }
  }, [activeScene.id, activeScene.durationMs, elapsedMs, isPlaying, catalogIndex]);

  const goToScene = (idx: number) => {
    const wrapped = (idx + SCENES.length) % SCENES.length;
    setSceneIndex(wrapped);
    setCatalogIndex(0);
    setElapsedMs(0);
  };

  const progressPct = Math.min(100, Math.round((elapsedMs / activeScene.durationMs) * 100));
  const activeCatalog = VERTICAL_CATALOGS[catalogIndex];
  const ActiveCatalogIcon = activeCatalog.icon;

  return (
    <div
      className="relative flex flex-col justify-between gap-4 flex-1 min-h-0 my-6"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Video-Style Player Frame */}
      <div className="relative flex-1 min-h-[380px] xl:min-h-[430px] rounded-2xl border border-white/15 bg-[#031F10] overflow-hidden shadow-2xl flex flex-col justify-between">
        {/* Ken Burns Photographic Backdrop */}
        <img
          key={activeScene.bgImage + '-' + sceneIndex}
          src={activeScene.bgImage}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-25 ${
            !reducedMotion && !paused ? 'animate-ss-kenburns' : ''
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#052E16]/85 via-[#052E16]/80 to-[#021C0D]/95"
        />

        {/* Top Bar: Segmented Story Progress + Controls */}
        <div className="relative z-10 p-4 pb-2 space-y-3">
          <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Showcase scenes">
            {SCENES.map((s, idx) => {
              const fill = idx < sceneIndex ? 100 : idx === sceneIndex ? progressPct : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === sceneIndex}
                  aria-label={`Jump to scene ${idx + 1}: ${s.chip}`}
                  onClick={() => goToScene(idx)}
                  className="h-1.5 rounded-full bg-white/20 overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <span
                    className="block h-full bg-emerald-300 transition-[width] duration-100 ease-linear"
                    style={{ width: `${fill}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'
                }`}
                aria-hidden="true"
              />
              {isPlaying
                ? lang === 'hi'
                  ? 'ऑटो प्ले • रील'
                  : 'Playing Reel'
                : lang === 'hi'
                  ? 'रोका गया'
                  : 'Paused'}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
                className="rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 px-2 py-1 text-[10px] font-semibold text-white transition-colors"
                aria-label="Toggle showcase language"
              >
                {lang === 'en' ? 'हिन्दी' : 'EN'}
              </button>
              <button
                type="button"
                onClick={() => goToScene(sceneIndex - 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Previous scene"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label={paused ? 'Play showcase' : 'Pause showcase'}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => goToScene(sceneIndex + 1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Next scene"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Scene Body */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-5 xl:px-6 py-3">
          {activeScene.id === 'intro' && (
            <div key="intro" className="space-y-4 animate-ss-scene-enter">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/25 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <Building2 className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'भारतीय B2B सप्लाई प्लेटफ़ॉर्म' : 'Built for Indian B2B Supply'}
              </span>
              <h2 className="font-display text-3xl xl:text-[2.25rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-white">
                {lang === 'hi' ? (
                  <>
                    हर रोज़ की सप्लाई।
                    <br />
                    <span className="text-emerald-300">एक मासिक GST बिल।</span>
                  </>
                ) : (
                  <>
                    Daily Deliveries.
                    <br />
                    <span className="text-emerald-300">One Monthly Invoice.</span>
                  </>
                )}
              </h2>
              <p className="text-xs xl:text-sm leading-relaxed text-emerald-100/85 max-w-md">
                {lang === 'hi'
                  ? 'ऑर्डर लेना, हर ग्राहक का अलग रेट, डिजिटल डिलीवरी चालान, महीने की GST बिलिंग और पेमेंट रिकवरी — सब एक जगह।'
                  : 'Manage recurring B2B orders, customer-wise rates, digital delivery challans, monthly GST billing, and payment recovery in one app.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {(lang === 'hi'
                  ? ['रोज़ के ऑर्डर', 'डिलीवरी चालान', 'GST बिलिंग', 'पेमेंट रिकवरी']
                  : ['Daily Orders', 'Delivery Challan', 'GST Billing', 'Payment Recovery']
                ).map((chip) => (
                  <span
                    key={chip}
                    className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeScene.id === 'business-types' && (
            <div key="business-types" className="space-y-3.5 animate-ss-scene-enter">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {lang === 'hi' ? 'किस-किस बिज़नेस के लिए?' : 'Who Is SupplySarthi Built For?'}
                </p>
                <h2 className="mt-1 font-display text-xl xl:text-2xl font-extrabold text-white leading-tight">
                  {lang === 'hi'
                    ? 'मैन्युफैक्चरर्स से लेकर ट्रेडर्स तक'
                    : 'Manufacturers to Traders — One Platform'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {BUSINESS_TYPES.map((biz, i) => {
                  const Icon = biz.icon;
                  return (
                    <div
                      key={biz.title}
                      style={{ animationDelay: `${i * 55}ms` }}
                      className="animate-ss-card-pop rounded-xl border border-white/15 bg-white/[0.08] backdrop-blur-sm p-3 flex items-start gap-2.5"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-200 border border-emerald-300/25">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white leading-tight">
                          {lang === 'hi' ? biz.titleHi : biz.title}
                        </p>
                        <p className="mt-0.5 text-[10px] leading-snug text-emerald-100/75">
                          {lang === 'hi' ? biz.descHi : biz.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeScene.id === 'industries' && (
            <div key="industries" className="space-y-3.5 animate-ss-scene-enter">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {lang === 'hi' ? 'इंडस्ट्री वर्टिकल्स' : 'Industries We Serve'}
                </p>
                <h2 className="mt-1 font-display text-xl xl:text-2xl font-extrabold text-white leading-tight">
                  {lang === 'hi'
                    ? 'हर तरह के B2B सप्लाई बिज़नेस के लिए'
                    : 'Designed for 8+ High-Volume Verticals'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {VERTICAL_CATALOGS.map((v, i) => {
                  const Icon = v.icon;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      style={{ animationDelay: `${i * 45}ms` }}
                      onClick={() => {
                        setSceneIndex(3);
                        setCatalogIndex(i);
                        setElapsedMs(i * 2000);
                      }}
                      className="animate-ss-card-pop text-left rounded-xl border border-white/12 bg-white/[0.07] hover:bg-white/[0.14] hover:border-emerald-300/40 px-3 py-2 flex items-center gap-2 transition-colors"
                    >
                      <Icon className="h-4 w-4 text-emerald-300 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white truncate">
                          {lang === 'hi' ? v.labelHi : v.label}
                        </p>
                        <p className="text-[9.5px] text-emerald-100/70 truncate">
                          {lang === 'hi' ? v.summaryHi : v.summary}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeScene.id === 'products' && (
            <div key="products" className="space-y-3 animate-ss-scene-enter">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    {lang === 'hi'
                      ? 'कौन-कौन से प्रोडक्ट ऐड कर सकते हैं?'
                      : 'Products You Can Add & Manage'}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                      <ActiveCatalogIcon className="h-4 w-4" />
                    </span>
                    <h2 className="font-display text-lg xl:text-xl font-extrabold text-white leading-tight">
                      {lang === 'hi' ? activeCatalog.labelHi : activeCatalog.label}
                    </h2>
                  </div>
                </div>
                <span className="rounded-full bg-white/10 border border-white/15 px-2 py-0.5 text-[10px] font-mono text-emerald-200 shrink-0">
                  {catalogIndex + 1}/{VERTICAL_CATALOGS.length}
                </span>
              </div>

              {/* 3 Products for the Active Vertical */}
              <div key={activeCatalog.id} className="space-y-2">
                {activeCatalog.products.map((prod, idx) => (
                  <div
                    key={prod.name}
                    style={{ animationDelay: `${idx * 70}ms` }}
                    className="animate-ss-card-pop flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.09] backdrop-blur-md px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs xl:text-sm font-bold text-white truncate">
                        {lang === 'hi' ? prod.nameHi : prod.name}
                      </p>
                      <p className="text-[10px] text-emerald-200/80">
                        Unit: {prod.unit} &bull; HSN &amp; GST Ready
                      </p>
                    </div>
                    <span className="rounded-lg bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 font-mono text-xs font-bold text-emerald-100 tabular-nums shrink-0">
                      {prod.rate}
                    </span>
                  </div>
                ))}
              </div>

              {/* Quick Switcher Dots for All 8 Verticals */}
              <div className="flex flex-wrap items-center gap-1 pt-1">
                {VERTICAL_CATALOGS.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setCatalogIndex(idx);
                      setElapsedMs(idx * 2000);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[9.5px] font-semibold transition-colors ${
                      idx === catalogIndex
                        ? 'bg-emerald-300 text-[#052E16]'
                        : 'bg-white/10 text-emerald-100/80 hover:bg-white/20'
                    }`}
                  >
                    {lang === 'hi' ? v.labelHi.split(' ')[0] : v.label.split(' ')[0]}
                  </button>
                ))}
              </div>

              <p className="text-[10.5px] text-emerald-100/75">
                {lang === 'hi'
                  ? 'HSN, GST %, MOQ, फोटो और साइट-वार रेट के साथ अनलिमिटेड प्रोडक्ट ऐड करें।'
                  : 'Unlimited products with HSN, GST %, MOQ, photos & site-wise rates.'}
              </p>
            </div>
          )}

          {activeScene.id === 'workflow' && (
            <div key="workflow" className="space-y-4 animate-ss-scene-enter">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {lang === 'hi' ? 'ऑर्डर से पेमेंट तक' : 'Order to Payment Flow'}
                </p>
                <h2 className="mt-1 font-display text-2xl xl:text-[1.75rem] font-extrabold text-white leading-tight">
                  {lang === 'hi'
                    ? 'पूरा B2B सप्लाई चक्र एक साथ'
                    : 'One Connected Workflow'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { step: '01', title: 'Customer Order', titleHi: 'कस्टमर ऑर्डर', icon: ShoppingBasket },
                  { step: '02', title: 'Challan & POD', titleHi: 'चालान व POD', icon: Truck },
                  { step: '03', title: 'Monthly GST Bill', titleHi: 'मासिक GST बिल', icon: FileSpreadsheet },
                  { step: '04', title: 'Ledger & Tally XML', titleHi: 'लेजर व Tally XML', icon: Wallet },
                ].map((s, idx) => {
                  const Icon = s.icon;
                  return (
                    <div
                      key={s.step}
                      style={{ animationDelay: `${idx * 65}ms` }}
                      className="animate-ss-card-pop rounded-xl border border-white/15 bg-white/[0.08] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-200">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-300">
                          {s.step}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-white">
                        {lang === 'hi' ? s.titleHi : s.title}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-3.5 py-2.5 text-xs text-emerald-100">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Receipt className="h-4 w-4 text-emerald-300 shrink-0" />
                  {lang === 'hi'
                    ? '31 चालान → 1 GST इनवॉइस'
                    : '31 Challans → 1 GST Invoice'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Scene Navigation Chips */}
        <div className="relative z-10 px-4 pb-3.5 pt-2 flex items-center gap-1.5 flex-wrap border-t border-white/10">
          {SCENES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToScene(idx)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                idx === sceneIndex
                  ? 'bg-emerald-300 text-[#052E16]'
                  : 'bg-white/[0.08] text-emerald-100/80 hover:bg-white/[0.15]'
              }`}
            >
              {lang === 'hi' ? s.chipHi : s.chip}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
