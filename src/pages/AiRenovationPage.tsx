import React, { useEffect, useState } from 'react';
import {
  UploadCloud,
  Paintbrush,
  CheckCircle2,
  ArrowRight,
  Columns2,
  SlidersHorizontal,
  X,
  Save,
  Trash2,
  ExternalLink,
  ImagePlus,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  BEDROOM_IMG,
  HERO_IMAGE,
  KITCHEN_IMG,
  LIVING_IMG,
  PENTHOUSE_IMG,
  formatPKR,
} from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';
import { TEAM_EMAILS, sendToAllTeamEmails, buildTeamMailto } from '../utils/emailService';
import {
  apiCreateRenovation,
  apiDeleteRenovation,
  apiFetchRenovations,
} from '../services/api';

const RENO_LIVING_FOREST_GOLD = '/src/assets/images/reno_living_forest_gold_1797915069082.jpg';
const RENO_LIVING_MINIMAL = '/src/assets/images/reno_living_minimal_1797915069312.jpg';
const RENO_LIVING_WARM_CLASSIC = '/src/assets/images/reno_living_warm_classic_1797915071060.jpg';
const RENO_LIVING_CHARCOAL = '/src/assets/images/reno_living_charcoal_1797915068544.jpg';

const RENO_KITCHEN_FOREST_GOLD = '/src/assets/images/reno_kitchen_forest_gold_1797915068990.jpg';
const RENO_KITCHEN_MINIMAL = '/src/assets/images/reno_kitchen_minimal_1797916383002.jpg';
const RENO_KITCHEN_CHARCOAL = '/src/assets/images/reno_kitchen_charcoal_1797916385143.jpg';

const RENO_BEDROOM_FOREST_GOLD = '/src/assets/images/reno_bedroom_forest_gold_1797915069339.jpg';
const RENO_BEDROOM_WARM_CLASSIC = '/src/assets/images/reno_bedroom_warm_classic_1797916385130.jpg';
const RENO_BEDROOM_CHARCOAL = '/src/assets/images/reno_bedroom_charcoal_1797916385592.jpg';

const RENO_TERRACE_FOREST_GOLD = '/src/assets/images/reno_terrace_forest_gold_1797916384969.jpg';
const RENO_EXTERIOR_MODERN = '/src/assets/images/reno_exterior_modern_1797916385303.jpg';
const HOUSE_EXTERIOR_ORIGINAL = '/assets/properties/house14_clean.jpg';

const RENO_STORAGE_KEY = 'smart_estate_ai_renovation_requests_v1';

interface DesignOption {
  id: string;
  name: string;
  summary: string;
  visualChange: string;
  renovatedImg: string;
  swatches: { label: string; hex: string }[];
  costLow: number;
  costHigh: number;
  roi: string;
  items: string[];
}

interface HouseSpace {
  id: 'living' | 'kitchen' | 'bedroom' | 'terrace' | 'exterior';
  label: string;
  subtitle: string;
  originalImg: string;
  defaultArea: number;
  designs: DesignOption[];
}

interface SavedRenovationPlan {
  id: string;
  customerName: string;
  phone: string;
  spaceLabel: string;
  styleName: string;
  budgetRange: string;
  notes: string;
  originalImg: string;
  targetImg: string;
  createdAt: string;
}

