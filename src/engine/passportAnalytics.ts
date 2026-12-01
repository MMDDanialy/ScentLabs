import type { OlfactoryFamily, PassportData, ScentProfile } from '../types/fragrance';

export interface PassportFamilyShare {
  family: OlfactoryFamily;
  percentage: number;
}

export interface PassportDnaAxis {
  key: 'warmth' | 'freshness' | 'sweetness' | 'dryness' | 'smokiness' | 'floralcy';
  value: number;
}

export type StylisticArchetypeId =
  | 'chiaroscuro-resin'
  | 'luminous-colonnade'
  | 'velvet-floral'
  | 'smoked-avant-garde'
  | 'minimalist-equilibrium';

export interface PassportAnalytics {
  preferredFamilies: PassportFamilyShare[];
  preferredNotes: {
    noteId: string;
    name: string;
    layer: 'top' | 'heart' | 'base';
    percentage: number;
  }[];
  dnaAxes: PassportDnaAxis[];
  pyramidShares: {
    top: number;
    heart: number;
    base: number;
  };
  archetypeId: StylisticArchetypeId;
  signatureHeadline: string;
  stylisticInterpretation: string;
}

export function computePassportAnalytics(
  passport: PassportData,
  scentProfile: ScentProfile | null = null
): PassportAnalytics {
  const familyTotals = new Map<OlfactoryFamily, number>();
  for (const entry of passport.entries) {
    familyTotals.set(
      entry.note.family,
      (familyTotals.get(entry.note.family) ?? 0) + entry.percentage
    );
  }

  const preferredFamilies: PassportFamilyShare[] = Array.from(familyTotals.entries())
    .map(([family, pct]) => ({ family, percentage: Math.round(pct) }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 4);

  const preferredNotes = [...passport.entries]
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5)
    .map((e) => ({
      noteId: e.note.id,
      name: e.note.name,
      layer: e.note.layer,
      percentage: e.percentage,
    }));

  const f = passport.balance.facets;
  const dnaAxes: PassportDnaAxis[] = [
    { key: 'warmth', value: f.warmth },
    { key: 'freshness', value: f.freshness },
    { key: 'sweetness', value: f.sweetness },
    { key: 'dryness', value: f.dryness },
    { key: 'smokiness', value: f.smokiness },
    { key: 'floralcy', value: f.floralcy },
  ];

  let archetypeId: StylisticArchetypeId = 'minimalist-equilibrium';
  let signatureHeadline = 'Architectural Skin Equilibrium';
  let stylisticInterpretation =
    'Balanced interplay of clean facets and restrained structure favoring measured elegance over theatrical projection.';

  if (f.smokiness >= 42 && (f.dryness >= 58 || f.freshness >= 40)) {
    archetypeId = 'smoked-avant-garde';
    signatureHeadline = 'Smoked Mineral Avant-Garde';
    stylisticInterpretation =
      'Drawn to sculpted shadows, charred woods, and high-contrast botanicals with a deliberate departure from sweet convention.';
  } else if (f.warmth >= 66 && (f.sweetness >= 52 || f.smokiness >= 26)) {
    archetypeId = 'chiaroscuro-resin';
    signatureHeadline = 'Chiaroscuro Resin & Wood';
    stylisticInterpretation =
      'Favors amber glow, spiced warmth, and low-volatility woods designed for intimate evening texture and rich drydown.';
  } else if (f.floralcy >= 56) {
    archetypeId = 'velvet-floral';
    signatureHeadline = 'Velvet Floral Architecture';
    stylisticInterpretation =
      'Centers expressive petal density framed by powdery or woody structure, balancing classical poise with tactile richness.';
  } else if (f.freshness >= 60) {
    archetypeId = 'luminous-colonnade';
    signatureHeadline = 'Luminous Citrus-Herbal Colonnade';
    stylisticInterpretation =
      'Gravitates toward crisp Mediterranean zest, cool aromatics, and brisk mineral clarity that prioritizes radiant lift.';
  }

  const contextPhrase = scentProfile
    ? ` Aligned stylistically with ${scentProfile.occasion} wear and a ${scentProfile.atmosphere.replace(/-/g, ' ')} atmosphere.`
    : '';

  return {
    preferredFamilies,
    preferredNotes,
    dnaAxes,
    pyramidShares: passport.balance.pyramid,
    archetypeId,
    signatureHeadline,
    stylisticInterpretation: `${stylisticInterpretation}${contextPhrase}`,
  };
}
