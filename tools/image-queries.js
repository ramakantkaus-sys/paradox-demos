/**
 * image-queries.js — the search query for every image slot, scoped by industry.
 *
 * WHY THIS FILE EXISTS
 * The first version keyed queries by label alone. That put photographs of teeth on a
 * skincare clinic, because a single global 'before-after' -> "teeth whitening" override
 * matched dermatology as well as dental. Same class of bug sent bridal makeup to a
 * jewellery shop and a generic "doctor" to an optometrist.
 *
 * Resolution order:
 *   1. BY_INDUSTRY[folder][label]   exact, industry-correct
 *   2. SHARED[label]                genuinely industry-neutral
 *   3. INDUSTRY[folder] + label     last resort, and a warning is printed
 *
 * Rule of thumb when adding: if a label could mean two different things in two trades,
 * it belongs in BY_INDUSTRY, never in SHARED.
 */

const INDUSTRY = {
  dental: 'dental clinic', dermatology: 'skin clinic', eye: 'optometrist eye clinic',
  physiotherapy: 'physiotherapy clinic', beauty: 'beauty salon', food: 'restaurant',
  professional: 'professional office', retail: 'retail store',
  multipage: 'dental clinic', animated: 'luxury brand',
}

/** Industry-neutral: means the same thing everywhere. */
const SHARED = {
  'google-map': 'city street aerial view',
  article: 'open notebook desk writing flatlay',
  blank: 'dark abstract luxury texture background',
}

