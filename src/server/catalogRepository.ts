import fs from 'fs';
import path from 'path';
import { ATELIER_PRESETS } from '../data/catalog';
import type {
  AdminCatalogPage,
  AdminImportRecordInput,
  AdminImportResult,
  BlendSelection,
  CatalogStats,
  DataCompletenessStatus,
  FragranceAtmosphere,
  FragranceNote,
  FragranceOccasion,
  HouseMetadata,
  LibraryCatalogResponse,
  LibraryFacets,
  MatchApiResponse,
  PerfumeGender,
  ReferencePerfume,
} from '../types/fragrance';
import {
  normalizeNoteKey,
  NoteNormalizer,
  parseCsvRows,
} from '../engine/noteNormalization';
import {
  buildCatalogIndex,
  type CatalogIndex,
  matchCompositionAgainstCatalog,
} from '../engine/similarityEngine';
import { classifyPerfumeGender } from './genderClassifier';
import { PerfumeImageService } from './perfumeImageService';

interface RawScentoPerfume {
  id?: string;
  name?: string;
  house_id?: string;
  house?: string;
  year?: number | null;
  perfumers?: string[];
  concentration?: string | null;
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
  popularity_rank?: number | null;
  url?: string;
  provider?: string;
  license?: string;
}

const DEFAULT_ATTRIBUTION = {
  provider: 'Scento Perfume Database',
  license: 'CC BY 4.0',
  url: 'https://www.scento.com/perfume-database',
};

function dedupKeyFor(
  house: string,
  name: string,
  concentration: string | null,
  year: number | null
): string {
  return [
    normalizeNoteKey(house),
    normalizeNoteKey(name),
    normalizeNoteKey(concentration || ''),
    year === null || year === undefined ? 'unknown' : String(year),
  ].join('::');
}

function classifyCompleteness(
  top: string[],
  heart: string[],
  base: string[],
  all: string[]
): { completeness: DataCompletenessStatus; pyramidComplete: boolean } {
  const hasTop = top.length > 0;
  const hasHeart = heart.length > 0;
  const hasBase = base.length > 0;
  const tierCount = Number(hasTop) + Number(hasHeart) + Number(hasBase);

  if (tierCount === 3) {
    return { completeness: 'complete', pyramidComplete: true };
  }
  if (tierCount >= 1) {
    return { completeness: 'partial', pyramidComplete: false };
  }
  return { completeness: all.length > 0 ? 'minimal' : 'minimal', pyramidComplete: false };
}

export class CatalogRepository {
  private readonly dataDir: string;
  private readonly customFilePath: string;
  private readonly imageService: PerfumeImageService;
  private normalizer: NoteNormalizer;
  private perfumes: ReferencePerfume[] = [];
  private perfumeById = new Map<string, ReferencePerfume>();
  private dedupMap = new Map<string, number>();
  private index: CatalogIndex;
  private houseSet = new Set<string>();
  private housesById = new Map<string, HouseMetadata>();
  private housesByName = new Map<string, HouseMetadata>();
  private normalizedCatalogNotes = new Set<string>();
  private duplicateCount = 0;
  private failedImports = 0;
  private lastUpdatedAt = new Date().toISOString();

  constructor(dataDir = path.resolve(process.cwd(), 'data')) {
    this.dataDir = dataDir;
    this.customFilePath = path.join(this.dataDir, 'custom_perfumes.json');
    this.imageService = new PerfumeImageService(dataDir);
    this.normalizer = new NoteNormalizer([]);
    this.index = buildCatalogIndex([], this.normalizer);
  }

