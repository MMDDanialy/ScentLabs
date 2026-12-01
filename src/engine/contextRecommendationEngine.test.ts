import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import { FRAGRANCE_NOTES } from '../data/catalog';
import { buildScentProfile } from './formulationEngine';
import { mapPerfumeToAtelierBlend } from './atelierMappingEngine';
import { computePassportAnalytics } from './passportAnalytics';
import { CatalogRepository } from '../server/catalogRepository';

test('Changing Occasion or Atmosphere independently alters ScentProfile recommended notes', () => {
  const baseFamilies = ['Woody', 'Floral'] as const;
  const activeFresh = buildScentProfile(
    [...baseFamilies],
    'balanced',
    'moderate',
    'active',
    'fresh-energetic',
    FRAGRANCE_NOTES
  );
  const ceremonyDark = buildScentProfile(
    [...baseFamilies],
    'balanced',
    'moderate',
    'ceremony',
    'mysterious-dark',
    FRAGRANCE_NOTES
  );
  const activeDark = buildScentProfile(
    [...baseFamilies],
    'balanced',
    'moderate',
    'active',
    'mysterious-dark',
    FRAGRANCE_NOTES
  );

  assert.notDeepEqual(
    activeFresh.recommendedNoteIds,
    ceremonyDark.recommendedNoteIds,
    'Occasion and Atmosphere changes must shift recommended Atelier palette'
  );
  assert.notDeepEqual(
    activeFresh.recommendedNoteIds,
    activeDark.recommendedNoteIds,
    'Changing Atmosphere alone must shift recommended palette'
  );
  assert.notDeepEqual(
    activeDark.recommendedNoteIds,
    ceremonyDark.recommendedNoteIds,
    'Changing Occasion alone must shift recommended palette'
  );
});

test('Context-aware matching produces Primary and Secondary groups with transparent Scento fields', () => {
  const repo = new CatalogRepository(path.resolve(process.cwd(), 'data'));
  repo.loadFromDisk();

  const blend = { bergamot: 3, rose: 4, vanilla: 3, amber: 3, musk: 2 };
  const dateDarkRes = repo.match(blend, FRAGRANCE_NOTES, {
    limit: 10,
    occasion: 'date',
    atmosphere: 'romantic',
  });
  const activeFreshRes = repo.match(blend, FRAGRANCE_NOTES, {
    limit: 10,
    occasion: 'active',
    atmosphere: 'fresh-energetic',
  });

  assert.equal(dateDarkRes.activeOccasion, 'date');
  assert.equal(dateDarkRes.activeAtmosphere, 'romantic');
  assert.ok(Array.isArray(dateDarkRes.primaryMatches));
  assert.ok(Array.isArray(dateDarkRes.secondaryMatches));

  for (const m of dateDarkRes.matches) {
    assert.ok(m.occasionCompatibility !== undefined);
    assert.ok(m.atmosphereCompatibility !== undefined);
    assert.ok(m.verifiedContextFacts !== undefined);
  }

  const dateIds = dateDarkRes.matches.slice(0, 4).map((m) => m.perfume.id);
  const activeIds = activeFreshRes.matches.slice(0, 4).map((m) => m.perfume.id);
  assert.notDeepEqual(
    dateIds,
    activeIds,
    'Different Discovery Occasion & Atmosphere contexts should meaningfully differentiate top catalog matches'
  );
});

test('CatalogRepository Fragrance Library query filters by name, house, family, and note cleanly', () => {
  const repo = new CatalogRepository(path.resolve(process.cwd(), 'data'));
  repo.loadFromDisk();

  const byName = repo.queryLibrary({ q: 'Libre' });
  assert.ok(byName.items.some((p) => p.id === 'ysl-libre'));

  const libre = repo.getPerfumeById('ysl-libre');
  assert.ok(libre);
  assert.ok(libre.timesOfDay.length > 0, 'timesOfDay must be preserved from Scento JSONL');
  assert.ok(libre.imageMeta !== undefined);

  const byHouse = repo.queryLibrary({ house: 'Yves Saint Laurent' });
  assert.ok(byHouse.totalFiltered >= 1);
  assert.ok(byHouse.items.every((p) => p.house === 'Yves Saint Laurent'));

  const byNote = repo.queryLibrary({ note: 'bergamot', family: 'Sunlit Citrus' });
  assert.ok(byNote.totalFiltered >= 1);
  assert.ok(
    byNote.items.every(
      (p) => p.family === 'Sunlit Citrus' || p.secondaryFamily === 'Sunlit Citrus'
    )
  );

  // Open in Atelier mapping
  const { selection, context } = mapPerfumeToAtelierBlend(libre, FRAGRANCE_NOTES);
  assert.ok(Object.keys(selection).length >= 3);
  assert.equal(context.sourcePerfumeId, 'ysl-libre');
  assert.ok(context.disclosureNote.includes('approximate'));
});

test('computePassportAnalytics generates DNA axes and stylistic archetype cleanly', () => {
  const repo = new CatalogRepository(path.resolve(process.cwd(), 'data'));
  repo.loadFromDisk();
  const matchRes = repo.match({ bergamot: 3, rose: 4, sandalwood: 4, amber: 3 }, FRAGRANCE_NOTES, { limit: 6 });

  const analytics = computePassportAnalytics(
    {
      id: 'test-1',
      formulaCode: 'VPL-123456',
      fragranceName: 'Velvet Amber Study',
      alchemistName: 'Guest',
      createdAt: new Date().toISOString(),
      totalDrops: 14,
      entries: [
        { note: FRAGRANCE_NOTES[0], drops: 3, percentage: 21.4 },
        { note: FRAGRANCE_NOTES[9], drops: 4, percentage: 28.6 },
        { note: FRAGRANCE_NOTES[18], drops: 4, percentage: 28.6 },
        { note: FRAGRANCE_NOTES[20], drops: 3, percentage: 21.4 },
      ],
      balance: {
        totalDrops: 14,
        noteCount: 4,
        pyramid: { top: 21, heart: 29, base: 50 },
        dominantAccords: [{ accord: 'Woody', weight: 40 }],
        dominantFamily: 'Amber & Oriental',
        facets: { warmth: 72, freshness: 34, sweetness: 56, dryness: 42, smokiness: 18, floralcy: 46 },
        overallStatus: 'balanced',
        summary: 'Balanced',
        diagnostics: [],
        blendedColorHex: '#C89B58',
      },
      topMatches: matchRes.matches,
      moodTags: ['Nocturnal Warmth'],
      seasonTags: ['Autumn'],
      editorialCritique: 'Test critique',
      critiqueSource: 'deterministic',
    },
    null
  );

  assert.equal(analytics.dnaAxes.length, 6);
  assert.ok(analytics.preferredFamilies.length >= 2);
  assert.ok(analytics.preferredNotes.length >= 3);
  assert.ok(analytics.signatureHeadline.length > 0);
});
