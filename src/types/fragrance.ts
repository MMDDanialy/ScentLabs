export type NoteLayer = 'top' | 'heart' | 'base';

export type OlfactoryFamily =
  | 'Citrus'
  | 'Floral'
  | 'Woody'
  | 'Amber & Oriental'
  | 'Spicy'
  | 'Smoky & Leather'
  | 'Aromatic & Herbal'
  | 'Musk & Skin';

export interface FacetProfile {
  warmth: number;
  freshness: number;
  sweetness: number;
  dryness: number;
  smokiness: number;
  floralcy: number;
}

export type MaterialColorConfidence = 'documented-typical' | 'variable-natural' | 'estimated';
export type MaterialViscosityClass = 'water-thin' | 'light-oil' | 'medium-oil' | 'viscous-resin';

export interface MaterialVisualMetadata {
  materialId: string;
  displayName: string;
  tier: NoteLayer;
  documentedLiquidColor: string;
  documentedColorRange: [string, string];
  visualColorHex: string;
  opacity: number;
  transparency: number;
  visualIntensity: number;
  viscosityClass: MaterialViscosityClass;
  colorSource: string;
  colorConfidence: MaterialColorConfidence;
  bottleTintHex: string;
  labelToneHex: string;
}

export interface VesselLiquidAppearance {
  liquidColorHex: string;
  deepColorHex: string;
  meniscusColorHex: string;
  effectiveOpacity: number;
  fillPercent: number;
  opticalDensity: number;
  viscosityProfile: MaterialViscosityClass;
  materialCount: number;
  documentedCount: number;
  variableCount: number;
  estimatedCount: number;
}

export interface FragranceNote {
  id: string;
  name: string;
  layer: NoteLayer;
  family: OlfactoryFamily;
  accords: string[];
  origin: string;
  description: string;
  volatility: number;
  intensity: number;
  colorHex: string;
  facets: FacetProfile;
  visualMeta?: MaterialVisualMetadata;
}

export type DataCompletenessStatus = 'complete' | 'partial' | 'minimal';

export type PerfumeGender = 'masculine' | 'feminine' | 'unisex' | 'unknown';

export type GenderClassificationSource =
  | 'explicit-metadata'
  | 'title-designation'
  | 'description-statement'
  | 'curated-unisex-registry'
  | 'unknown';

export interface PerfumeProvenance {
  provider: string;
  license: string;
  sourceUrl: string;
  sourceId: string;
  verifiedAt: string;
}

export interface HouseMetadata {
  id: string;
  name: string;
  country: string;
  founded: number | null;
  type: string;
  portrait: string;
  perfumeCount: number | null;
  url: string;
}

export type BottleSilhouette =
  | 'flacon-classic'
  | 'flacon-tall'
  | 'flacon-apothecary'
  | 'flacon-decanted';

export interface PerfumeImageMetadata {
  status: 'verified-official' | 'vector-placeholder';
  src?: string;
  webpSrc?: string;
  avifSrc?: string;
  alt: string;
  sourceLabel?: string;
  bottleSilhouette: BottleSilhouette;
  glassTintHex: string;
  capToneHex: string;
}

export interface ReferencePerfume {
  id: string;
  name: string;
  house: string;
  houseId?: string;
  releaseYear: number | null;
  concentration: string | null;
  perfumers: string[];
  gender: PerfumeGender;
  genderSource: GenderClassificationSource;
  family: string;
  secondaryFamily?: string;
  accords: string[];
  keyNoteIds?: string[];
  topNoteNames: string[];
  heartNoteNames: string[];
  baseNoteNames: string[];
  allNoteNames: string[];
  canonicalNoteIds: string[];
  topCanonicalIds: string[];
  heartCanonicalIds: string[];
  baseCanonicalIds: string[];
  mood: string[];
  seasons: string[];
  timesOfDay: string[];
  description: string;
  completeness: DataCompletenessStatus;
  pyramidComplete: boolean;
  popularityRank?: number | null;
  provenance: PerfumeProvenance;
  houseMeta?: HouseMetadata;
  imageMeta?: PerfumeImageMetadata;
  facets?: FacetProfile;
}

export type BlendSelection = Record<string, number>;

export interface NormalizedNoteEntry {
  note: FragranceNote;
  drops: number;
  percentage: number;
}

export interface PyramidBreakdown {
  top: number;
  heart: number;
  base: number;
}

export type BalanceSeverity = 'balanced' | 'advisory' | 'imbalanced';

export interface BalanceDiagnostic {
  id: string;
  title: string;
  detail: string;
  suggestion: string;
  targetLayer?: NoteLayer;
  severity: BalanceSeverity;
}

export interface AccordWeight {
  accord: string;
  weight: number;
}

export interface BalanceReport {
  totalDrops: number;
  noteCount: number;
  pyramid: PyramidBreakdown;
  dominantAccords: AccordWeight[];
  dominantFamily: OlfactoryFamily | null;
  facets: FacetProfile;
  overallStatus: BalanceSeverity;
  summary: string;
  diagnostics: BalanceDiagnostic[];
  blendedColorHex: string;
  liquidAppearance?: VesselLiquidAppearance;
}

