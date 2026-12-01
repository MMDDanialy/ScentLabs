import type {
  BlendSelection,
  EvaluationDimensionReport,
  EvaluationLabel,
  EvaluationRecommendation,
  FormulationEvaluationReport,
  FragranceNote,
  NormalizedNoteEntry,
  NoteLayer,
  PersonalPreferenceEvaluation,
  ScentProfile,
} from '../types/fragrance';
import { computeBalanceReport, normalizeBlend } from './formulationEngine';
import {
  ATMOSPHERE_LABELS,
  ATMOSPHERE_RULES,
  OCCASION_LABELS,
  OCCASION_RULES,
} from './contextRecommendationEngine';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function labelForScore(score: number, experimental: boolean): EvaluationLabel {
  if (score >= 82) return 'Exemplary';
  if (score >= 68) return 'Balanced';
  if (experimental && score >= 54) return 'Experimental';
  if (score >= 52) return 'Focused';
  return 'Needs Attention';
}

function evaluatePersonalPreference(
  entries: NormalizedNoteEntry[],
  facets: { warmth: number; freshness: number; sweetness: number; dryness: number; smokiness: number; floralcy: number },
  dominantFamily: string | null,
  scentProfile: ScentProfile | null
): PersonalPreferenceEvaluation {
  if (!scentProfile || entries.length === 0) {
    return {
      fitScore: null,
      alignmentTier: 'no-profile',
      summary:
        'Complete Scent Discovery to compare this composition against your personal occasion, atmosphere, and olfactory preferences.',
      matchedDimensions: [],
      divergentDimensions: [],
      independenceNote:
        'Technical quality, harmony, and performance scores above are evaluated independently from your personal preferences.',
    };
  }

  let score = 45;
  const matchedDimensions: string[] = [];
  const divergentDimensions: string[] = [];

  // 1. Preferred Family overlap weighted by drop share
  const famSet = new Set(scentProfile.preferredFamilies);
  const preferredShare = entries
    .filter((e) => famSet.has(e.note.family))
    .reduce((sum, e) => sum + e.percentage, 0);

  if (preferredShare >= 48 || (dominantFamily && famSet.has(dominantFamily as never))) {
    score += 22;
    matchedDimensions.push(
      `Preferred family alignment (${Math.round(preferredShare)}% in ${scentProfile.preferredFamilies.slice(0, 2).join(' / ')})`
    );
  } else if (preferredShare >= 20) {
    score += 9;
    matchedDimensions.push(`Partial family overlap (${Math.round(preferredShare)}%)`);
  } else {
    score -= 10;
    divergentDimensions.push(
      `Only ${Math.round(preferredShare)}% of the blend sits in your preferred families`
    );
  }

  // 2. Thermal direction alignment
  if (scentProfile.temperaturePreference === 'fresh') {
    if (facets.freshness >= 54) {
      score += 13;
      matchedDimensions.push(`Crisp freshness (${facets.freshness}/100) matches Fresh direction`);
    } else if (facets.warmth > 72 && facets.freshness < 32) {
      score -= 12;
      divergentDimensions.push(`Warmth (${facets.warmth}/100) diverges from your Fresh direction`);
    }
  } else if (scentProfile.temperaturePreference === 'warm') {
    if (facets.warmth >= 58) {
      score += 13;
      matchedDimensions.push(`Amber/warmth index (${facets.warmth}/100) matches Warm direction`);
    } else if (facets.freshness > 72 && facets.warmth < 35) {
      score -= 12;
      divergentDimensions.push(`High freshness (${facets.freshness}/100) is cooler than your Warm direction`);
    }
  } else {
    const gap = Math.abs(facets.warmth - facets.freshness);
    if (gap <= 32) {
      score += 11;
      matchedDimensions.push('Thermal equilibrium matches Balanced preference');
    } else {
      score += 2;
      divergentDimensions.push('Blend leans noticeably toward one thermal pole');
    }
  }

  // 3. Structural Presence / Intensity alignment
  const weightedIntensity = entries.reduce(
    (s, e) => s + e.note.intensity * (e.percentage / 100),
    0
  );
  if (scentProfile.intensityPreference === 'sheer') {
    if (weightedIntensity <= 74) {
      score += 10;
      matchedDimensions.push(`Lighter material intensity (${Math.round(weightedIntensity)}/100) suits Sheer presence`);
    } else {
      score -= 9;
      divergentDimensions.push(`Material intensity (${Math.round(weightedIntensity)}/100) projects stronger than Sheer`);
    }
  } else if (scentProfile.intensityPreference === 'opulent') {
    if (weightedIntensity >= 78) {
      score += 10;
      matchedDimensions.push(`Rich material intensity (${Math.round(weightedIntensity)}/100) suits Opulent presence`);
    } else {
      score -= 8;
      divergentDimensions.push(`Material intensity (${Math.round(weightedIntensity)}/100) is lighter than Opulent`);
    }
  } else {
    if (weightedIntensity >= 66 && weightedIntensity <= 84) {
      score += 9;
      matchedDimensions.push(`Balanced material intensity (${Math.round(weightedIntensity)}/100)`);
    }
  }

  // 4. Occasion & Atmosphere context alignment
  const occRule = OCCASION_RULES[scentProfile.occasion];
  const atmRule = ATMOSPHERE_RULES[scentProfile.atmosphere];
  const contextFamHits = entries
    .filter((e) => occRule.preferredFamilies.includes(e.note.family) || atmRule.preferredFamilies.includes(e.note.family))
    .reduce((sum, e) => sum + e.percentage, 0);

  const occLabel = OCCASION_LABELS[scentProfile.occasion] ?? scentProfile.occasion;
  const atmLabel = ATMOSPHERE_LABELS[scentProfile.atmosphere] ?? scentProfile.atmosphere;

  if (contextFamHits >= 52) {
    score += 12;
    matchedDimensions.push(`Supports ${occLabel} occasion & ${atmLabel} atmosphere`);
  } else if (contextFamHits < 25) {
    score -= 8;
    divergentDimensions.push(`Diverges from typical ${occLabel} / ${atmLabel} character`);
  }

  const fitScore = clamp(Math.round(score), 15, 98);
  const alignmentTier =
    fitScore >= 74 ? 'high-fit' : fitScore >= 52 ? 'moderate-fit' : 'divergent';

  const summary =
    alignmentTier === 'high-fit'
      ? `Strong personal alignment (${fitScore}%): this formula aligns with your Discovery palette, thermal posture, and selected context.`
      : alignmentTier === 'moderate-fit'
      ? `Moderate personal alignment (${fitScore}%): shares selected elements with your Discovery profile while exploring outside directions.`
      : `Low personal preference overlap (${fitScore}%): technically valid on its own terms, though stylistically distant from your Discovery profile.`;

  return {
    fitScore,
    alignmentTier,
    summary,
    matchedDimensions,
    divergentDimensions,
    independenceNote:
      'Personal preference fit never raises or penalizes the technical Structural Quality, Olfactory Harmony, or Performance scores.',
  };
}