  public loadFromDisk(): void {
    const scentoDir = path.join(this.dataDir, 'scento');
    const materialsPath = path.join(scentoDir, 'materials.csv');
    const housesPath = path.join(scentoDir, 'houses.csv');
    const perfumesPath = path.join(scentoDir, 'perfumes.jsonl');
    const datapackagePath = path.join(scentoDir, 'datapackage.json');

    this.perfumes = [];
    this.perfumeById.clear();
    this.dedupMap.clear();
    this.houseSet.clear();
    this.housesById.clear();
    this.housesByName.clear();
    this.normalizedCatalogNotes.clear();
    this.duplicateCount = 0;
    this.failedImports = 0;

    if (fs.existsSync(materialsPath)) {
      const csvText = fs.readFileSync(materialsPath, 'utf8');
      this.normalizer = NoteNormalizer.fromMaterialsCsv(csvText);
    } else {
      this.normalizer = new NoteNormalizer([]);
    }

    if (fs.existsSync(housesPath)) {
      const rows = parseCsvRows(fs.readFileSync(housesPath, 'utf8'));
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const id = (row[0] ?? '').trim();
        const name = (row[1] ?? '').trim();
        if (!name) continue;
        this.houseSet.add(normalizeNoteKey(name));
        const foundedRaw = Number(row[3] ?? '');
        const countRaw = Number(row[6] ?? '');
        const meta: HouseMetadata = {
          id,
          name,
          country: (row[2] ?? '').trim(),
          founded: Number.isFinite(foundedRaw) && foundedRaw > 1600 ? foundedRaw : null,
          type: (row[4] ?? '').trim(),
          portrait: (row[5] ?? '').trim(),
          perfumeCount: Number.isFinite(countRaw) && countRaw > 0 ? countRaw : null,
          url: (row[7] ?? '').trim(),
        };
        if (id) this.housesById.set(id, meta);
        this.housesByName.set(normalizeNoteKey(name), meta);
      }
    }

    if (fs.existsSync(datapackagePath)) {
      try {
        const dp = JSON.parse(fs.readFileSync(datapackagePath, 'utf8')) as { created?: string };
        if (dp.created) {
          this.lastUpdatedAt = dp.created;
        }
      } catch {
        // Ignore datapackage parse issues
      }
    }

