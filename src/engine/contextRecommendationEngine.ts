import type {
  AtelierMood,
  ContextCompatibilityGroup,
  ContextCompatibilityLevel,
  FragranceAtmosphere,
  FragranceNote,
  FragranceOccasion,
  OlfactoryFamily,
  ReferencePerfume,
} from '../types/fragrance';

export const FRAGRANCE_OCCASIONS: FragranceOccasion[] = [
  'everyday',
  'workplace',
  'professional',
  'date',
  'party',
  'formal',
  'ceremony',
  'travel',
  'active',
];

export const FRAGRANCE_ATMOSPHERES: FragranceAtmosphere[] = [
  'luxury-elegant',
  'romantic',
  'mysterious-dark',
  'fresh-energetic',
  'calm-relaxing',
  'minimalist-clean',
  'classic-refined',
];

export const OCCASION_LABELS: Record<FragranceOccasion, string> = {
  everyday: 'Everyday',
  workplace: 'Workplace',
  professional: 'Professional',
  date: 'Date Night',
  party: 'Party',
  formal: 'Formal Gala',
  ceremony: 'Ceremony',
  travel: 'Travel',
  active: 'Active',
};

export const ATMOSPHERE_LABELS: Record<FragranceAtmosphere, string> = {
  'luxury-elegant': 'Luxury & Elegant',
  romantic: 'Romantic',
  'mysterious-dark': 'Mysterious & Dark',
  'fresh-energetic': 'Fresh & Energetic',
  'calm-relaxing': 'Calm & Relaxing',
  'minimalist-clean': 'Minimalist & Clean',
  'classic-refined': 'Classic & Refined',
};

interface ContextMaterialAffinity {
  preferredFamilies: OlfactoryFamily[];
  preferredLayers?: ('top' | 'heart' | 'base')[];
  preferredNoteIds: string[];
  facetWeights: {
    warmth?: number;
    freshness?: number;
    sweetness?: number;
    dryness?: number;
    smokiness?: number;
    floralcy?: number;
  };
  intensityTarget: 'low' | 'mid' | 'high';
  preferredTimesOfDay: ('day' | 'evening' | 'night')[];
  preferredSeasons: ('spring' | 'summer' | 'autumn' | 'winter')[];
  scentoFamilyHints: string[];
  scentoAccordHints: string[];
}