const HOUSE_SPACES: HouseSpace[] = [
  {
    id: 'living',
    label: 'Living Room',
    subtitle: 'Lounge walls, seating, ceiling & lighting',
    originalImg: LIVING_IMG,
    defaultArea: 420,
    designs: [
      {
        id: 'living-forest-gold',
        name: 'Forest & Gold Heritage',
        summary: 'Deep botanical green upholstery and paneling paired with warm burnished brass lighting.',
        visualChange: 'Forest-green accent walls, velvet seating, brushed brass chandelier',
        renovatedImg: RENO_LIVING_FOREST_GOLD,
        swatches: [
          { label: 'Forest Green', hex: '#0E2B20' },
          { label: 'Burnished Gold', hex: '#C89B3C' },
          { label: 'Warm Travertine', hex: '#EAE0CC' },
        ],
        costLow: 1800000,
        costHigh: 3200000,
        roi: '+12% to +16% resale appeal',
        items: [
          'Forest-green painted paneling & feature wall',
          'Warm brass chandelier and side table lamps',
          'Walnut skirting with cream travertine floor tiles',
          'Layered ivory & gold textured curtains',
        ],
      },
      {
        id: 'living-minimal',
        name: 'Ivory & Oak Minimalist',
        summary: 'Bright chalk-cream plaster walls, natural oak sofa frames, and recessed LED strips.',
        visualChange: 'Airy cream walls, low oak furniture, concealed linear LED lighting',
        renovatedImg: RENO_LIVING_MINIMAL,
        swatches: [
          { label: 'Chalk Cream', hex: '#FBF8F1' },
          { label: 'Natural Oak', hex: '#B99364' },
          { label: 'Soft Taupe', hex: '#A59E94' },
        ],
        costLow: 1200000,
        costHigh: 2100000,
        roi: '+9% to +13% resale appeal',
        items: [
          'Matte cream plaster paint across all walls',
          'Recessed warm LED linear ceiling cove',
          'Seamless large-format porcelain flooring',
          'Minimal floating oak media console',
        ],
      },
      {
        id: 'living-warm-classic',
        name: 'Sandstone Classical',
        summary: 'Balanced wall moldings, sunlit linen drapery, espresso timber, and chandelier warmth.',
        visualChange: 'Classic wall wainscoting, sandstone sofas, warm antique brass lights',
        renovatedImg: RENO_LIVING_WARM_CLASSIC,
        swatches: [
          { label: 'Sandstone', hex: '#E6DEC9' },
          { label: 'Espresso Wood', hex: '#524033' },
          { label: 'Antique Brass', hex: '#A47D33' },
        ],
        costLow: 1500000,
        costHigh: 2600000,
        roi: '+10% to +14% resale appeal',
        items: [
          'Decorative crown molding & wall panel frames',
          'Warm brass sconces & centerpiece chandelier',
          'Floor-to-ceiling sandstone linen curtains',
          'Refinished hardwood or warm tile border',
        ],
      },
      {
        id: 'living-charcoal',
        name: 'Charcoal Contemporary',
        summary: 'Moody slate stone walls, smoked glass accents, dark seating, and focused track spotlights.',
        visualChange: 'Deep charcoal walls, dark lounge seating, warm focused spotlights',
        renovatedImg: RENO_LIVING_CHARCOAL,
        swatches: [
          { label: 'Slate Charcoal', hex: '#1C1F1D' },
          { label: 'Smoked Taupe', hex: '#7D766D' },
          { label: 'Champagne Gold', hex: '#DFB75B' },
        ],
        costLow: 2000000,
        costHigh: 3600000,
        roi: '+11% to +15% resale appeal',
        items: [
          'Matte slate accent wall with shadow reveals',
          'Warm architectural track spotlighting',
          'Black anodized aluminum window trim upgrade',
          'Integrated backlit TV wall cabinet',
        ],
      },
    ],
  },
  {
    id: 'kitchen',
    label: 'Modern Kitchen',
    subtitle: 'Cabinets, island marble, backsplash & faucet',
    originalImg: KITCHEN_IMG,
    defaultArea: 240,
    designs: [
      {
        id: 'kitchen-forest-gold',
        name: 'Emerald & Brass Kitchen',
        summary: 'Deep emerald lacquered cabinets with brushed brass pulls and vein-matched marble island.',
        visualChange: 'Forest-green cabinetry, brass faucet & handles, white marble counters',
        renovatedImg: RENO_KITCHEN_FOREST_GOLD,
        swatches: [
          { label: 'Emerald Lacquer', hex: '#113628' },
          { label: 'Brushed Brass', hex: '#D0A343' },
          { label: 'Carrara Cream', hex: '#F3EEE4' },
        ],
        costLow: 1100000,
        costHigh: 2200000,
        roi: '+14% to +18% resale appeal',
        items: [
          'Emerald UV/lacquered soft-close cabinets',
          'Brushed brass mixer tap & cabinet handles',
          'Quartz or marble slab backsplash',
          'Under-cabinet warm LED task strips',
        ],
      },
      {
        id: 'kitchen-minimal',
        name: 'Chalk White & Oak Kitchen',
        summary: 'Handle-less matte white storage paired with a warm oak island and open timber shelving.',
        visualChange: 'Matte white cabinets, natural oak island, warm under-shelf lighting',
        renovatedImg: RENO_KITCHEN_MINIMAL,
        swatches: [
          { label: 'Matte White', hex: '#F8F5EE' },
          { label: 'Honey Oak', hex: '#B78E5A' },
          { label: 'Stone Grey', hex: '#8D8D86' },
        ],
        costLow: 950000,
        costHigh: 1850000,
        roi: '+11% to +15% resale appeal',
        items: [
          'Handle-less matte white laminate cabinetry',
          'Solid oak breakfast island & open wall shelves',
          'Cream quartz countertop with seamless sink',
          'Warm pendant lights over the island',
        ],
      },
      {
        id: 'kitchen-charcoal',
        name: 'Slate Charcoal & Gold Kitchen',
        summary: 'Dramatic dark slate units, dark veined marble waterfall island, and champagne brass accents.',
        visualChange: 'Matte charcoal units, dark marble island, golden dome pendants',
        renovatedImg: RENO_KITCHEN_CHARCOAL,
        swatches: [
          { label: 'Matte Slate', hex: '#24282A' },
          { label: 'Champagne Gold', hex: '#C8A252' },
          { label: 'Smoked Walnut', hex: '#4D473F' },
        ],
        costLow: 1350000,
        costHigh: 2600000,
        roi: '+13% to +17% resale appeal',
        items: [
          'Full-height matte charcoal pantry & hood unit',
          'Dark veined marble waterfall kitchen island',
          'Champagne gold handles, faucet & pendants',
          'Built-in oven tower & concealed dishwasher',
        ],
      },
    ],
  },
  {
    id: 'bedroom',
    label: 'Master Bedroom',
    subtitle: 'Bed wall, curtains, wardrobe & ambient lights',
    originalImg: BEDROOM_IMG,
    defaultArea: 320,
    designs: [
      {
        id: 'bedroom-forest-gold',
        name: 'Botanical Forest Suite',
        summary: 'Calming forest-green feature wall, warm cream bedding, brass sconces, and soft oak floors.',
        visualChange: 'Forest accent wall, cream upholstery, warm brass bedside lamps',
        renovatedImg: RENO_BEDROOM_FOREST_GOLD,
        swatches: [
          { label: 'Deep Pine', hex: '#153A2B' },
          { label: 'Soft Gold', hex: '#C99D42' },
          { label: 'Linen Cream', hex: '#F2ECE0' },
        ],
        costLow: 850000,
        costHigh: 1700000,
        roi: '+10% to +14% resale appeal',
        items: [
          'Matte deep-green feature wall behind headboard',
          'Warm brass bedside pendant lights',
          'Custom cream linen curtains & blackout lining',
          'Walnut side tables and textured area rug',
        ],
      },
      {
        id: 'bedroom-warm-classic',
        name: 'Sandstone Classic Suite',
        summary: 'Timeless paneled cream walls, tufted beige bed, espresso nightstands, and crystal chandelier.',
        visualChange: 'Sandstone wall molding, tufted neutral bed, espresso wood tables',
        renovatedImg: RENO_BEDROOM_WARM_CLASSIC,
        swatches: [
          { label: 'Warm Sandstone', hex: '#E7DCC7' },
          { label: 'Espresso', hex: '#5B4634' },
          { label: 'Antique Gold', hex: '#B5934C' },
        ],
        costLow: 950000,
        costHigh: 1900000,
        roi: '+11% to +15% resale appeal',
        items: [
          'Half-height wall wainscoting paneling',
          'Antique brass swing-arm wall reading lamps',
          'Full-height neutral pleated linen drapery',
          'Woven plush wool rug & classic wood flooring',
        ],
      },
      {
        id: 'bedroom-charcoal',
        name: 'Slate & Walnut Modern Suite',
        summary: 'Cool matte slate headboard wall, floating walnut bed, smoked taupe linen, and cove glow.',
        visualChange: 'Matte slate wall, floating walnut bed, recessed ceiling glow',
        renovatedImg: RENO_BEDROOM_CHARCOAL,
        swatches: [
          { label: 'Deep Slate', hex: '#262D30' },
          { label: 'Rich Walnut', hex: '#6B5038' },
          { label: 'Warm Amber', hex: '#D6B46C' },
        ],
        costLow: 1050000,
        costHigh: 2100000,
        roi: '+12% to +16% resale appeal',
        items: [
          'Textured matte charcoal wall behind bed',
          'Warm ceiling cove strip along accent wall',
          'Glass-drop brass bedside pendant lamps',
          'Black steel-frame sliding window refresh',
        ],
      },
    ],
  },
  {
    id: 'terrace',
    label: 'Rooftop Terrace',
    subtitle: 'Pergola, planters, outdoor lounge & string lights',
    originalImg: PENTHOUSE_IMG,
    defaultArea: 480,
    designs: [
      {
        id: 'terrace-forest-gold',
        name: 'Valley Pergola Lounge',
        summary: 'Teak wooden pergola strung with warm lights, forest-green planters, and cream outdoor sofas.',
        visualChange: 'Teak pergola & string lights, green planter boxes, sunset lounge seating',
        renovatedImg: RENO_TERRACE_FOREST_GOLD,
        swatches: [
          { label: 'Garden Green', hex: '#1A3B2A' },
          { label: 'Teak Timber', hex: '#C98C47' },
          { label: 'Stone Cream', hex: '#EDE4D3' },
        ],
        costLow: 900000,
        costHigh: 1950000,
        roi: '+11% to +15% resale appeal',
        items: [
          'Weather-treated teak overhead pergola structure',
          'Waterproof warm bulb string lights',
          'Forest-green painted planter boxes with local shrubs',
          'Anti-slip outdoor stone tile & lounge sofa set',
        ],
      },
      {
        id: 'terrace-modern-facade',
        name: 'Modern Evening Courtyard',
        summary: 'Architectural cream parapet walls, wooden slat privacy screens, and golden LED soffit lighting.',
        visualChange: 'Cream walls, warm wood slats, soft golden facade lighting',
        renovatedImg: RENO_EXTERIOR_MODERN,
        swatches: [
          { label: 'Stucco Cream', hex: '#F3EEE4' },
          { label: 'Walnut Slats', hex: '#754F32' },
          { label: 'Charcoal Steel', hex: '#24292B' },
        ],
        costLow: 1250000,
        costHigh: 2500000,
        roi: '+13% to +17% resale appeal',
        items: [
          'Weather-shield exterior cream stucco repaint',
          'Vertical WPC/walnut privacy screen slats',
          'Low-profile charcoal metal railing upgrade',
          'Warm recessed step & perimeter wall lights',
        ],
      },
    ],
  },
  {
    id: 'exterior',
    label: 'House Exterior',
    subtitle: 'Front elevation, paint color, gate, wood & lights',
    originalImg: HOUSE_EXTERIOR_ORIGINAL,
    defaultArea: 900,
    designs: [
      {
        id: 'exterior-cream-walnut',
        name: 'Cream & Walnut Modern',
        summary: 'Clean cream stucco elevation paired with warm walnut slats, charcoal gate, and golden dusk LEDs.',
        visualChange: 'Crisp cream paint, walnut facade slats, charcoal gate & warm soffit LEDs',
        renovatedImg: RENO_EXTERIOR_MODERN,
        swatches: [
          { label: 'Warm Cream', hex: '#F3EEE4' },
          { label: 'Walnut Wood', hex: '#754F32' },
          { label: 'Matte Charcoal', hex: '#24292B' },
        ],
        costLow: 1600000,
        costHigh: 3400000,
        roi: '+15% to +20% curb appeal',
        items: [
          'Full exterior weather-coat paint in warm cream',
          'Vertical timber/WPC cladding panels on upper level',
          'Matte charcoal steel gate & window frame coat',
          'Golden soffit downlights & pathway garden lamps',
        ],
      },
      {
        id: 'exterior-twilight-villa',
        name: 'Twilight Architectural Upgrade',
        summary: 'Dramatic dark charcoal trim, expansive glass glow, stone accents, and luxury lawn lighting.',
        visualChange: 'Charcoal & warm ivory contrast, glass balcony glow, illuminated garden',
        renovatedImg: HERO_IMAGE,
        swatches: [
          { label: 'Night Charcoal', hex: '#1F2427' },
          { label: 'Amber Glow', hex: '#E0B85A' },
          { label: 'Off-White Plaster', hex: '#F6F2E9' },
        ],
        costLow: 2200000,
        costHigh: 4500000,
        roi: '+16% to +22% curb appeal',
        items: [
          'Architectural dark charcoal soffit & trim finish',
          'Tempered glass balcony railing replacement',
          'Warm interior-to-exterior facade uplighting',
          'Redesigned stone walkway & lawn border',
        ],
      },
      {
        id: 'exterior-hill-courtyard',
        name: 'Green Hills Courtyard',
        summary: 'Lush valley landscaping, forest-green planters, warm timber seating, and terrace pergola.',
        visualChange: 'Green planters, teak pergola deck, warm evening string lights',
        renovatedImg: RENO_TERRACE_FOREST_GOLD,
        swatches: [
          { label: 'Forest Green', hex: '#1C3B2B' },
          { label: 'Warm Teak', hex: '#B78E5A' },
          { label: 'Sandstone', hex: '#E6DEC9' },
        ],
        costLow: 1400000,
        costHigh: 2900000,
        roi: '+13% to +17% curb appeal',
        items: [
          'Boundary planter boxes in matte forest green',
          'Outdoor teak pergola with ambient string lighting',
          'Natural stone driveway & terrace paving',
          'Native Soon Valley shrubs and garden lanterns',
        ],
      },
    ],
  },
];