export type MatchStrengthTier = 'strong' | 'moderate' | 'exploratory';

export type ContextCompatibilityGroup = 'primary' | 'secondary' | 'neutral';
export type ContextCompatibilityLevel = 'strong' | 'moderate' | 'weak' | 'insufficient-data';

export interface MatchedNoteDetail {
  noteName: string;
  canonicalId: string;
  userLayer: NoteLayer;
  refLayer: NoteLayer | 'unspecified';
  tierAligned: boolean;
  matchType: 'exact' | 'related';
  userShare: number;
  matchedRefDisplay?: string;
}

export interface NoteComparisonClassification {
  exactShared: MatchedNoteDetail[];
  tierMismatchShared: MatchedNoteDetail[];
  undocumentedTierShared: MatchedNoteDetail[];
  userOnly: {
    noteId: string;
    noteName: string;
    canonicalId: string;
    layer: NoteLayer;
    share: number;
  }[];
  referenceOnly: {
    noteName: string;
    canonicalId: string;
    layer: NoteLayer | 'unspecified';
  }[];
  unknownOrUndocumented: string[];
}

export interface MatchScoreBreakdown {
  userNoteCoverage: number;
  refPrecision: number;
  tierNoteAlignment: number;
  pyramidDistribution: number;
  familyAccord: number;
  facetProximity: number;
}

export interface MatchResult {
  perfume: ReferencePerfume;
  similarityScore: number;
  weightedNoteAlignment: number;
  confidenceScore: number | null;
  confidenceReliable: boolean;
  confidenceReason?: string;
  matchTier: MatchStrengthTier;
  tierAlignmentScore: number;
  sharedNotes: string[];
  sharedCanonicalIds?: string[];
  userOnlyNoteNames?: string[];
  refOnlyNoteNames?: string[];
  matchedDetails: MatchedNoteDetail[];
  noteComparison: NoteComparisonClassification;
  sharedAccords: string[];
  keyDifferences: string[];
  explanation: string;
  scoreBreakdown?: MatchScoreBreakdown;
  contextCompatibility?: ContextCompatibilityGroup;
  occasionCompatibility?: ContextCompatibilityLevel;
  atmosphereCompatibility?: ContextCompatibilityLevel;
  occasionReason?: string;
  atmosphereReason?: string;
  verifiedContextFacts?: {
    timesOfDay: string[];
    seasons: string[];
    derivedNote: string;
  };
}

export interface MatchApiResponse {
  matches: MatchResult[];
  strongMatches: MatchResult[];
  exploratoryMatches: MatchResult[];
  primaryMatches?: MatchResult[];
  secondaryMatches?: MatchResult[];
  activeOccasion?: FragranceOccasion;
  activeAtmosphere?: FragranceAtmosphere;
  lowMatchNotice: string | null;
  searchedCount: number;
  candidateCount: number;
  genderFilteredCount?: number;
  activeGenderFilter?: PerfumeGender | 'all';
  algorithmVersion?: string;
  attribution: {
    name: string;
    url: string;
    license: string;
  };
}

export interface CatalogSourceSummary {
  provider: string;
  license: string;
  url: string;
  count: number;
}

export interface CatalogStats {
  totalPerfumes: number;
  totalHouses: number;
  totalMaterials: number;
  totalNormalizedNotesInCatalog: number;
  completePyramids: number;
  partialPyramids: number;
  flatNotesOnly: number;
  missingYears: number;
  duplicateCount: number;
  failedImports: number;
  genderCounts: Record<PerfumeGender, number>;
  availableFamilies: string[];
  starterAccordsCount: number;
  lastUpdatedAt: string;
  sources: CatalogSourceSummary[];
}

export interface AdminCatalogPage {
  stats: CatalogStats;
  items: ReferencePerfume[];
  totalFiltered: number;
  page: number;
  limit: number;
}

export interface LibraryFacets {
  houses: string[];
  families: string[];
  notes: { id: string; label: string; count: number }[];
}

export interface LibraryCatalogResponse {
  items: ReferencePerfume[];
  totalFiltered: number;
  totalCatalog: number;
  page: number;
  limit: number;
  facets: LibraryFacets;
}

export interface AdminImportRecordInput {
  id?: string;
  name: string;
  house: string;
  year?: number | null;
  concentration?: string | null;
  perfumers?: string[];
  gender?: string | null;
  family?: string;
  secondary_family?: string;
  character?: string[];
  seasons?: string[];
  times_of_day?: string[];
  top_notes?: string[];
  heart_notes?: string[];
  base_notes?: string[];
  notes?: string[];
  description?: string;
  url?: string;
  provider?: string;
  license?: string;
}

export interface AdminImportResult {
  added: number;
  duplicates: number;
  failed: number;
  errors: string[];
  stats: CatalogStats;
}

export type TemperaturePreference = 'fresh' | 'balanced' | 'warm';
export type IntensityPreference = 'sheer' | 'moderate' | 'opulent';