export const OCCASION_RULES: Record<FragranceOccasion, ContextMaterialAffinity> = {
  everyday: {
    preferredFamilies: ['Citrus', 'Aromatic & Herbal', 'Musk & Skin'],
    preferredNoteIds: ['bergamot', 'neroli', 'lavender', 'musk', 'cedarwood'],
    facetWeights: { freshness: 0.35, dryness: 0.15, warmth: 0.1 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['spring', 'summer', 'autumn'],
    scentoFamilyHints: ['sunlit citrus', 'skin musk', 'green leaf', 'petal garden'],
    scentoAccordHints: ['fresh', 'clean', 'citrusy', 'airy', 'musky'],
  },
  workplace: {
    preferredFamilies: ['Citrus', 'Aromatic & Herbal', 'Woody', 'Musk & Skin'],
    preferredNoteIds: ['bergamot', 'petitgrain', 'iris', 'musk', 'cedarwood', 'vetiver'],
    facetWeights: { freshness: 0.3, dryness: 0.25, smokiness: -0.2 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['spring', 'summer', 'autumn', 'winter'],
    scentoFamilyHints: ['skin musk', 'wood & root', 'sunlit citrus', 'powder veil', 'green leaf'],
    scentoAccordHints: ['clean', 'powdery', 'herbal', 'woody', 'fresh'],
  },
  professional: {
    preferredFamilies: ['Woody', 'Aromatic & Herbal', 'Spicy'],
    preferredNoteIds: ['bergamot', 'juniper', 'iris', 'cardamom', 'cedarwood', 'vetiver'],
    facetWeights: { dryness: 0.35, freshness: 0.2, sweetness: -0.15 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['day', 'evening'],
    preferredSeasons: ['autumn', 'spring', 'winter'],
    scentoFamilyHints: ['wood & root', 'powder veil', 'green leaf', 'salt & mineral'],
    scentoAccordHints: ['woody', 'herbal', 'earthy', 'powdery', 'spicy'],
  },
  date: {
    preferredFamilies: ['Floral', 'Amber & Oriental', 'Spicy', 'Musk & Skin'],
    preferredNoteIds: ['pink-pepper', 'rose', 'jasmine', 'vanilla', 'amber', 'tonka-bean'],
    facetWeights: { warmth: 0.35, sweetness: 0.25, floralcy: 0.25 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['evening', 'night'],
    preferredSeasons: ['autumn', 'winter', 'spring'],
    scentoFamilyHints: ['amber & resin', 'velvet sweet', 'white bloom', 'petal garden', 'spice route'],
    scentoAccordHints: ['warm', 'floral', 'creamy', 'sweet', 'musky'],
  },
  party: {
    preferredFamilies: ['Amber & Oriental', 'Spicy', 'Smoky & Leather'],
    preferredNoteIds: ['mandarin', 'pink-pepper', 'cinnamon', 'saffron', 'vanilla', 'tonka-bean'],
    facetWeights: { warmth: 0.3, sweetness: 0.3, smokiness: 0.15 },
    intensityTarget: 'high',
    preferredTimesOfDay: ['night', 'evening'],
    preferredSeasons: ['autumn', 'winter'],
    scentoFamilyHints: ['velvet sweet', 'amber & resin', 'spice route', 'oud court'],
    scentoAccordHints: ['sweet', 'warm', 'spicy', 'resinous', 'smoky'],
  },
  formal: {
    preferredFamilies: ['Floral', 'Woody', 'Amber & Oriental'],
    preferredNoteIds: ['neroli', 'rose', 'iris', 'sandalwood', 'amber', 'cedarwood'],
    facetWeights: { floralcy: 0.25, warmth: 0.25, dryness: 0.2 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['evening', 'night'],
    preferredSeasons: ['autumn', 'winter', 'spring'],
    scentoFamilyHints: ['white bloom', 'powder veil', 'amber & resin', 'wood & root'],
    scentoAccordHints: ['floral', 'powdery', 'warm', 'woody', 'resinous'],
  },
  ceremony: {
    preferredFamilies: ['Smoky & Leather', 'Amber & Oriental', 'Spicy', 'Floral'],
    preferredNoteIds: ['saffron', 'rose', 'cinnamon', 'oud-smoke', 'amber', 'sandalwood'],
    facetWeights: { warmth: 0.35, smokiness: 0.3, floralcy: 0.15 },
    intensityTarget: 'high',
    preferredTimesOfDay: ['evening', 'night'],
    preferredSeasons: ['autumn', 'winter'],
    scentoFamilyHints: ['oud court', 'smoke & leather', 'amber & resin', 'petal garden'],
    scentoAccordHints: ['resinous', 'smoky', 'warm', 'leathery', 'spicy'],
  },
  travel: {
    preferredFamilies: ['Citrus', 'Aromatic & Herbal', 'Woody'],
    preferredNoteIds: ['sea-salt', 'grapefruit', 'mandarin', 'geranium', 'vetiver', 'cedarwood'],
    facetWeights: { freshness: 0.38, dryness: 0.22 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['summer', 'spring'],
    scentoFamilyHints: ['salt & mineral', 'sunlit citrus', 'orchard fruit', 'green leaf'],
    scentoAccordHints: ['salty', 'fresh', 'citrusy', 'herbal', 'clean'],
  },
  active: {
    preferredFamilies: ['Citrus', 'Aromatic & Herbal', 'Musk & Skin'],
    preferredNoteIds: ['lemon', 'grapefruit', 'juniper', 'sea-salt', 'lavender', 'musk'],
    facetWeights: { freshness: 0.45, dryness: 0.2, sweetness: -0.25 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['summer', 'spring'],
    scentoFamilyHints: ['sunlit citrus', 'salt & mineral', 'green leaf', 'skin musk'],
    scentoAccordHints: ['fresh', 'citrusy', 'clean', 'salty', 'herbal'],
  },
};

export const ATMOSPHERE_RULES: Record<FragranceAtmosphere, ContextMaterialAffinity> = {
  'luxury-elegant': {
    preferredFamilies: ['Floral', 'Amber & Oriental', 'Woody'],
    preferredNoteIds: ['bergamot', 'iris', 'rose', 'saffron', 'sandalwood', 'amber'],
    facetWeights: { warmth: 0.25, floralcy: 0.22, dryness: 0.18 },
    intensityTarget: 'high',
    preferredTimesOfDay: ['evening', 'night'],
    preferredSeasons: ['autumn', 'winter', 'spring'],
    scentoFamilyHints: ['amber & resin', 'powder veil', 'white bloom', 'wood & root'],
    scentoAccordHints: ['warm', 'powdery', 'floral', 'resinous', 'creamy'],
  },
  romantic: {
    preferredFamilies: ['Floral', 'Amber & Oriental', 'Musk & Skin'],
    preferredNoteIds: ['mandarin', 'neroli', 'rose', 'jasmine', 'vanilla', 'musk'],
    facetWeights: { floralcy: 0.38, sweetness: 0.25, warmth: 0.2 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['evening', 'day'],
    preferredSeasons: ['spring', 'autumn'],
    scentoFamilyHints: ['petal garden', 'white bloom', 'velvet sweet', 'skin musk'],
    scentoAccordHints: ['floral', 'sweet', 'creamy', 'warm', 'musky'],
  },
  'mysterious-dark': {
    preferredFamilies: ['Smoky & Leather', 'Spicy', 'Woody'],
    preferredNoteIds: ['black-tea', 'saffron', 'oud-smoke', 'patchouli', 'amber', 'vetiver'],
    facetWeights: { smokiness: 0.42, warmth: 0.25, dryness: 0.25, freshness: -0.2 },
    intensityTarget: 'high',
    preferredTimesOfDay: ['night', 'evening'],
    preferredSeasons: ['autumn', 'winter'],
    scentoFamilyHints: ['smoke & leather', 'oud court', 'amber & resin', 'spice route'],
    scentoAccordHints: ['smoky', 'leathery', 'resinous', 'earthy', 'warm'],
  },
  'fresh-energetic': {
    preferredFamilies: ['Citrus', 'Aromatic & Herbal'],
    preferredNoteIds: ['bergamot', 'lemon', 'grapefruit', 'pink-pepper', 'juniper', 'sea-salt'],
    facetWeights: { freshness: 0.48, dryness: 0.15, sweetness: -0.1 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['spring', 'summer'],
    scentoFamilyHints: ['sunlit citrus', 'salt & mineral', 'green leaf', 'orchard fruit'],
    scentoAccordHints: ['fresh', 'citrusy', 'salty', 'herbal', 'clean'],
  },
  'calm-relaxing': {
    preferredFamilies: ['Aromatic & Herbal', 'Woody', 'Musk & Skin'],
    preferredNoteIds: ['lavender', 'black-tea', 'sandalwood', 'musk', 'petitgrain', 'iris'],
    facetWeights: { dryness: 0.2, warmth: 0.15, freshness: 0.15, smokiness: -0.1 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day', 'evening'],
    preferredSeasons: ['spring', 'autumn'],
    scentoFamilyHints: ['skin musk', 'green leaf', 'wood & root', 'powder veil'],
    scentoAccordHints: ['herbal', 'creamy', 'clean', 'musky', 'powdery'],
  },
  'minimalist-clean': {
    preferredFamilies: ['Musk & Skin', 'Citrus', 'Aromatic & Herbal'],
    preferredNoteIds: ['sea-salt', 'petitgrain', 'iris', 'musk', 'cedarwood', 'bergamot'],
    facetWeights: { freshness: 0.3, dryness: 0.25, sweetness: -0.25, smokiness: -0.2 },
    intensityTarget: 'low',
    preferredTimesOfDay: ['day'],
    preferredSeasons: ['spring', 'summer', 'autumn'],
    scentoFamilyHints: ['skin musk', 'salt & mineral', 'powder veil', 'sunlit citrus'],
    scentoAccordHints: ['clean', 'musky', 'fresh', 'powdery', 'salty'],
  },
  'classic-refined': {
    preferredFamilies: ['Woody', 'Floral', 'Aromatic & Herbal'],
    preferredNoteIds: ['bergamot', 'neroli', 'rose', 'lavender', 'geranium', 'vetiver', 'cedarwood'],
    facetWeights: { dryness: 0.28, floralcy: 0.2, freshness: 0.18 },
    intensityTarget: 'mid',
    preferredTimesOfDay: ['day', 'evening'],
    preferredSeasons: ['spring', 'autumn'],
    scentoFamilyHints: ['wood & root', 'petal garden', 'green leaf', 'sunlit citrus'],
    scentoAccordHints: ['woody', 'floral', 'herbal', 'earthy', 'citrusy'],
  },
};

export function inferLegacyMoodFromContext(
  occasion: FragranceOccasion,
  atmosphere: FragranceAtmosphere
): AtelierMood {
  if (atmosphere === 'mysterious-dark' || occasion === 'party') return 'Evening Noir';
  if (occasion === 'ceremony' || atmosphere === 'luxury-elegant' || atmosphere === 'romantic') {
    return 'Velvet Ceremony';
  }
  if (atmosphere === 'calm-relaxing' || occasion === 'professional') return 'Botanical Solitude';
  return 'Daylight Atelier';
}

export function mapLegacyMoodToContext(mood?: AtelierMood): {
  occasion: FragranceOccasion;
  atmosphere: FragranceAtmosphere;
} {
  switch (mood) {
    case 'Evening Noir':
      return { occasion: 'date', atmosphere: 'mysterious-dark' };
    case 'Botanical Solitude':
      return { occasion: 'everyday', atmosphere: 'calm-relaxing' };
    case 'Velvet Ceremony':
      return { occasion: 'ceremony', atmosphere: 'luxury-elegant' };
    case 'Daylight Atelier':
    default:
      return { occasion: 'everyday', atmosphere: 'fresh-energetic' };
  }
}

export function scoreNoteForContext(
  note: FragranceNote,
  occasion: FragranceOccasion,
  atmosphere: FragranceAtmosphere
): number {
  const occ = OCCASION_RULES[occasion];
  const atm = ATMOSPHERE_RULES[atmosphere];
  let score = 0;

  if (occ.preferredFamilies.includes(note.family)) score += 16;
  if (atm.preferredFamilies.includes(note.family)) score += 18;
  if (occ.preferredNoteIds.includes(note.id)) score += 18;
  if (atm.preferredNoteIds.includes(note.id)) score += 20;

  for (const [facet, weight] of Object.entries(occ.facetWeights)) {
    const val = note.facets[facet as keyof typeof note.facets] ?? 0;
    score += val * (weight ?? 0) * 0.25;
  }
  for (const [facet, weight] of Object.entries(atm.facetWeights)) {
    const val = note.facets[facet as keyof typeof note.facets] ?? 0;
    score += val * (weight ?? 0) * 0.28;
  }

  const scoreIntensityMatch = (target: 'low' | 'mid' | 'high') => {
    if (target === 'low') return (100 - note.intensity) * 0.14;
    if (target === 'high') return note.intensity * 0.14;
    return 14 - Math.abs(note.intensity - 75) * 0.18;
  };
  score += scoreIntensityMatch(occ.intensityTarget) + scoreIntensityMatch(atm.intensityTarget);

  return score;
}

export interface ContextCompatibilityAssessment {
  contextCompatibility: ContextCompatibilityGroup;
  occasionCompatibility: ContextCompatibilityLevel;
  atmosphereCompatibility: ContextCompatibilityLevel;
  contextBoostFactor: number;
  occasionReason: string;
  atmosphereReason: string;
  verifiedFacts: {
    timesOfDay: string[];
    seasons: string[];
    derivedNote: string;
  };
}

function scoreAffinityAgainstPerfume(
  perfume: ReferencePerfume,
  rule: ContextMaterialAffinity,
  mode: 'occasion' | 'atmosphere'
): { level: ContextCompatibilityLevel; numeric: number; reason: string } {
  const times = (perfume.timesOfDay ?? []).map((t) => t.toLowerCase());
  const seasons = (perfume.seasons ?? []).map((s) => s.toLowerCase());
  const accords = perfume.accords.map((a) => a.toLowerCase());
  const fam = perfume.family.toLowerCase();
  const sec = (perfume.secondaryFamily ?? '').toLowerCase();

  const hasTimeData = times.length > 0;
  const hasSeasonData = seasons.length > 0;
  const hasFamilyOrAccord = Boolean(perfume.family && perfume.family !== 'Unclassified') || accords.length > 0;

  if (!hasTimeData && !hasSeasonData && !hasFamilyOrAccord) {
    return {
      level: 'insufficient-data',
      numeric: 0.4,
      reason: 'Reference record lacks time-of-day, season, and family metadata.',
    };
  }

  const timeHits = rule.preferredTimesOfDay.filter((t) => times.includes(t));
  const seasonHits = rule.preferredSeasons.filter((s) => seasons.includes(s));
  const familyHit =
    rule.scentoFamilyHints.some((h) => fam.includes(h) || sec.includes(h));
  const accordHits = rule.scentoAccordHints.filter((h) =>
    accords.some((a) => a.includes(h) || h.includes(a))
  );

  // Check if perfume explicitly conflicts with time-of-day (e.g., strict night-only vs active daytime)
  const dayOnlyPerfume = times.length === 1 && times[0] === 'day';
  const nightOnlyPerfume = times.length === 1 && times[0] === 'night';
  const wantsDayOnly =
    rule.preferredTimesOfDay.length === 1 && rule.preferredTimesOfDay[0] === 'day';
  const wantsNightOnly =
    !rule.preferredTimesOfDay.includes('day') &&
    (rule.preferredTimesOfDay.includes('night') || rule.preferredTimesOfDay.includes('evening'));

  let score = 0;
  if (hasTimeData) {
    score += timeHits.length > 0 ? 0.34 : 0.04;
  } else {
    score += 0.14;
  }

  if (hasSeasonData) {
    score += seasonHits.length > 0 ? 0.16 : 0.04;
  } else {
    score += 0.07;
  }

  score += familyHit ? 0.28 : 0;
  score += Math.min(0.22, accordHits.length * 0.09);

  if ((wantsDayOnly && nightOnlyPerfume) || (wantsNightOnly && dayOnlyPerfume)) {
    score -= 0.18;
  }

  const clamped = Math.max(0, Math.min(1, score));

  const level: ContextCompatibilityLevel =
    clamped >= 0.62 ? 'strong' : clamped >= 0.36 ? 'moderate' : 'weak';

  const parts: string[] = [];
  if (timeHits.length > 0) {
    parts.push(`verified ${timeHits.join('/')} catalog tag`);
  } else if (hasTimeData) {
    parts.push(`catalog tags ${times.join('/')} wear`);
  }
  if (familyHit) {
    parts.push(`${perfume.family} family alignment`);
  }
  if (accordHits.length > 0) {
    parts.push(`${accordHits.slice(0, 2).join(' & ')} accords`);
  }

  const prefix = mode === 'occasion' ? 'Occasion' : 'Atmosphere';
  const reason =
    parts.length > 0
      ? `${prefix}: ${parts.join('; ')}.`
      : `${prefix}: derived from ${perfume.family || 'recorded'} character & ${seasons.join('/') || 'recorded'} metadata.`;

  return { level, numeric: clamped, reason };
}

export function evaluatePerfumeContext(
  perfume: ReferencePerfume,
  occasion?: FragranceOccasion,
  atmosphere?: FragranceAtmosphere
): ContextCompatibilityAssessment | null {
  if (!occasion && !atmosphere) return null;

  const occEval = occasion
    ? scoreAffinityAgainstPerfume(perfume, OCCASION_RULES[occasion], 'occasion')
    : {
        level: 'insufficient-data' as ContextCompatibilityLevel,
        numeric: 0.5,
        reason: 'No occasion preference selected.',
      };
  const atmEval = atmosphere
    ? scoreAffinityAgainstPerfume(perfume, ATMOSPHERE_RULES[atmosphere], 'atmosphere')
    : {
        level: 'insufficient-data' as ContextCompatibilityLevel,
        numeric: 0.5,
        reason: 'No atmosphere preference selected.',
      };

  const composite = (occEval.numeric + atmEval.numeric) / 2;
  const bothStrongOrMod =
    (occEval.level === 'strong' || occEval.level === 'moderate') &&
    (atmEval.level === 'strong' || atmEval.level === 'moderate');
  const neitherWeak = occEval.level !== 'weak' && atmEval.level !== 'weak';

  const contextCompatibility: ContextCompatibilityGroup =
    (bothStrongOrMod && composite >= 0.52) || (neitherWeak && composite >= 0.58)
      ? 'primary'
      : 'secondary';

  // Gentle re-ranking multiplier preserving olfactory similarity primacy while separating context groups
  const contextBoostFactor = 0.88 + composite * 0.22;

  return {
    contextCompatibility,
    occasionCompatibility: occEval.level,
    atmosphereCompatibility: atmEval.level,
    contextBoostFactor,
    occasionReason: occEval.reason,
    atmosphereReason: atmEval.reason,
    verifiedFacts: {
      timesOfDay: perfume.timesOfDay ?? [],
      seasons: perfume.seasons ?? [],
      derivedNote:
        'Time-of-day and seasons are read directly from Scento metadata; occasion and atmosphere fit are derived transparently from time-of-day, seasons, family, and accords.',
    },
  };
}