function loadSavedPlans(): SavedRenovationPlan[] {
  try {
    const raw = localStorage.getItem(RENO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedRenovationPlan[]) : [];
  } catch {
    return [];
  }
}

export const AiRenovationPage: React.FC = () => {
  const { navigate, showToast, pushNotification } = useApp();
  const [studioMode, setStudioMode] = useState<'presets' | 'custom-upload'>('presets');
  const [selectedSpaceId, setSelectedSpaceId] = useState<HouseSpace['id']>('living');
  const [selectedDesignId, setSelectedDesignId] = useState<string>('living-forest-gold');

  const [customOriginalPhoto, setCustomOriginalPhoto] = useState<string | null>(null);
  const [customTargetPhoto, setCustomTargetPhoto] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [changeNotes, setChangeNotes] = useState('');

  const [promptInput, setPromptInput] = useState('');
  const [appliedPrompt, setAppliedPrompt] = useState<{
    text: string;
    summary: string;
    extras: string[];
  } | null>(null);

  const [areaSqft, setAreaSqft] = useState(420);
  const [tier, setTier] = useState<'Standard' | 'Premium' | 'Luxury'>('Premium');
  const [viewMode, setViewMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [splitPercent, setSplitPercent] = useState(50);
  const [savedPlans, setSavedPlans] = useState<SavedRenovationPlan[]>(loadSavedPlans);

  useEffect(() => {
    try {
      localStorage.setItem(RENO_STORAGE_KEY, JSON.stringify(savedPlans));
    } catch {
      // Ignore storage quota issues with very large uploaded images
    }
  }, [savedPlans]);

  useEffect(() => {
    let active = true;
    const loadRemotePlans = async () => {
      const res = await apiFetchRenovations();
      if (active && res.ok && res.data && res.data.plans.length > 0) {
        setSavedPlans(res.data.plans);
      }
    };
    void loadRemotePlans();
    return () => {
      active = false;
    };
  }, []);

  const activeSpace = HOUSE_SPACES.find((s) => s.id === selectedSpaceId) ?? HOUSE_SPACES[0];
  const activeDesign =
    activeSpace.designs.find((d) => d.id === selectedDesignId) ?? activeSpace.designs[0];

  const PROMPT_EXAMPLES = [
    'Living room mein forest green aur gold design kro with warm LED lights',
    'Kitchen ko white aur oak wood minimal bana do with marble',
    'Master bedroom dark charcoal & walnut modern luxury',
    'Ghar ka front cream stucco, walnut wood & charcoal gate',
    'Rooftop terrace par wooden pergola, plants aur string lights',
  ];

  const applyRenovationPrompt = (rawText?: string) => {
    const clean = (rawText ?? promptInput).trim();
    if (!clean) {
      showToast('Pehle apni renovation change prompt likhein.', 'error');
      return;
    }

    const q = clean.toLowerCase();

    // 1. Detect house/room space
    let nextSpace = activeSpace;
    if (q.includes('kitchen') || q.includes('کچن')) {
      nextSpace = HOUSE_SPACES.find((s) => s.id === 'kitchen') ?? activeSpace;
    } else if (q.includes('bedroom') || q.includes('bed ') || q.includes('بیڈروم') || q.includes('کمرا')) {
      nextSpace = HOUSE_SPACES.find((s) => s.id === 'bedroom') ?? activeSpace;
    } else if (q.includes('terrace') || q.includes('rooftop') || q.includes('roof') || q.includes('چھت')) {
      nextSpace = HOUSE_SPACES.find((s) => s.id === 'terrace') ?? activeSpace;
    } else if (
      q.includes('exterior') ||
      q.includes('front') ||
      q.includes('facade') ||
      q.includes('gate') ||
      q.includes('bahir') ||
      q.includes('باہر') ||
      q.includes('گیٹ') ||
      q.includes('فرنٹ')
    ) {
      nextSpace = HOUSE_SPACES.find((s) => s.id === 'exterior') ?? activeSpace;
    } else if (q.includes('living') || q.includes('lounge') || q.includes('tv') || q.includes('لاؤنج')) {
      nextSpace = HOUSE_SPACES.find((s) => s.id === 'living') ?? activeSpace;
    }

    // 2. Detect color / design option inside that space
    let nextDesign = nextSpace.designs[0];
    if (q.includes('charcoal') || q.includes('dark') || q.includes('black') || q.includes('slate') || q.includes('سیاہ') || q.includes('کالا') || q.includes('ڈارک')) {
      nextDesign =
        nextSpace.designs.find((d) => d.id.includes('charcoal') || d.id.includes('twilight')) ??
        nextSpace.designs[nextSpace.designs.length - 1];
    } else if (q.includes('white') || q.includes('ivory') || q.includes('minimal') || q.includes('cream') || q.includes('سفید') || q.includes('کریم')) {
      nextDesign =
        nextSpace.designs.find(
          (d) => d.id.includes('minimal') || d.id.includes('cream') || d.id.includes('classic')
        ) ?? nextSpace.designs[0];
    } else if (q.includes('classic') || q.includes('sand') || q.includes('beige') || q.includes('کلاسک')) {
      nextDesign =
        nextSpace.designs.find((d) => d.id.includes('classic') || d.id.includes('cream')) ??
        nextSpace.designs[0];
    } else if (q.includes('forest') || q.includes('green') || q.includes('emerald') || q.includes('gold') || q.includes('brass') || q.includes('سبز') || q.includes('ہرا') || q.includes('گولڈ')) {
      nextDesign =
        nextSpace.designs.find((d) => d.id.includes('forest') || d.id.includes('hill')) ??
        nextSpace.designs[0];
    } else if (q.includes('wood') || q.includes('oak') || q.includes('walnut') || q.includes('lakri') || q.includes('لکڑی')) {
      nextDesign =
        nextSpace.designs.find(
          (d) => d.id.includes('minimal') || d.id.includes('cream') || d.id.includes('forest')
        ) ?? nextSpace.designs[0];
    }

    // 3. Detect finish tier
    let nextTier = tier;
    if (q.includes('luxury') || q.includes('vip') || q.includes('مہنگا')) {
      nextTier = 'Luxury';
    } else if (q.includes('budget') || q.includes('simple') || q.includes('sasta') || q.includes('basic') || q.includes('سستا')) {
      nextTier = 'Standard';
    } else if (q.includes('modern') || q.includes('premium')) {
      nextTier = 'Premium';
    }

    // 4. Extract specific change items from prompt
    const extras: string[] = [];
    if (q.includes('led') || q.includes('light') || q.includes('lamp') || q.includes('لائٹ')) {
      extras.push('Custom warm LED / ambient lighting upgrade');
    }
    if (q.includes('marble') || q.includes('granite') || q.includes('ماربل')) {
      extras.push('Marble countertop / stone cladding finish');
    }
    if (q.includes('plant') || q.includes('garden') || q.includes('lawn') || q.includes('پودے')) {
      extras.push('Added indoor/outdoor greenery & planters');
    }
    if (q.includes('curtain') || q.includes('drape') || q.includes('پردے')) {
      extras.push('Tailored floor-to-ceiling curtains');
    }
    if (q.includes('ceiling') || q.includes('چھت') || q.includes('silin')) {
      extras.push('Updated false ceiling & recessed cove trim');
    }
    if (q.includes('cabinet') || q.includes('kitchen') || q.includes('wardrobe') || q.includes('الماری')) {
      extras.push('Custom cabinetry / laminate color refresh');
    }
    if (q.includes('sofa') || q.includes('furniture') || q.includes('bed') || q.includes('صوفہ')) {
      extras.push('Coordinated furniture & upholstery styling');
    }
    if (q.includes('gate') || q.includes('door') || q.includes('گیٹ') || q.includes('دروازہ')) {
      extras.push('Matte gate & trim repaint finish');
    }
    if (q.includes('paint') || q.includes('color') || q.includes('colour') || q.includes('رنگ') || q.includes('پینٹ')) {
      extras.push('Requested wall paint & accent color scheme');
    }

    setSelectedSpaceId(nextSpace.id);
    setSelectedDesignId(nextDesign.id);
    setAreaSqft(nextSpace.defaultArea);
    setTier(nextTier);
    setPromptInput(clean);
    setChangeNotes(clean);
    if (!customTargetPhoto) {
      // Keep user uploaded target photo only if they explicitly uploaded one
      setCustomTargetPhoto(null);
    }

    const summary = customTargetPhoto
      ? `Applied prompt brief to your uploaded design photo (${nextSpace.label}, ${nextTier} tier).`
      : `Switched to ${nextSpace.label} — ${nextDesign.name} (${nextTier} tier).`;

    setAppliedPrompt({ text: clean, summary, extras });
    showToast('Prompt applied! Renovation preview & plan updated.', 'success');
  };

  const handleSelectSpace = (space: HouseSpace) => {
    setSelectedSpaceId(space.id);
    setSelectedDesignId(space.designs[0].id);
    setAreaSqft(space.defaultArea);
    if (studioMode === 'presets') {
      setCustomOriginalPhoto(null);
      setCustomTargetPhoto(null);
    }
  };

  const readImageFile = (
    file: File | undefined,
    onLoad: (dataUrl: string) => void,
    successMsg: string
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WEBP).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoad(reader.result);
        showToast(successMsg, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const basePhoto = customOriginalPhoto ?? activeSpace.originalImg;
  const targetPhoto = customTargetPhoto ?? activeDesign.renovatedImg;
  const targetLabel = customTargetPhoto
    ? 'Customer Desired Design Photo'
    : `${activeDesign.name} (${activeSpace.label})`;
  const targetCaption = customTargetPhoto
    ? changeNotes.trim() || 'Your uploaded target design & color reference photo.'
    : activeDesign.visualChange;

  const multiplier = tier === 'Standard' ? 0.75 : tier === 'Luxury' ? 1.45 : 1;
  const areaFactor = Math.max(0.6, areaSqft / activeSpace.defaultArea);
  const estLow = Math.round(activeDesign.costLow * multiplier * areaFactor);
  const estHigh = Math.round(activeDesign.costHigh * multiplier * areaFactor);

  const handleSavePlan = async () => {
    const planName = customerName.trim() || 'Walk-in Customer';
    const budgetText = `${formatPKR(estLow)} – ${formatPKR(estHigh)}`;
    const newPlan: SavedRenovationPlan = {
      id: `reno-${Date.now()}`,
      customerName: planName,
      phone: customerPhone.trim(),
      spaceLabel: customOriginalPhoto ? `Custom ${activeSpace.label}` : activeSpace.label,
      styleName: customTargetPhoto ? 'Custom Target Photo' : activeDesign.name,
      budgetRange: budgetText,
      notes: changeNotes.trim() || activeDesign.visualChange,
      originalImg: basePhoto,
      targetImg: targetPhoto,
      createdAt: new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };

    setSavedPlans((prev) => [newPlan, ...prev]);
    void apiCreateRenovation({
      customerName: newPlan.customerName,
      phone: newPlan.phone,
      spaceLabel: newPlan.spaceLabel,
      styleName: newPlan.styleName,
      budgetRange: newPlan.budgetRange,
      notes: newPlan.notes,
      originalImg: newPlan.originalImg,
      targetImg: newPlan.targetImg,
    });
    pushNotification({
      title: `Renovation Plan Saved: ${newPlan.spaceLabel}`,
      message: `${planName} — ${newPlan.styleName} (${budgetText}).`,
      category: 'Messages',
      targetPage: 'ai-renovation',
    });

    const delivery = await sendToAllTeamEmails({
      subject: `Renovation Request: ${newPlan.spaceLabel} - ${newPlan.styleName}`,
      fields: {
        Form: 'AI Renovation Studio Request',
        Customer: planName,
        Phone: customerPhone.trim() || 'Not provided',
        Area: newPlan.spaceLabel,
        Style: newPlan.styleName,
        Tier: tier,
        Budget: budgetText,
        Changes: newPlan.notes,
      },
    });

    if (delivery.allSent) {
      showToast('Renovation plan saved & emailed to all 3 team emails!', 'success');
    } else if (delivery.anySent) {
      showToast(`Renovation plan saved & emailed to ${delivery.sentEmails.length}/3 emails.`, 'info');
    } else {
      showToast(`Plan saved locally. Activate FormSubmit in ${TEAM_EMAILS.join(', ')} for auto-email.`, 'info');
    }
  };

  const buildEmailHref = (plan: {
    customerName: string;
    phone: string;
    spaceLabel: string;
    styleName: string;
    budgetRange: string;
    notes: string;
  }) =>
    buildTeamMailto(`Renovation Request: ${plan.spaceLabel} - ${plan.styleName}`, [
      `Customer Name: ${plan.customerName}`,
      plan.phone ? `Phone: ${plan.phone}` : '',
      `House Area / Room: ${plan.spaceLabel}`,
      `Design / Color Style: ${plan.styleName}`,
      `Estimated Budget (${tier}): ${plan.budgetRange}`,
      '',
      'Requested Changes:',
      plan.notes,
    ]);

  return (
    <div className="bg-[#FBF8F1] py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#E6DEC9] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">
              AI Feature 02 · House Design &amp; Color Studio
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
              AI Home Renovation Studio
            </h1>
            <p className="text-sm text-[#525954] mt-2 max-w-2xl">
              Explore unique design and color upgrades tailored for each house area — or upload your own Original photo and Desired Change photo side by side to plan your renovation.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] p-1 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setStudioMode('presets')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                studioMode === 'presets'
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'text-[#525954] hover:text-[#1C1F1D]'
              }`}
            >
              House Designs &amp; Colors
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('custom-upload')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                studioMode === 'custom-upload'
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'text-[#525954] hover:text-[#1C1F1D]'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Customer 2-Photo Upload
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Sidebar */}
          <div className="lg:col-span-4 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 space-y-5">
            {studioMode === 'custom-upload' ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#1C1F1D]">
                    Upload Customer Photos (2 Slots)
                  </h2>
                  <p className="text-xs text-[#525954] mt-1">
                    Pehli slot mein ghar ki original pic aur doosri slot mein jo design/color change krna hai uski pic upload karein.
                  </p>
                </div>

                {/* Slot 1: Original Photo */}
                <div className="p-3 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1C1F1D]">1. Original House Photo</span>
                    {customOriginalPhoto && (
                      <button
                        type="button"
                        onClick={() => setCustomOriginalPhoto(null)}
                        className="text-xs text-[#9B3B2B] inline-flex items-center gap-1 hover:underline"
                      >
                        <X className="w-3 h-3" /> Reset
                      </button>
                    )}
                  </div>
                  <div className="aspect-[16/10] rounded-lg overflow-hidden bg-[#111413]">
                    <SafeImage
                      src={basePhoto}
                      alt="Original customer photo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-[#0E2B20]/40 bg-[#FEFCF8] text-xs font-semibold text-[#0E2B20] cursor-pointer hover:bg-[#E5EFEA]">
                    <UploadCloud className="w-4 h-4" />
                    {customOriginalPhoto ? 'Replace Original Photo' : 'Upload Original Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readImageFile(
                          e.target.files?.[0],
                          setCustomOriginalPhoto,
                          'Original house photo uploaded!'
                        )
                      }
                    />
                  </label>
                </div>

                {/* Slot 2: Desired Change Photo */}
                <div className="p-3 rounded-xl border border-[#C89B3C] bg-[#FDF9EE] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0E2B20]">
                      2. Desired Change / Design Photo
                    </span>
                    {customTargetPhoto && (
                      <button
                        type="button"
                        onClick={() => setCustomTargetPhoto(null)}
                        className="text-xs text-[#9B3B2B] inline-flex items-center gap-1 hover:underline"
                      >
                        <X className="w-3 h-3" /> Reset
                      </button>
                    )}
                  </div>
                  <div className="aspect-[16/10] rounded-lg overflow-hidden bg-[#111413]">
                    <SafeImage
                      src={targetPhoto}
                      alt="Desired renovation design photo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-[#C89B3C] bg-[#FEFCF8] text-xs font-semibold text-[#936E1E] cursor-pointer hover:bg-[#FAF1D8]">
                    <UploadCloud className="w-4 h-4" />
                    {customTargetPhoto ? 'Replace Desired Change Photo' : 'Upload Desired Change Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readImageFile(
                          e.target.files?.[0],
                          setCustomTargetPhoto,
                          'Desired change design photo uploaded!'
                        )
                      }
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#525954] mb-1">
                      House / Room Type
                    </label>
                    <select
                      value={selectedSpaceId}
                      onChange={(e) => {
                        const found = HOUSE_SPACES.find((s) => s.id === e.target.value);
                        if (found) handleSelectSpace(found);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                    >
                      {HOUSE_SPACES.map((space) => (
                        <option key={space.id} value={space.id}>
                          {space.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#525954] mb-1">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Ali Hassan"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#525954] mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#525954] mb-1">
                      What Colors / Changes Are Needed?
                    </label>
                    <textarea
                      rows={3}
                      value={changeNotes}
                      onChange={(e) => setChangeNotes(e.target.value)}
                      placeholder="e.g., Paint walls cream & forest green, change wooden cabinets, add warm LED lights..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-semibold text-[#1C1F1D] mb-2">
                    1. Select House / Room
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {HOUSE_SPACES.map((space) => (
                      <button
                        key={space.id}
                        type="button"
                        onClick={() => handleSelectSpace(space)}
                        className={`p-1.5 rounded-xl border text-left transition-colors ${
                          selectedSpaceId === space.id
                            ? 'border-[#0E2B20] bg-[#E5EFEA]'
                            : 'border-[#E6DEC9] bg-[#FBF8F1] hover:border-[#C89B3C]'
                        }`}
                      >
                        <div className="aspect-[4/3] rounded-lg overflow-hidden">
                          <SafeImage
                            src={space.originalImg}
                            alt={space.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="block text-xs font-semibold text-[#1C1F1D] mt-1.5 px-1">
                          {space.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1C1F1D] mb-1">
                    2. {activeSpace.label} Design &amp; Colors
                  </label>
                  <p className="text-xs text-[#6B736D] mb-2">{activeSpace.subtitle}</p>
                  <div className="space-y-2">
                    {activeSpace.designs.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setCustomTargetPhoto(null);
                          setSelectedDesignId(d.id);
                        }}
                        className={`w-full p-3 rounded-xl border text-left transition-colors ${
                          !customTargetPhoto && activeDesign.id === d.id
                            ? 'border-[#0E2B20] bg-[#E5EFEA]'
                            : 'border-[#E6DEC9] bg-[#FBF8F1] hover:border-[#C89B3C]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1C1F1D]">{d.name}</span>
                          <div className="flex gap-1 shrink-0">
                            {d.swatches.map((sw) => (
                              <span
                                key={sw.label}
                                className="w-4 h-4 rounded-full border border-black/15"
                                style={{ backgroundColor: sw.hex }}
                                title={sw.label}
                              />
                            ))}
                          </div>
                        </div>
                        <span className="block text-xs text-[#525954] mt-1">{d.visualChange}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6DEC9] space-y-2">
                  <div className="text-xs font-semibold text-[#525954]">
                    Have your own photos to compare?
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border border-dashed border-[#0E2B20]/40 bg-[#FBF8F1] text-xs font-semibold text-[#0E2B20] cursor-pointer hover:bg-[#E5EFEA] text-center">
                      <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                      Original Pic
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          readImageFile(
                            e.target.files?.[0],
                            (url) => {
                              setCustomOriginalPhoto(url);
                              setStudioMode('custom-upload');
                            },
                            'Original house photo loaded!'
                          )
                        }
                      />
                    </label>
                    <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border border-dashed border-[#C89B3C] bg-[#FDF9EE] text-xs font-semibold text-[#936E1E] cursor-pointer hover:bg-[#FAF1D8] text-center">
                      <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                      Change Pic
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          readImageFile(
                            e.target.files?.[0],
                            (url) => {
                              setCustomTargetPhoto(url);
                              setStudioMode('custom-upload');
                            },
                            'Desired change photo loaded!'
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">
                  Size (sq ft)
                </label>
                <input
                  type="number"
                  min={100}
                  max={5000}
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(Number(e.target.value) || activeSpace.defaultArea)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">
                  Finish Tier
                </label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as typeof tier)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                >
                  <option value="Standard">Standard</option>
                  <option value="Premium">Premium</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSavePlan}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
            >
              <Save className="w-4 h-4 text-[#DFB75B]" />
              Save This Renovation Plan
            </button>
          </div>

          {/* Preview & Estimate */}
          <div className="lg:col-span-8 space-y-6">
            {/* Customer AI Renovation Prompt Bar */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#C89B3C] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#936E1E]" />
                  <h2 className="text-sm font-bold text-[#1C1F1D]">
                    AI Renovation Prompt — Describe Your Desired Changes
                  </h2>
                </div>
                {appliedPrompt && (
                  <button
                    type="button"
                    onClick={() => {
                      setPromptInput('');
                      setAppliedPrompt(null);
                      setChangeNotes('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#525954] hover:text-[#1C1F1D]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>
              <p className="text-xs text-[#525954]">
                Write in English, Urdu, or Roman Urdu what color, furniture, lighting, or area you want changed (e.g., room, colors, wood, marble, LED lights, gate).
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyRenovationPrompt();
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="e.g., Kitchen ko white aur oak wood bana do with marble and warm LED lights..."
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#0E2B20] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-[#DFB75B]" />
                  Apply Changes
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => applyRenovationPrompt(example)}
                    className="px-2.5 py-1 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-[11px] font-medium text-[#2B302D] hover:border-[#C89B3C] hover:text-[#0E2B20] transition-colors text-left"
                  >
                    {example}
                  </button>
                ))}
              </div>
              {appliedPrompt && (
                <div className="pt-2.5 border-t border-[#E6DEC9] text-xs text-[#0E2B20] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Applied:</strong> {appliedPrompt.summary}
                  </span>
                  <span className="text-[#6B736D]">
                    Matched concept preview (live AI pixel editing of uploaded rooms connects in Phase 3)
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#525954]">
                Comparing {customOriginalPhoto ? 'Customer Original' : activeSpace.label} vs{' '}
                {customTargetPhoto ? 'Desired Change Photo' : activeDesign.name}
              </div>
              <div className="inline-flex rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('side-by-side')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'side-by-side'
                      ? 'bg-[#0E2B20] text-[#FBF8F1]'
                      : 'text-[#525954] hover:text-[#1C1F1D]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  Side-by-Side
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('slider')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === 'slider'
                      ? 'bg-[#0E2B20] text-[#FBF8F1]'
                      : 'text-[#525954] hover:text-[#1C1F1D]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Before / After Slider
                </button>
              </div>
            </div>

            {viewMode === 'side-by-side' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-xs font-bold text-[#525954]">
                      Original Photo · {customOriginalPhoto ? 'Customer Upload' : activeSpace.label}
                    </span>
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#111413]">
                    <SafeImage
                      key={basePhoto}
                      src={basePhoto}
                      alt="Original house space"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-[#6B736D] mt-2 px-1">
                    Current structure, paint colors, furniture, and lighting before changes.
                  </p>
                </div>

                <div className="bg-[#FEFCF8] rounded-2xl border border-[#C89B3C] p-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-xs font-bold text-[#0E2B20] inline-flex items-center gap-1.5">
                      <Paintbrush className="w-3.5 h-3.5 text-[#936E1E]" />
                      {targetLabel}
                    </span>
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#111413]">
                    <SafeImage
                      key={targetPhoto}
                      src={targetPhoto}
                      alt={targetLabel}
                      className="w-full h-full object-cover transition-opacity duration-300"
                    />
                  </div>
                  <p className="text-xs text-[#525954] mt-2 px-1">{targetCaption}</p>
                </div>
              </div>
            ) : (
              <div className="bg-[#FEFCF8] rounded-2xl border border-[#C89B3C] p-3">
                <div className="flex items-center justify-between mb-2 px-1 text-xs font-bold">
                  <span className="text-[#525954]">
                    Original · {customOriginalPhoto ? 'Customer Upload' : activeSpace.label}
                  </span>
                  <span className="text-[#0E2B20] inline-flex items-center gap-1.5">
                    <Paintbrush className="w-3.5 h-3.5 text-[#936E1E]" />
                    {customTargetPhoto ? 'Desired Change Photo' : activeDesign.name}
                  </span>
                </div>
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#111413] select-none">
                  <SafeImage
                    key={targetPhoto}
                    src={targetPhoto}
                    alt={targetLabel}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  >
                    <SafeImage
                      key={basePhoto}
                      src={basePhoto}
                      alt="Original house space"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#DFB75B] pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-[#0E2B20] border-2 border-[#DFB75B] text-[#FBF8F1] flex items-center justify-center shadow-lg">
                      <SlidersHorizontal className="w-4 h-4" />
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Compare original and renovated house"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                </div>
                <p className="text-xs text-[#525954] mt-2 px-1">{targetCaption}</p>
              </div>
            )}

            {/* Plan Breakdown */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E6DEC9]">
                <div>
                  <h2 className="text-xl font-bold text-[#1C1F1D]">
                    {activeSpace.label} — {customTargetPhoto ? 'Custom Renovation Brief' : activeDesign.name}
                  </h2>
                  <p className="text-sm text-[#525954] mt-1">
                    {customTargetPhoto
                      ? changeNotes.trim() || 'Side-by-side comparison of your original house photo and desired design change.'
                      : activeDesign.summary}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs text-[#525954]">Estimated Budget ({tier})</div>
                  <div className="text-2xl font-bold text-[#0E2B20] tabular-nums">
                    {formatPKR(estLow)} – {formatPKR(estHigh)}
                  </div>
                  <div className="text-xs font-semibold text-[#936E1E]">{activeDesign.roi}</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-bold text-[#1C1F1D] mb-3">Recommended Scope</h3>
                  <ul className="space-y-2 text-sm text-[#2B302D]">
                    {[...activeDesign.items, ...(appliedPrompt?.extras ?? [])].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0E2B20] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#1C1F1D] mb-3">
                    {activeSpace.label} Color Palette
                  </h3>
                  <div className="space-y-2.5">
                    {activeDesign.swatches.map((sw) => (
                      <div key={sw.label} className="flex items-center gap-3">
                        <span
                          className="w-9 h-9 rounded-lg border border-black/15 shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <div>
                          <div className="text-sm font-semibold text-[#1C1F1D]">{sw.label}</div>
                          <div className="text-xs text-[#6B736D] tabular-nums">{sw.hex}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#E6DEC9] flex flex-wrap items-center justify-between gap-3">
                <a
                  href={buildEmailHref({
                    customerName: customerName.trim() || 'Smart Estate AI Visitor',
                    phone: customerPhone.trim(),
                    spaceLabel: activeSpace.label,
                    styleName: customTargetPhoto ? 'Custom 2-Photo Design' : activeDesign.name,
                    budgetRange: `${formatPKR(estLow)} – ${formatPKR(estHigh)}`,
                    notes: changeNotes.trim() || activeDesign.visualChange,
                  })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#936E1E] hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  Send This Plan via Email
                </a>
                <button
                  type="button"
                  onClick={() => navigate('ai-valuation')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E2B20] hover:text-[#936E1E]"
                >
                  Check Property Valuation Impact <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Saved Customer Renovation Plans */}
            {savedPlans.length > 0 && (
              <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-lg font-bold text-[#1C1F1D]">
                    Saved Renovation Plans ({savedPlans.length})
                  </h2>
                  <span className="text-xs text-[#525954]">Original vs Desired Change</span>
                </div>
                <div className="space-y-4">
                  {savedPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                    >
                      <div className="sm:col-span-5 grid grid-cols-2 gap-2">
                        <div>
                          <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#111413]">
                            <SafeImage
                              src={plan.originalImg}
                              alt="Saved original"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="block text-[11px] text-[#525954] mt-1">Original</span>
                        </div>
                        <div>
                          <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#111413]">
                            <SafeImage
                              src={plan.targetImg}
                              alt="Saved target design"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="block text-[11px] font-semibold text-[#0E2B20] mt-1">
                            Desired Change
                          </span>
                        </div>
                      </div>
                      <div className="sm:col-span-7 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#1C1F1D]">
                              {plan.customerName} · {plan.spaceLabel}
                            </div>
                            <div className="text-xs text-[#525954]">
                              {plan.styleName} · {plan.createdAt}
                              {plan.phone ? ` · ${plan.phone}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSavedPlans((prev) => prev.filter((item) => item.id !== plan.id));
                              void apiDeleteRenovation(plan.id);
                            }}
                            aria-label="Remove saved plan"
                            className="p-1 text-[#6B736D] hover:text-[#9B3B2B]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#2B302D]">{plan.notes}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs font-bold text-[#0E2B20] tabular-nums">
                            {plan.budgetRange}
                          </span>
                          <a
                            href={buildEmailHref(plan)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#936E1E] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Email Plan
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