export function evaluateComposition(
  selection: BlendSelection,
  notes: FragranceNote[],
  scentProfile: ScentProfile | null = null
): FormulationEvaluationReport {
  const entries = normalizeBlend(selection, notes);
  const balance = computeBalanceReport(selection, notes);

  if (entries.length === 0 || balance.totalDrops === 0) {
    return {
      isEmpty: true,
      overallSummary: 'Add aromatic materials in Atelier to compute a full technical formulation evaluation.',
      artisticIntentionality: {
        detected: false,
        archetype: 'unfinished-sketch',
        note: 'Vessel is currently empty.',
      },
      structuralQuality: {
        score: 0,
        label: 'Needs Attention',
        explanation: 'No materials present to evaluate structural tier spread or anchor stability.',
        strengths: [],
        weaknesses: ['Vessel contains 0 drops.'],
        methodologyNote: 'Computed deterministically from pyramid distribution, volatility gradient, and fixative base anchor share.',
      },
      olfactoryHarmony: {
        score: 0,
        label: 'Needs Attention',
        explanation: 'No aromatic accords present to inspect continuity or facet contrast.',
        strengths: [],
        weaknesses: ['Vessel contains 0 drops.'],
        methodologyNote: 'Computed from accord bridges across tiers, facet tension balance, and intensity dominance.',
      },
      formulationPerformance: {
        score: 0,
        label: 'Needs Attention',
        explanation: 'Volatility, tenacity proxy, and odor intensity require at least one active drop.',
        strengths: [],
        weaknesses: ['Vessel contains 0 drops.'],
        methodologyNote: 'Separates opening volatility, base-anchor tenacity proxy, and intrinsic material odor intensity.',
        volatilityIndex: 0,
        longevityProxy: 0,
        odorIntensityIndex: 0,
        concentrationAssumptionNote:
          'Atelier tracks relative concentrate ratios only; finished spray dilution (EdT/EdP/Extrait) and skin chemistry are external.',
      },
      specialistAnalysis: {
        worksWell: [],
        structuralRisks: [],
        dominantMaterials: [],
        underrepresentedMaterials: [],
        potentialConflicts: [],
        limitations: [
          'Virtual concentrate shares do not simulate solvent evaporation, IFRA thresholds, or skin pH.',
        ],
      },
      recommendations: [],
      personalPreference: evaluatePersonalPreference([], balance.facets, null, scentProfile),
    };
  }

  const { pyramid, facets } = balance;
  const activeTiers = (['top', 'heart', 'base'] as NoteLayer[]).filter(
    (l) => pyramid[l] > 0
  );

  // Weighted material physical/olfactory indices
  let volatilityIndex = 0;
  let odorIntensityIndex = 0;
  let baseTenacityAccum = 0;
  let heartBridgeAccum = 0;

  for (const e of entries) {
    const share = e.percentage / 100;
    volatilityIndex += e.note.volatility * share;
    odorIntensityIndex += e.note.intensity * share;
    if (e.note.layer === 'base') {
      baseTenacityAccum += (100 - e.note.volatility) * share;
    } else if (e.note.layer === 'heart') {
      heartBridgeAccum += (100 - e.note.volatility) * share * 0.65;
    }
  }

  const roundedVolatility = Math.round(volatilityIndex);
  const roundedIntensity = Math.round(odorIntensityIndex);
  const longevityProxy = clamp(Math.round(baseTenacityAccum * 1.35 + heartBridgeAccum * 0.55), 8, 96);

  // Detect artistic intentionality vs incomplete sketch
  const isSoliflore = entries.length === 1 && balance.totalDrops >= 2;
  const isMinimalistMonolith = entries.length >= 2 && entries.length <= 3 && activeTiers.length >= 2;
  const isAvantGardeContrast =
    entries.length >= 3 &&
    ((facets.smokiness >= 42 && facets.freshness >= 45) ||
      (facets.floralcy >= 55 && facets.dryness >= 58));

  const archetype: FormulationEvaluationReport['artisticIntentionality']['archetype'] =
    isSoliflore
      ? 'soliflore-study'
      : isAvantGardeContrast
      ? 'avant-garde-contrast'
      : isMinimalistMonolith
      ? 'minimalist-monolith'
      : activeTiers.length === 3
      ? 'classic-three-tier'
      : 'unfinished-sketch';

  const intentionalityNote =
    archetype === 'classic-three-tier'
      ? 'Classic three-tier pyramid with top, heart, and base progression.'
      : archetype === 'soliflore-study'
      ? 'Single-material soliflore study — evaluated on clarity rather than penalized for lacking multi-tier contrast.'
      : archetype === 'avant-garde-contrast'
      ? 'Deliberate high-contrast tension (e.g., bright mineral/citrus against smoke, dry wood, or dense petals).'
      : archetype === 'minimalist-monolith'
      ? 'Focused minimalist composition using a tight palette across multiple tiers.'
      : 'Single-tier focus — works as a directional accord sketch but omits vertical evolution.';

  // 1. STRUCTURAL QUALITY (pyramid architecture, volatility gradient, anchor presence, note count balance)
  let structScore = 50;
  const structStrengths: string[] = [];
  const structWeaknesses: string[] = [];

  if (activeTiers.length === 3) {
    structScore += 20;
    structStrengths.push(
      `Complete 3-tier pyramid (${pyramid.top}% Top / ${pyramid.heart}% Heart / ${pyramid.base}% Base)`
    );
  } else if (activeTiers.length === 2) {
    structScore += 8;
    structWeaknesses.push(
      `Two-tier structure omits the ${(['top', 'heart', 'base'] as NoteLayer[]).find((l) => pyramid[l] === 0)} layer`
    );
  } else if (isSoliflore) {
    structScore -= 4;
    structWeaknesses.push('Soliflore study lacks supporting layers for temporal staging');
  } else {
    structScore -= 14;
    structWeaknesses.push('All selected materials reside in a single volatility tier');
  }

  // Pyramid balance targets (broad realistic fine fragrance envelope)
  if (pyramid.top >= 14 && pyramid.top <= 42) {
    structScore += 8;
    structStrengths.push(`Balanced opening lift at ${pyramid.top}% top share`);
  } else if (pyramid.top > 60) {
    structScore -= 14;
    structWeaknesses.push(`Volatile top-note saturation (${pyramid.top}%) accelerates fade-out`);
  } else if (pyramid.top === 0 && !isSoliflore) {
    structScore -= 8;
    structWeaknesses.push('Zero top notes create an immediate mid-palate entry without lift');
  }

  if (pyramid.heart >= 20 && pyramid.heart <= 48) {
    structScore += 8;
    structStrengths.push(`Cohesive heart bridge (${pyramid.heart}%) linking opening and base`);
  } else if (pyramid.heart > 0 && pyramid.heart < 16) {
    structScore -= 6;
    structWeaknesses.push(`Narrow heart layer (${pyramid.heart}%) steepens top-to-base transition`);
  }

  if (pyramid.base >= 24 && pyramid.base <= 55) {
    structScore += 10;
    structStrengths.push(`Substantial base anchor (${pyramid.base}%) stabilizes volatility`);
  } else if (pyramid.base < 18 && !isSoliflore) {
    structScore -= 12;
    structWeaknesses.push(`Light base foundation (${pyramid.base}%) provides limited drydown retention`);
  } else if (pyramid.base > 68) {
    structScore -= 10;
    structWeaknesses.push(`Base dominance (${pyramid.base}%) compresses sparkling top diffusion`);
  }

  // Material count crowding vs clarity
  if (entries.length >= 4 && entries.length <= 9) {
    structScore += 5;
    structStrengths.push(`Focused material palette (${entries.length} ingredients) avoids muddy overlap`);
  } else if (entries.length > 11) {
    structScore -= 6;
    structWeaknesses.push(`High ingredient count (${entries.length}) risks accord blurring`);
  }

  const structuralScore = clamp(Math.round(structScore), 18, 97);

  // 2. OLFACTORY HARMONY (accord bridges, intensity dominance, facet balance, clarity)
  let harmonyScore = 60;
  const harmonyStrengths: string[] = [];
  const harmonyWeaknesses: string[] = [];

  // Dominant material & intensity dominance analysis
  const materialImpacts = entries
    .map((e) => ({
      noteId: e.note.id,
      noteName: e.note.name,
      layer: e.note.layer,
      share: e.percentage,
      intensity: e.note.intensity,
      intensityImpact: Number(((e.percentage * e.note.intensity) / 100).toFixed(1)),
    }))
    .sort((a, b) => b.intensityImpact - a.intensityImpact);

  const topDominator = materialImpacts[0];
  const dominantMaterials = materialImpacts
    .filter((m) => m.share >= 24 || m.intensityImpact >= 22)
    .slice(0, 3)
    .map(({ noteId, noteName, share, intensityImpact }) => ({
      noteId,
      noteName,
      share,
      intensityImpact,
    }));

  const underrepresentedMaterials =
    entries.length >= 3
      ? entries
          .filter((e) => e.percentage <= 8.5)
          .map((e) => ({ noteId: e.note.id, noteName: e.note.name, share: e.percentage }))
      : [];

  if (topDominator && topDominator.intensityImpact > 44 && entries.length >= 3) {
    harmonyScore -= 12;
    harmonyWeaknesses.push(
      `${topDominator.noteName} exerts high intensity dominance (${topDominator.share}% share × ${topDominator.intensity} strength), masking subtler notes`
    );
  } else if (entries.length >= 3) {
    harmonyScore += 8;
    harmonyStrengths.push('No single high-potency material overpowers the accord');
  }

  if (underrepresentedMaterials.length >= 2) {
    harmonyScore -= 5;
    harmonyWeaknesses.push(
      `${underrepresentedMaterials.map((u) => u.noteName).slice(0, 2).join(' & ')} sit below 9% share and may read faintly`
    );
  }

  // Facet polarity harmony vs conflict
  const potentialConflicts: string[] = [];
  if (facets.sweetness >= 76 && facets.freshness <= 20 && facets.dryness <= 28) {
    harmonyScore -= 10;
    potentialConflicts.push(
      `High sweetness (${facets.sweetness}/100) with minimal dry/crisp counterweight can feel syrupy`
    );
    harmonyWeaknesses.push('Sweetness lacks dry wood, spice, or citrus counterpoint');
  }

  const hasMarineSalt = entries.some((e) => e.note.id === 'sea-salt');
  const hasHeavyGourmand = entries.some((e) => e.note.id === 'vanilla' || e.note.id === 'tonka-bean');
  const hasBridge = entries.some((e) =>
    ['lavender', 'cardamom', 'sandalwood', 'musk', 'neroli', 'amber'].includes(e.note.id)
  );
  if (hasMarineSalt && hasHeavyGourmand && !hasBridge) {
    harmonyScore -= 9;
    potentialConflicts.push(
      'Direct pairing of Atlantic Sea Salt and sweet vanilla/tonka lacks an aromatic or creamy bridge'
    );
    harmonyWeaknesses.push('Briny mineral and sweet gourmand elements need a transitional bridge');
  }

  if (facets.warmth >= 78 && facets.freshness < 18 && facets.smokiness < 30) {
    harmonyScore -= 5;
    potentialConflicts.push('Dense warmth with low freshness reduces opening radiance');
  }

  if (balance.dominantAccords.length >= 2 && balance.dominantAccords[0].weight >= 35) {
    harmonyScore += 10;
    harmonyStrengths.push(
      `Clear olfactory identity centered on ${balance.dominantAccords
        .slice(0, 2)
        .map((a) => a.accord.toLowerCase())
        .join(' & ')} character`
    );
  }

  if (
    facets.warmth >= 30 &&
    facets.freshness >= 26 &&
    facets.warmth <= 78 &&
    facets.freshness <= 84
  ) {
    harmonyScore += 9;
    harmonyStrengths.push('Constructive thermal tension between crisp lift and warm depth');
  }

  if (isAvantGardeContrast && potentialConflicts.length === 0) {
    harmonyScore += 6;
    harmonyStrengths.push('Intentional stylistic contrast remains cohesive rather than dissonant');
  }

  const harmonyFinal = clamp(Math.round(harmonyScore), 22, 96);

  // 3. FORMULATION PERFORMANCE (strictly separates volatility, tenacity proxy, and intensity)
  let perfScore = 52;
  const perfStrengths: string[] = [];
  const perfWeaknesses: string[] = [];

  // Evolution curve across volatility bands
  const volSpan =
    Math.max(...entries.map((e) => e.note.volatility)) -
    Math.min(...entries.map((e) => e.note.volatility));

  if (volSpan >= 60) {
    perfScore += 16;
    perfStrengths.push(`Wide volatility arc (${volSpan}-pt span) sustains opening-to-drydown evolution`);
  } else if (volSpan >= 35) {
    perfScore += 8;
    perfStrengths.push(`Moderate volatility curve (${volSpan}-pt span) across stages`);
  } else {
    perfScore -= 6;
    perfWeaknesses.push('Narrow volatility range produces a relatively linear evaporation arc');
  }

  if (longevityProxy >= 52) {
    perfScore += 14;
    perfStrengths.push(`Strong low-volatility base tenacity proxy (${longevityProxy}/100)`);
  } else if (longevityProxy < 28) {
    perfScore -= 12;
    perfWeaknesses.push(`Low base tenacity proxy (${longevityProxy}/100) indicates rapid evaporation`);
  } else {
    perfScore += 5;
  }

  if (roundedIntensity >= 68 && roundedIntensity <= 86) {
    perfScore += 10;
    perfStrengths.push(`Controlled odor intensity index (${roundedIntensity}/100) supports balanced projection`);
  } else if (roundedIntensity > 88) {
    perfScore += 4;
    perfWeaknesses.push(`Very high intrinsic intensity (${roundedIntensity}/100) creates dense close-range sillage`);
  } else {
    perfWeaknesses.push(`Gentle intrinsic intensity (${roundedIntensity}/100) reads intimate/close-to-skin`);
  }

  const performanceScore = clamp(Math.round(perfScore), 20, 96);

  // 4. RECOMMENDATIONS (concrete, non-mutating material guidance)
  const recommendations: EvaluationRecommendation[] = [];

  if (pyramid.base < 20 && !isSoliflore) {
    const existingBase = entries.find((e) => e.note.layer === 'base');
    if (existingBase) {
      recommendations.push({
        id: 'boost-base-anchor',
        noteId: existingBase.note.id,
        noteName: existingBase.note.name,
        layer: 'base',
        action: 'increase',
        suggestedDeltaDrops: 3,
        rationale: `Increase ${existingBase.note.name} (+3 drops) to raise base retention above ${pyramid.base}% without altering your core motif.`,
      });
    } else {
      const candidateBase =
        facets.warmth >= 55 ? 'sandalwood' : facets.freshness >= 60 ? 'cedarwood' : 'musk';
      const found = notes.find((n) => n.id === candidateBase);
      if (found) {
        recommendations.push({
          id: 'introduce-base-anchor',
          noteId: found.id,
          noteName: found.name,
          layer: 'base',
          action: 'introduce',
          suggestedDeltaDrops: 3,
          rationale: `Introduce 3 drops of ${found.name} to anchor volatile top/heart evaporation.`,
        });
      }
    }
  }

  if (pyramid.top < 12 && !isSoliflore) {
    const existingTop = entries.find((e) => e.note.layer === 'top');
    const topTarget = existingTop?.note ?? notes.find((n) => n.id === 'bergamot');
    if (topTarget) {
      recommendations.push({
        id: 'lift-opening',
        noteId: topTarget.id,
        noteName: topTarget.name,
        layer: 'top',
        action: existingTop ? 'increase' : 'introduce',
        suggestedDeltaDrops: 2,
        rationale: `${existingTop ? 'Increase' : 'Introduce'} ${topTarget.name} (+2 drops) to sharpen opening radiance above ${pyramid.top}%.`,
      });
    }
  }

  if (pyramid.heart < 16 && !isSoliflore) {
    const heartTargetId =
      facets.floralcy >= 45 ? 'rose' : facets.freshness >= 58 ? 'lavender' : 'cardamom';
    const existingHeart = entries.find((e) => e.note.layer === 'heart');
    const target = existingHeart?.note ?? notes.find((n) => n.id === heartTargetId);
    if (target) {
      recommendations.push({
        id: 'bridge-heart',
        noteId: target.id,
        noteName: target.name,
        layer: 'heart',
        action: existingHeart ? 'increase' : 'introduce',
        suggestedDeltaDrops: 2,
        rationale: `${existingHeart ? 'Raise' : 'Add'} ${target.name} (+2 drops) to smooth the top-to-base transition.`,
      });
    }
  }

  if (topDominator && topDominator.intensityImpact > 44 && entries.length >= 3) {
    recommendations.push({
      id: 'temper-dominant-material',
      noteId: topDominator.noteId,
      noteName: topDominator.noteName,
      layer: topDominator.layer,
      action: 'decrease',
      suggestedDeltaDrops: -2,
      rationale: `Decrease ${topDominator.noteName} (-2 drops) to stop its high intensity (${topDominator.intensity}/100) from overshadowing finer notes.`,
    });
  }

  if (facets.sweetness >= 76 && facets.dryness <= 32) {
    const dryCounter = entries.find((e) => e.note.id === 'cedarwood' || e.note.id === 'vetiver')?.note ??
      notes.find((n) => n.id === 'cedarwood');
    if (dryCounter) {
      recommendations.push({
        id: 'dry-counterweight',
        noteId: dryCounter.id,
        noteName: dryCounter.name,
        layer: dryCounter.layer,
        action: entries.some((e) => e.note.id === dryCounter.id) ? 'increase' : 'introduce',
        suggestedDeltaDrops: 2,
        rationale: `Balance ${facets.sweetness}/100 sweetness with dry ${dryCounter.name} (+2 drops) for structural poise.`,
      });
    }
  }

  if (recommendations.length === 0) {
    const minorEntry = underrepresentedMaterials[0];
    if (minorEntry) {
      const found = notes.find((n) => n.id === minorEntry.noteId);
      if (found) {
        recommendations.push({
          id: 'elevate-trace-note',
          noteId: found.id,
          noteName: found.name,
          layer: found.layer,
          action: 'increase',
          suggestedDeltaDrops: 1,
          rationale: `Optionally raise ${found.name} (+1 drop) from ${minorEntry.share}% so its accent registers cleanly.`,
        });
      }
    }
  }

  const worksWell = Array.from(
    new Set([...structStrengths, ...harmonyStrengths, ...perfStrengths])
  ).slice(0, 5);
  const structuralRisks = Array.from(
    new Set([...structWeaknesses, ...harmonyWeaknesses, ...perfWeaknesses])
  ).slice(0, 5);

  const avgTech = Math.round((structuralScore + harmonyFinal + performanceScore) / 3);
  const overallSummary =
    avgTech >= 78
      ? `Well-engineered ${balance.dominantFamily ?? 'multi-faceted'} formulation (${structuralScore} structure · ${harmonyFinal} harmony · ${performanceScore} performance).`
      : avgTech >= 60
      ? `Capable ${balance.dominantFamily ?? 'custom'} formula with identifiable strengths and targeted refinement opportunities.`
      : `Early-stage or skewed sketch (${pyramid.top}/${pyramid.heart}/${pyramid.base}) that benefits from stronger layering or counterpoint.`;

  return {
    isEmpty: false,
    overallSummary,
    artisticIntentionality: {
      detected: archetype !== 'unfinished-sketch',
      archetype,
      note: intentionalityNote,
    },
    structuralQuality: {
      score: structuralScore,
      label: labelForScore(structuralScore, isSoliflore || isMinimalistMonolith),
      explanation:
        structuralScore >= 75
          ? `Strong tier distribution (${pyramid.top}/${pyramid.heart}/${pyramid.base}) with reliable anchor retention.`
          : `Pyramid sits at ${pyramid.top}/${pyramid.heart}/${pyramid.base} across ${activeTiers.length} active layer${activeTiers.length === 1 ? '' : 's'}.`,
      strengths: structStrengths,
      weaknesses: structWeaknesses,
      methodologyNote:
        'Scores vertical pyramid coverage, volatility staging across Top/Heart/Base, anchor ratio, and palette focus without penalizing deliberate minimalist studies.',
    },
    olfactoryHarmony: {
      score: harmonyFinal,
      label: labelForScore(harmonyFinal, isAvantGardeContrast),
      explanation:
        harmonyFinal >= 74
          ? `Cohesive ${balance.dominantAccords.slice(0, 2).map((a) => a.accord.toLowerCase()).join(' & ')} synthesis with controlled material dominance.`
          : `Accord shows strong focal direction with ${potentialConflicts.length > 0 ? 'notable polarity tension' : 'uneven material weighting'}.`,
      strengths: harmonyStrengths,
      weaknesses: harmonyWeaknesses,
      methodologyNote:
        'Evaluates accord continuity, share × intensity dominance risk, thermal/sweetness counterpoint, and trace-material visibility.',
    },
    formulationPerformance: {
      score: performanceScore,
      label: labelForScore(performanceScore, isSoliflore),
      explanation: `Weighted volatility ${roundedVolatility}/100, tenacity proxy ${longevityProxy}/100, and intrinsic intensity ${roundedIntensity}/100.`,
      strengths: perfStrengths,
      weaknesses: perfWeaknesses,
      methodologyNote:
        'Explicitly separates opening evaporation speed (volatility), base retention proxy (tenacity), and intrinsic odor strength (intensity).',
      volatilityIndex: roundedVolatility,
      longevityProxy,
      odorIntensityIndex: roundedIntensity,
      concentrationAssumptionNote:
        'Calculated from relative concentrate shares only. Real-world wear hours depend on final dilution % (EdC/EdT/EdP/Extrait), solvent, IFRA limits, and skin chemistry.',
    },
    specialistAnalysis: {
      worksWell,
      structuralRisks,
      dominantMaterials,
      underrepresentedMaterials,
      potentialConflicts,
      limitations: [
        'Virtual drop shares model aromatic concentrate ratios, not alcohol dilution % or finished spray concentration.',
        'Physical headspace vapor pressure, IFRA allergen caps, and maceration oxidation are outside this virtual model.',
      ],
    },
    recommendations: recommendations.slice(0, 4),
    personalPreference: evaluatePersonalPreference(
      entries,
      facets,
      balance.dominantFamily,
      scentProfile
    ),
  };
}