export type FragranceOccasion =
  | 'everyday'
  | 'workplace'
  | 'professional'
  | 'date'
  | 'party'
  | 'formal'
  | 'ceremony'
  | 'travel'
  | 'active';

export type FragranceAtmosphere =
  | 'luxury-elegant'
  | 'romantic'
  | 'mysterious-dark'
  | 'fresh-energetic'
  | 'calm-relaxing'
  | 'minimalist-clean'
  | 'classic-refined';

/** Legacy mood field preserved for backward-compatibility with existing saved library records */
export type AtelierMood =
  | 'Daylight Atelier'
  | 'Evening Noir'
  | 'Botanical Solitude'
  | 'Velvet Ceremony';

export interface ScentProfile {
  preferredFamilies: OlfactoryFamily[];
  temperaturePreference: TemperaturePreference;
  intensityPreference: IntensityPreference;
  occasion: FragranceOccasion;
  atmosphere: FragranceAtmosphere;
  mood?: AtelierMood;
  recommendedNoteIds: string[];
  label: string;
  summary: string;
}

export interface AtelierPreset {
  id: string;
  name: string;
  subtitle: string;
  selection: BlendSelection;
}

export interface AtelierReferenceContext {
  sourcePerfumeId: string;
  sourcePerfumeName: string;
  sourceHouse: string;
  sourceFamily: string;
  documentedPyramidComplete: boolean;
  mappedMaterials: {
    refNote: string;
    labNoteId: string;
    labNoteName: string;
    drops: number;
    matchType: 'exact' | 'related';
  }[];
  unmappedRefNotes: string[];
  disclosureNote: string;
}

export type EvaluationLabel =
  | 'Exemplary'
  | 'Balanced'
  | 'Focused'
  | 'Experimental'
  | 'Needs Attention';

export interface EvaluationDimensionReport {
  score: number;
  label: EvaluationLabel;
  explanation: string;
  strengths: string[];
  weaknesses: string[];
  methodologyNote: string;
}

export interface EvaluationRecommendation {
  id: string;
  noteId: string;
  noteName: string;
  layer: NoteLayer;
  action: 'increase' | 'decrease' | 'introduce' | 'rebalance';
  suggestedDeltaDrops?: number;
  rationale: string;
}

export interface PersonalPreferenceEvaluation {
  fitScore: number | null;
  alignmentTier: 'high-fit' | 'moderate-fit' | 'divergent' | 'no-profile';
  summary: string;
  matchedDimensions: string[];
  divergentDimensions: string[];
  independenceNote: string;
}

export interface FormulationEvaluationReport {
  isEmpty: boolean;
  overallSummary: string;
  artisticIntentionality: {
    detected: boolean;
    archetype:
      | 'classic-three-tier'
      | 'soliflore-study'
      | 'minimalist-monolith'
      | 'avant-garde-contrast'
      | 'unfinished-sketch';
    note: string;
  };
  structuralQuality: EvaluationDimensionReport;
  olfactoryHarmony: EvaluationDimensionReport;
  formulationPerformance: EvaluationDimensionReport & {
    volatilityIndex: number;
    longevityProxy: number;
    odorIntensityIndex: number;
    concentrationAssumptionNote: string;
  };
  specialistAnalysis: {
    worksWell: string[];
    structuralRisks: string[];
    dominantMaterials: {
      noteId: string;
      noteName: string;
      share: number;
      intensityImpact: number;
    }[];
    underrepresentedMaterials: {
      noteId: string;
      noteName: string;
      share: number;
    }[];
    potentialConflicts: string[];
    limitations: string[];
  };
  recommendations: EvaluationRecommendation[];
  personalPreference: PersonalPreferenceEvaluation;
  aiCommentary?: string;
  aiCommentaryStatus?: 'ai-live' | 'ai-cached' | 'deterministic';
}

export type CritiqueStatus =
  | 'ai-live'
  | 'ai-cached'
  | 'deterministic-default'
  | 'deterministic-fallback';

export interface PassportData {
  id: string;
  formulaCode: string;
  fragranceName: string;
  alchemistName: string;
  createdAt: string;
  totalDrops: number;
  entries: NormalizedNoteEntry[];
  balance: BalanceReport;
  topMatches: MatchResult[];
  matchSummary?: {
    searchedCount: number;
    candidateCount: number;
    genderFilteredCount?: number;
    activeGenderFilter?: PerfumeGender | 'all';
    activeOccasion?: FragranceOccasion;
    activeAtmosphere?: FragranceAtmosphere;
    lowMatchNotice: string | null;
    attributionName: string;
    attributionUrl: string;
    attributionLicense: string;
  };
  moodTags: string[];
  seasonTags: string[];
  editorialCritique: string;
  critiqueSource: 'ai' | 'deterministic';
  critiqueStatus?: CritiqueStatus;
  critiqueReason?: string;
  algorithmVersion?: string;
  schemaVersion?: number;
}

export type AppStage = 'discovery' | 'library' | 'lab' | 'evaluation' | 'reveal';