const BY_INDUSTRY = {
  dental: {
    'before-after': 'bright white teeth smile close up dental',
    'luxury-smile': 'woman confident bright smile portrait',
    'happy-patient': 'happy patient dental chair smiling',
    'smiling-family': 'happy family smiling together portrait',
    'modern-clinic-photo': 'modern dental clinic interior bright',
    'bright-modern-clinic': 'bright modern dental surgery interior',
    'our-clinic': 'modern dental clinic reception interior',
    'our-cozy-clinic': 'warm cosy dental waiting room',
    'private-suite': 'private dental treatment room modern',
    'accredited-facility': 'modern dental equipment sterile clinic',
    dr: 'dentist portrait white coat professional',
  },
  multipage: {
    'aster-dental': 'modern dental clinic interior bright',
    'our-clinic': 'dental clinic reception interior modern',
    'dr-a': 'female dentist portrait professional',
    'dr-k': 'male dentist portrait professional',
    'dr-s': 'dentist portrait clinic professional',
  },
  dermatology: {
    // The reported bug. Skin, not teeth.
    'before-after': 'clear glowing facial skin close up complexion',
    'luxury-skin': 'luxury facial skincare treatment spa',
    'natural-glow': 'woman glowing natural skin portrait',
    'radiant-skin': 'radiant healthy skin face close up',
    'skin-care': 'skincare products serum flatlay',
    'glow-studio': 'aesthetic skin clinic treatment room',
    dr: 'dermatologist portrait white coat professional',
  },
  eye: {
    dr: 'optometrist portrait eye examination',
    'eye-care': 'eye examination optometrist equipment',
    'eye-hospital': 'modern eye hospital interior clinic',
    'eyewear-studio': 'eyewear boutique glasses display interior',
    frames: 'eyeglasses frames display optician shelf',
    'glasses-free-life': 'person outdoors without glasses clear vision',
    'precision-vision': 'eye examination phoropter close up',
    'surgical-suite': 'modern operating theatre surgical suite',
  },
  physiotherapy: {
    pt: 'physiotherapist treating patient clinic',
    'physio-session': 'physiotherapy session treatment table',
    'athletic-recovery': 'athlete stretching recovery physiotherapy',
    'caring-rehab': 'physiotherapist helping patient walk rehabilitation',
    'rehab-centre': 'rehabilitation gym equipment clinic interior',
    'calm-studio': 'calm therapy studio interior natural light',
  },
  beauty: {
    // Beauty bridal is makeup. Retail bridal is jewellery. Hence the split.
    bridal: 'bridal makeup portrait elegant',
    'bridal-glam': 'bridal makeup glamour portrait',
    'salon-interior': 'beauty salon interior modern chairs',
    'spa-sanctuary': 'spa treatment room candles calm',
    'yoga-studio': 'yoga studio interior natural light',
    'beauty-bar': 'beauty salon makeup bar interior',
    stylist: 'hair stylist portrait salon',
    coach: 'yoga wellness instructor portrait',
    hair: 'hairdresser styling hair salon',
    makeup: 'makeup artist applying cosmetics',
    colour: 'hair colouring salon foils',
    brows: 'eyebrow shaping treatment close up',
    lashes: 'eyelash extension treatment close up',
    nails: 'manicure nail salon hands',
    glam: 'glamour makeup studio portrait',
    editorial: 'fashion beauty editorial studio portrait',
    party: 'party glamour makeup celebration',
    relax: 'relaxing massage spa treatment',
    therapy: 'massage therapy hands treatment',
    lounge: 'salon waiting lounge interior comfortable',
    garden: 'zen garden greenery calm',
  },
  food: {
    ambiance: 'restaurant interior warm ambient lighting evening',
    interior: 'restaurant dining room interior design',
    room: 'private dining room restaurant',
    'cosy-cafe': 'cosy cafe interior warm wooden',
    'our-chef': 'chef portrait professional kitchen',
    'the-chef': 'chef portrait professional kitchen',
    'our-baristas': 'barista making coffee cafe',
    'live-counter': 'live cooking station chef counter',
    'signature-dish': 'gourmet signature dish plated fine dining',
    'plated-art': 'artistic plated gourmet dish',
    dish: 'gourmet plated dish restaurant',
    detail: 'food detail close up macro gourmet',
    amuse: 'gourmet appetiser fine dining small plate',
    main: 'gourmet main course fine dining plate',
    dessert: 'elegant plated dessert restaurant',
    'dessert-bar': 'dessert display counter patisserie',
    biryani: 'biryani indian rice dish served',
    curry: 'indian curry dish bowl',
    tandoor: 'tandoor clay oven indian bread',
    buffet: 'buffet spread food display',
    'event-spread': 'catering event food spread table',
    wedding: 'wedding banquet table setting elegant',
    brunch: 'brunch table spread breakfast',
    wine: 'wine glasses bottle restaurant',
    coffee: 'coffee cup latte art cafe',
    bread: 'artisan bread loaf bakery',
    breads: 'assorted artisan breads bakery',
    bakes: 'fresh baked goods bakery display',
    'fresh-bakes': 'fresh bakery display pastries',
    pastries: 'french pastries display bakery',
    cake: 'decorated celebration cake',
    cakes: 'assorted cakes bakery display',
    'custom-cake': 'custom decorated tiered cake',
    cupcakes: 'cupcakes decorated display',
    cookies: 'cookies biscuits bakery display',
    tart: 'fruit tart pastry close up',
  },
  professional: {
    ca: 'accountant portrait office professional',
    adv: 'lawyer portrait office professional',
    'our-office': 'modern professional office interior',
    chambers: 'law office library chambers interior',
    justice: 'law books gavel legal desk',
    advisory: 'business advisory meeting office',
    'trusted-advisors': 'business team meeting professional office',
    'wealth-planning': 'financial planning documents charts desk',
    growth: 'business growth chart analytics screen',
    'growth-dashboard': 'analytics dashboard screen laptop',
    campaign: 'marketing team whiteboard planning',
    social: 'social media content creation phone',
    website: 'web design mockup laptop screen',
    brand: 'brand identity design flatlay',
  },
  retail: {
    // Jewellery
    bridal: 'bridal gold jewellery necklace set',
    bangles: 'gold bangles bracelets jewellery',
    diamond: 'diamond jewellery close up sparkle',
    'fine-jewellery': 'fine jewellery display luxury',
    gold: 'gold jewellery close up luxury',
    necklace: 'gold necklace jewellery close up',
    earrings: 'diamond earrings jewellery close up',
    ring: 'diamond ring close up jewellery',
    craftsmanship: 'artisan hands crafting jewellery workshop',
    'new-collection': 'jewellery collection display luxury',
    // Fashion
    'co-ord': 'women co-ord set fashion outfit',
    dress: 'elegant dress fashion boutique',
    'kurta-set': 'indian kurta set ethnic wear',
    saree: 'indian saree silk fabric elegant',
    'look-1': 'fashion model outfit lookbook studio',
    'look-2': 'fashion editorial outfit street style',
    'look-3': 'fashion model posing studio outfit',
    'look-4': 'fashion lookbook outfit portrait',
    // Electronics
    earbuds: 'wireless earbuds product close up',
    gadgets: 'tech gadgets flatlay electronics',
    laptop: 'laptop computer product on desk',
    phone: 'smartphone product close up',
    'smart-tv': 'large television screen living room',
    // Furniture and home
    bed: 'bedroom bed furniture interior',
    bedroom: 'modern bedroom interior design',
    dining: 'dining table chairs interior',
    living: 'living room furniture interior',
    'living-room': 'modern living room interior design',
    sofa: 'sofa couch furniture interior',
    table: 'wooden table furniture close up',
    wardrobe: 'wardrobe closet furniture interior',
    // Grocery
    cleaning: 'cleaning products household shelf',
    combo: 'grocery product bundle packaged',
    daily: 'daily grocery essentials basket',
    fresh: 'fresh vegetables produce market',
    'fresh-groceries': 'fresh groceries vegetables basket',
    snacks: 'packaged snacks shelf display',
    office: 'modern office supplies desk',
  },
  animated: {
    // The animated demos are a jewellery brand and a restaurant.
    bridal: 'bridal diamond jewellery luxury close up',
    solitaire: 'diamond solitaire ring close up',
    necklace: 'diamond necklace luxury jewellery',
    earrings: 'diamond earrings luxury close up',
    craftsmanship: 'jeweller hands crafting workshop',
    'the-chef': 'chef portrait fine dining kitchen',
    amuse: 'gourmet amuse bouche fine dining',
    main: 'gourmet main course fine dining',
    dessert: 'elegant plated dessert fine dining',
  },
}

/** Resolve a query. Returns { query, source } so callers can warn on fallbacks. */
function queryFor(folder, label) {
  const scoped = BY_INDUSTRY[folder] && BY_INDUSTRY[folder][label]
  if (scoped) return { query: scoped, source: 'industry' }
  if (SHARED[label]) return { query: SHARED[label], source: 'shared' }
  const base = INDUSTRY[folder] || 'modern business'
  return { query: base + ' ' + label.replace(/-/g, ' '), source: 'FALLBACK' }
}

module.exports = { INDUSTRY, SHARED, BY_INDUSTRY, queryFor }
