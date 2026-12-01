import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAGRANCE_NOTES } from '../data/catalog';
import { evaluateComposition } from './evaluationEngine';
import { buildScentProfile } from './formulationEngine';

test('evaluateComposition handles empty vessel safely', () => {
  const report = evaluateComposition({}, FRAGRANCE_NOTES, null);
  assert.equal(report.isEmpty, true);
  assert.equal(report.structuralQuality.score, 0);
  assert.equal(report.olfactoryHarmony.score, 0);
  assert.equal(report.formulationPerformance.score, 0);
  assert.equal(report.recommendations.length, 0);
  assert.equal(report.personalPreference.fitScore, null);
});

test('evaluateComposition scores balanced three-tier formula cleanly without auto-mutating input', () => {
  const inputSelection = {
    bergamot: 4,
    'pink-pepper': 2,
    rose: 4,
    cardamom: 2,
    sandalwood: 4,
    cedarwood: 2,
  };
  const snapshot = JSON.stringify(inputSelection);

  const report = evaluateComposition(inputSelection, FRAGRANCE_NOTES, null);
  assert.equal(report.isEmpty, false);
  assert.equal(report.artisticIntentionality.archetype, 'classic-three-tier');
  assert.ok(report.structuralQuality.score >= 75);
  assert.ok(report.olfactoryHarmony.score >= 70);
  assert.ok(report.formulationPerformance.score >= 70);
  assert.ok(
    report.formulationPerformance.volatilityIndex > 0 &&
      report.formulationPerformance.longevityProxy > 0 &&
      report.formulationPerformance.odorIntensityIndex > 0
  );
  assert.equal(JSON.stringify(inputSelection), snapshot, 'Evaluator must never mutate selection');
});

test('evaluateComposition strictly separates volatility, tenacity proxy, and intensity', () => {
  const citrusFlash = evaluateComposition({ bergamot: 6, lemon: 6 }, FRAGRANCE_NOTES, null);
  const resinAnchor = evaluateComposition({ amber: 6, 'oud-smoke': 6 }, FRAGRANCE_NOTES, null);

  assert.ok(
    citrusFlash.formulationPerformance.volatilityIndex >
      resinAnchor.formulationPerformance.volatilityIndex + 60,
    'Citrus blend must have much higher volatility than amber/oud blend'
  );
  assert.ok(
    resinAnchor.formulationPerformance.longevityProxy >
      citrusFlash.formulationPerformance.longevityProxy + 40,
    'Amber/oud blend must have much higher tenacity proxy than pure citrus top notes'
  );
  assert.ok(
    resinAnchor.formulationPerformance.odorIntensityIndex >
      citrusFlash.formulationPerformance.odorIntensityIndex
  );
});

test('Personal preference fit stays completely independent of technical evaluation scores', () => {
  const blend = {
    bergamot: 4,
    rose: 4,
    cardamom: 2,
    sandalwood: 4,
    cedarwood: 2,
  };

  const matchingProfile = buildScentProfile(
    ['Woody', 'Floral'],
    'balanced',
    'moderate',
    'formal',
    'classic-refined',
    FRAGRANCE_NOTES
  );
  const divergentProfile = buildScentProfile(
    ['Smoky & Leather'],
    'fresh',
    'sheer',
    'active',
    'fresh-energetic',
    FRAGRANCE_NOTES
  );

  const r1 = evaluateComposition(blend, FRAGRANCE_NOTES, matchingProfile);
  const r2 = evaluateComposition(blend, FRAGRANCE_NOTES, divergentProfile);

  assert.equal(r1.structuralQuality.score, r2.structuralQuality.score);
  assert.equal(r1.olfactoryHarmony.score, r2.olfactoryHarmony.score);
  assert.equal(r1.formulationPerformance.score, r2.formulationPerformance.score);

  assert.ok(r1.personalPreference.fitScore !== null && r2.personalPreference.fitScore !== null);
  assert.ok(
    r1.personalPreference.fitScore! > r2.personalPreference.fitScore!,
    'Matching Discovery profile should score higher personal preference fit without altering technical scores'
  );
});

test('evaluateComposition detects material dominance, potential conflicts, and non-mutating recommendations', () => {
  const skewed = { 'sea-salt': 4, vanilla: 5, 'oud-smoke': 8 };
  const report = evaluateComposition(skewed, FRAGRANCE_NOTES, null);

  assert.ok(report.specialistAnalysis.dominantMaterials.some((d) => d.noteId === 'oud-smoke'));
  assert.ok(report.recommendations.length >= 1);
  assert.ok(report.specialistAnalysis.limitations.length >= 1);
});

test('evaluateComposition respects intentional soliflore studies without over-penalizing', () => {
  const soliflore = evaluateComposition({ rose: 6 }, FRAGRANCE_NOTES, null);
  assert.equal(soliflore.artisticIntentionality.archetype, 'soliflore-study');
  assert.equal(soliflore.artisticIntentionality.detected, true);
  assert.ok(soliflore.structuralQuality.score >= 40);
});