    if (fs.existsSync(perfumesPath)) {
      const lines = fs.readFileSync(perfumesPath, 'utf8').split('\n');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        try {
          const raw = JSON.parse(line) as RawScentoPerfume;
          this.ingestRawRecord(raw, DEFAULT_ATTRIBUTION.provider, DEFAULT_ATTRIBUTION.license, this.lastUpdatedAt);
        } catch {
          this.failedImports += 1;
        }
      }
    }

    if (fs.existsSync(this.customFilePath)) {
      try {
        const customRaw = JSON.parse(
          fs.readFileSync(this.customFilePath, 'utf8')
        ) as RawScentoPerfume[];
        if (Array.isArray(customRaw)) {
          for (const rec of customRaw) {
            this.ingestRawRecord(
              rec,
              rec.provider || 'Atelier Custom Import',
              rec.license || 'User Verified Entry',
              new Date().toISOString()
            );
          }
        }
      } catch {
        this.failedImports += 1;
      }
    }

    this.rebuildIndex();
  }

  private normalizeRecord(
    raw: RawScentoPerfume,
    provider: string,
    license: string,
    verifiedAt: string
  ): ReferencePerfume | null {
    const name = (raw.name ?? '').trim();
    const house = (raw.house ?? '').trim();
    if (!name || !house) return null;

    const topNotes = Array.isArray(raw.top_notes)
      ? raw.top_notes.map((n) => n.trim()).filter(Boolean)
      : [];
    const heartNotes = Array.isArray(raw.heart_notes)
      ? raw.heart_notes.map((n) => n.trim()).filter(Boolean)
      : [];
    const baseNotes = Array.isArray(raw.base_notes)
      ? raw.base_notes.map((n) => n.trim()).filter(Boolean)
      : [];
    const flatNotes = Array.isArray(raw.notes)
      ? raw.notes.map((n) => n.trim()).filter(Boolean)
      : [];

    const allNoteNames = Array.from(
      new Set([...topNotes, ...heartNotes, ...baseNotes, ...flatNotes])
    );
    if (allNoteNames.length === 0) return null;

    const resolveList = (list: string[]) =>
      Array.from(new Set(list.map((n) => this.normalizer.resolve(n).canonicalId)));

    const topCanonicalIds = resolveList(topNotes);
    const heartCanonicalIds = resolveList(heartNotes);
    const baseCanonicalIds = resolveList(baseNotes);
    const canonicalNoteIds = resolveList(allNoteNames);

    const { completeness, pyramidComplete } = classifyCompleteness(
      topNotes,
      heartNotes,
      baseNotes,
      allNoteNames
    );

    const concentration =
      typeof raw.concentration === 'string' && raw.concentration.trim()
        ? raw.concentration.trim()
        : null;
    const releaseYear =
      typeof raw.year === 'number' &&
      Number.isFinite(raw.year) &&
      raw.year >= 1700 &&
      raw.year <= 2030
        ? Math.round(raw.year)
        : null;

    const id =
      (raw.id ?? '').trim() ||
      `${normalizeNoteKey(house).replace(/\s+/g, '-')}-${normalizeNoteKey(name).replace(/\s+/g, '-')}`;

    const sourceUrl =
      (raw.url ?? '').trim() || DEFAULT_ATTRIBUTION.url;

    const accords = Array.isArray(raw.character)
      ? raw.character.map((c) => c.trim()).filter(Boolean)
      : [];

    const family = (raw.family ?? '').trim() || 'Unclassified';
    const description =
      (raw.description ?? '').trim() ||
      `${name} by ${house}: ${allNoteNames.slice(0, 6).join(', ')}.`;

    const genderInfo = classifyPerfumeGender({
      id,
      name,
      houseId: raw.house_id,
      house,
      description: raw.description ?? '',
      explicitGender: raw.gender ?? null,
    });

    const houseMeta =
      (raw.house_id ? this.housesById.get(raw.house_id) : undefined) ??
      this.housesByName.get(normalizeNoteKey(house));

    const record: ReferencePerfume = {
      id,
      name,
      house,
      houseId: raw.house_id,
      releaseYear,
      concentration,
      perfumers: Array.isArray(raw.perfumers)
        ? raw.perfumers.map((p) => p.trim()).filter(Boolean)
        : [],
      gender: genderInfo.gender,
      genderSource: genderInfo.source,
      family,
      secondaryFamily: (raw.secondary_family ?? '').trim() || undefined,
      accords,
      topNoteNames: topNotes,
      heartNoteNames: heartNotes,
      baseNoteNames: baseNotes,
      allNoteNames,
      canonicalNoteIds,
      topCanonicalIds,
      heartCanonicalIds,
      baseCanonicalIds,
      mood: accords.slice(0, 3),
      seasons: Array.isArray(raw.seasons)
        ? raw.seasons.map((s) => s.trim()).filter(Boolean)
        : [],
      timesOfDay: Array.isArray(raw.times_of_day)
        ? raw.times_of_day.map((t) => t.trim()).filter(Boolean)
        : [],
      description,
      completeness,
      pyramidComplete,
      popularityRank:
        typeof raw.popularity_rank === 'number' ? raw.popularity_rank : null,
      provenance: {
        provider,
        license,
        sourceUrl,
        sourceId: id,
        verifiedAt,
      },
      houseMeta,
    };
    record.imageMeta = this.imageService.resolveForPerfume(record);
    return record;
  }

  private ingestRawRecord(
    raw: RawScentoPerfume,
    provider: string,
    license: string,
    verifiedAt: string
  ): 'added' | 'duplicate' | 'failed' {
    const normalized = this.normalizeRecord(raw, provider, license, verifiedAt);
    if (!normalized) {
      this.failedImports += 1;
      return 'failed';
    }

    const key = dedupKeyFor(
      normalized.house,
      normalized.name,
      normalized.concentration,
      normalized.releaseYear
    );
    if (this.dedupMap.has(key)) {
      this.duplicateCount += 1;
      return 'duplicate';
    }

    const idx = this.perfumes.length;
    this.perfumes.push(normalized);
    this.perfumeById.set(normalized.id, normalized);
    this.dedupMap.set(key, idx);
    this.houseSet.add(normalizeNoteKey(normalized.house));
    for (const cid of normalized.canonicalNoteIds) {
      this.normalizedCatalogNotes.add(cid);
    }
    return 'added';
  }

  private rebuildIndex(): void {
    this.index = buildCatalogIndex(this.perfumes, this.normalizer);
  }

  public match(
    selection: BlendSelection,
    notes: FragranceNote[],
    options: {
      limit?: number;
      gender?: PerfumeGender | 'all';
      occasion?: FragranceOccasion;
      atmosphere?: FragranceAtmosphere;
    } = {}
  ): MatchApiResponse {
    return matchCompositionAgainstCatalog(
      selection,
      notes,
      this.index,
      this.normalizer,
      options
    );
  }

  public upsertPerfumes(
    records: AdminImportRecordInput[],
    options: { persist?: boolean } = {}
  ): AdminImportResult {
    const persist = options.persist ?? false;
    const errors: string[] = [];
    let added = 0;
    let duplicates = 0;
    let failed = 0;
    const nowIso = new Date().toISOString();
    const persistedBatch: RawScentoPerfume[] = [];

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (!rec || typeof rec !== 'object') {
        failed += 1;
        this.failedImports += 1;
        errors.push(`Row ${i + 1}: invalid record object`);
        continue;
      }
      const raw: RawScentoPerfume = {
        ...rec,
        provider: rec.provider || 'Atelier Custom Import',
        license: rec.license || 'User Verified Entry',
      };
      const outcome = this.ingestRawRecord(
        raw,
        raw.provider!,
        raw.license!,
        nowIso
      );
      if (outcome === 'added') {
        added += 1;
        persistedBatch.push(raw);
      } else if (outcome === 'duplicate') {
        duplicates += 1;
      } else {
        failed += 1;
        errors.push(
          `Row ${i + 1} (${rec.name || 'unnamed'}): requires name, house, and at least 1 note`
        );
      }
    }

    if (added > 0) {
      this.lastUpdatedAt = nowIso;
      this.rebuildIndex();

      if (persist) {
        try {
          fs.mkdirSync(this.dataDir, { recursive: true });
          let existing: RawScentoPerfume[] = [];
          if (fs.existsSync(this.customFilePath)) {
            const parsed = JSON.parse(fs.readFileSync(this.customFilePath, 'utf8'));
            if (Array.isArray(parsed)) existing = parsed;
          }
          fs.writeFileSync(
            this.customFilePath,
            JSON.stringify([...existing, ...persistedBatch], null, 2),
            'utf8'
          );
        } catch (err) {
          errors.push(
            `Persistence warning: ${err instanceof Error ? err.message : 'failed writing custom store'}`
          );
        }
      }
    }

    return {
      added,
      duplicates,
      failed,
      errors,
      stats: this.getStats(),
    };
  }

  public getStats(): CatalogStats {
    let completePyramids = 0;
    let partialPyramids = 0;
    let flatNotesOnly = 0;
    let missingYears = 0;
    const genderCounts: Record<PerfumeGender, number> = {
      masculine: 0,
      feminine: 0,
      unisex: 0,
      unknown: 0,
    };
    const familySet = new Set<string>();

    const sourceMap = new Map<
      string,
      { provider: string; license: string; url: string; count: number }
    >();

    for (const p of this.perfumes) {
      if (p.completeness === 'complete') completePyramids += 1;
      else if (p.completeness === 'partial') partialPyramids += 1;
      else flatNotesOnly += 1;

      if (p.releaseYear === null) missingYears += 1;

      genderCounts[p.gender] = (genderCounts[p.gender] ?? 0) + 1;
      if (p.family) familySet.add(p.family);

      const sKey = `${p.provenance.provider}::${p.provenance.license}`;
      const existing = sourceMap.get(sKey);
      if (existing) {
        existing.count += 1;
      } else {
        sourceMap.set(sKey, {
          provider: p.provenance.provider,
          license: p.provenance.license,
          url:
            p.provenance.provider === DEFAULT_ATTRIBUTION.provider
              ? DEFAULT_ATTRIBUTION.url
              : p.provenance.sourceUrl,
          count: 1,
        });
      }
    }

    return {
      totalPerfumes: this.perfumes.length,
      totalHouses: this.houseSet.size,
      totalMaterials: this.normalizer.getMaterialCount(),
      totalNormalizedNotesInCatalog: this.normalizedCatalogNotes.size,
      completePyramids,
      partialPyramids,
      flatNotesOnly,
      missingYears,
      duplicateCount: this.duplicateCount,
      failedImports: this.failedImports,
      genderCounts,
      availableFamilies: Array.from(familySet).sort((a, b) => a.localeCompare(b)),
      starterAccordsCount: ATELIER_PRESETS.length,
      lastUpdatedAt: this.lastUpdatedAt,
      sources: Array.from(sourceMap.values()).sort((a, b) => b.count - a.count),
    };
  }

  public queryCatalog(params: {
    page?: number;
    limit?: number;
    q?: string;
    source?: string;
    completeness?: DataCompletenessStatus | 'all';
    gender?: PerfumeGender | 'all';
    family?: string;
  }): AdminCatalogPage {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(5, params.limit ?? 15));
    const q = (params.q ?? '').trim().toLowerCase();
    const source = (params.source ?? '').trim();
    const completeness = params.completeness ?? 'all';
    const gender = params.gender ?? 'all';
    const family = (params.family ?? '').trim();

    const filtered = this.perfumes.filter((p) => {
      if (completeness !== 'all' && p.completeness !== completeness) return false;
      if (gender !== 'all' && p.gender !== gender) return false;
      if (family && p.family.toLowerCase() !== family.toLowerCase()) return false;
      if (source && p.provenance.provider !== source) return false;
      if (q) {
        const hay = `${p.name} ${p.house} ${p.family} ${p.gender} ${p.allNoteNames.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const start = (page - 1) * limit;
    return {
      stats: this.getStats(),
      items: filtered.slice(start, start + limit),
      totalFiltered: filtered.length,
      page,
      limit,
    };
  }

  public getPerfumeById(id: string): ReferencePerfume | null {
    return this.perfumeById.get(id) ?? null;
  }

  public getLibraryFacets(): LibraryFacets {
    const houseSet = new Set<string>();
    const familySet = new Set<string>();
    const noteCountMap = new Map<string, { id: string; label: string; count: number }>();

    for (const p of this.perfumes) {
      if (p.house) houseSet.add(p.house);
      if (p.family) familySet.add(p.family);
      const seenInPerfume = new Set<string>();
      for (const cid of p.canonicalNoteIds) {
        if (seenInPerfume.has(cid)) continue;
        seenInPerfume.add(cid);
        const existing = noteCountMap.get(cid);
        if (existing) {
          existing.count += 1;
        } else {
          const mat = this.normalizer.getMaterial(cid);
          const label =
            mat?.name ??
            cid
              .split('-')
              .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
              .join(' ');
          noteCountMap.set(cid, { id: cid, label, count: 1 });
        }
      }
    }

    return {
      houses: Array.from(houseSet).sort((a, b) => a.localeCompare(b)),
      families: Array.from(familySet).sort((a, b) => a.localeCompare(b)),
      notes: Array.from(noteCountMap.values())
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, 120),
    };
  }

  public queryLibrary(params: {
    page?: number;
    limit?: number;
    q?: string;
    house?: string;
    family?: string;
    note?: string;
    gender?: PerfumeGender | 'all';
  }): LibraryCatalogResponse {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(48, Math.max(6, params.limit ?? 18));
    const q = (params.q ?? '').trim().toLowerCase();
    const house = (params.house ?? '').trim().toLowerCase();
    const family = (params.family ?? '').trim().toLowerCase();
    const noteRaw = (params.note ?? '').trim();
    const gender = params.gender ?? 'all';
    const noteCanonical = noteRaw ? this.normalizer.resolve(noteRaw).canonicalId : '';

    const filtered = this.perfumes.filter((p) => {
      if (gender !== 'all' && p.gender !== gender) return false;
      if (house && p.house.toLowerCase() !== house) return false;
      if (
        family &&
        p.family.toLowerCase() !== family &&
        (p.secondaryFamily ?? '').toLowerCase() !== family
      ) {
        return false;
      }
      if (noteRaw) {
        const matchesCanon = p.canonicalNoteIds.includes(noteCanonical);
        const matchesRaw = p.allNoteNames.some((n) =>
          n.toLowerCase().includes(noteRaw.toLowerCase())
        );
        if (!matchesCanon && !matchesRaw) return false;
      }
      if (q) {
        const hay = `${p.name} ${p.house} ${p.family} ${p.secondaryFamily ?? ''} ${p.accords.join(' ')} ${p.allNoteNames.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const rankA = a.popularityRank ?? 99999;
      const rankB = b.popularityRank ?? 99999;
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name);
    });

    const start = (page - 1) * limit;
    return {
      items: filtered.slice(start, start + limit),
      totalFiltered: filtered.length,
      totalCatalog: this.perfumes.length,
      page,
      limit,
      facets: this.getLibraryFacets(),
    };
  }

  public getPerfumeCount(): number {
    return this.perfumes.length;
  }

  public getNormalizer(): NoteNormalizer {
    return this.normalizer;
  }
}

let singletonRepo: CatalogRepository | null = null;

export function getCatalogRepository(): CatalogRepository {
  if (!singletonRepo) {
    singletonRepo = new CatalogRepository();
    singletonRepo.loadFromDisk();
  }
  return singletonRepo;
}
