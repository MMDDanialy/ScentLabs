import type {
  AtelierReferenceContext,
  BlendSelection,
  FragranceNote,
  ReferencePerfume,
} from '../types/fragrance';
import { normalizeNoteKey, slugifyNoteKey } from './noteNormalization';

const LAB_NOTE_SYNONYM_MAP: Record<string, string> = {
  bergamot: 'bergamot',
  'calabrian bergamot': 'bergamot',
  lemon: 'lemon',
  'amalfi lemon': 'lemon',
  'sicilian lemon': 'lemon',
  mandarin: 'mandarin',
  'mandarin orange': 'mandarin',
  'blood mandarin': 'mandarin',
  orange: 'mandarin',
  tangerine: 'mandarin',
  'pink pepper': 'pink-pepper',
  'pink-pepper': 'pink-pepper',
  pepper: 'pink-pepper',
  'black pepper': 'pink-pepper',
  grapefruit: 'grapefruit',
  'pink grapefruit': 'grapefruit',
  neroli: 'neroli',
  'orange blossom': 'neroli',
  'orange-blossom': 'neroli',
  'bitter orange blossom': 'neroli',
  juniper: 'juniper',
  'juniper berries': 'juniper',
  'juniper berry': 'juniper',
  petitgrain: 'petitgrain',
  salt: 'sea-salt',
  'sea salt': 'sea-salt',
  'sea-salt': 'sea-salt',
  'sea notes': 'sea-salt',
  'sea-notes': 'sea-salt',
  'marine notes': 'sea-salt',
  rose: 'rose',
  'damask rose': 'rose',
  'turkish rose': 'rose',
  'may rose': 'rose',
  'bulgarian rose': 'rose',
  jasmine: 'jasmine',
  'jasmine sambac': 'jasmine',
  'jasmine-sambac': 'jasmine',
  lavender: 'lavender',
  cardamom: 'cardamom',
  iris: 'iris',
  orris: 'iris',
  'orris root': 'iris',
  violet: 'iris',
  cinnamon: 'cinnamon',
  saffron: 'saffron',
  'smoked tea': 'black-tea',
  'smoked-tea': 'black-tea',
  'black tea': 'black-tea',
  'black-tea': 'black-tea',
  tea: 'black-tea',
  'green tea': 'black-tea',
  geranium: 'geranium',
  sandalwood: 'sandalwood',
  vanilla: 'vanilla',
  'bourbon vanilla': 'vanilla',
  amber: 'amber',
  labdanum: 'amber',
  benzoin: 'amber',
  ambroxan: 'amber',
  ambergris: 'amber',
  musk: 'musk',
  'white musk': 'musk',
  cedar: 'cedarwood',
  cedarwood: 'cedarwood',
  patchouli: 'patchouli',
  vetiver: 'vetiver',
  oud: 'oud-smoke',
  agarwood: 'oud-smoke',
  'oud smoke': 'oud-smoke',
  incense: 'oud-smoke',
  leather: 'oud-smoke',
  smoke: 'oud-smoke',
  'tonka bean': 'tonka-bean',
  'tonka-bean': 'tonka-bean',
  tonka: 'tonka-bean',
  coumarin: 'tonka-bean',
};

const EXACT_LAB_CANONICAL_SET = new Set([
  'bergamot',
  'lemon',
  'mandarin',
  'pink-pepper',
  'grapefruit',
  'neroli',
  'juniper',
  'petitgrain',
  'salt',
  'rose',
  'jasmine-sambac',
  'lavender',
  'cardamom',
  'iris',
  'cinnamon',
  'saffron',
  'smoked-tea',
  'geranium',
  'sandalwood',
  'vanilla',
  'amber',
  'musk',
  'cedarwood',
  'patchouli',
  'vetiver',
  'oud',
  'tonka-bean',
]);

export function mapPerfumeToAtelierBlend(
  perfume: ReferencePerfume,
  labNotes: FragranceNote[]
): {
  selection: BlendSelection;
  context: AtelierReferenceContext;
} {
  const labNoteById = new Map(labNotes.map((n) => [n.id, n]));
  const selection: BlendSelection = {};
  const mappedMaterials: AtelierReferenceContext['mappedMaterials'] = [];
  const unmappedRefNotes: string[] = [];
  const seenLabIds = new Set<string>();

  const tryMapNote = (rawNote: string, tierHint: 'top' | 'heart' | 'base' | 'flat') => {
    const norm = normalizeNoteKey(rawNote);
    const slug = slugifyNoteKey(rawNote);
    const mappedId = LAB_NOTE_SYNONYM_MAP[norm] ?? LAB_NOTE_SYNONYM_MAP[slug] ?? null;

    if (!mappedId || !labNoteById.has(mappedId)) {
      if (!unmappedRefNotes.includes(rawNote)) {
        unmappedRefNotes.push(rawNote);
      }
      return;
    }

    const labNote = labNoteById.get(mappedId)!;
    const baseDrops =
      tierHint === 'top' ? 3 : tierHint === 'heart' ? 4 : tierHint === 'base' ? 4 : 3;

    if (seenLabIds.has(mappedId)) {
      selection[mappedId] = Math.min(20, (selection[mappedId] ?? 0) + 1);
      return;
    }

    seenLabIds.add(mappedId);
    selection[mappedId] = baseDrops;

    const isExact = EXACT_LAB_CANONICAL_SET.has(slug) || EXACT_LAB_CANONICAL_SET.has(norm.replace(/\s+/g, '-'));
    mappedMaterials.push({
      refNote: rawNote,
      labNoteId: mappedId,
      labNoteName: labNote.name,
      drops: baseDrops,
      matchType: isExact ? 'exact' : 'related',
    });
  };

  if (
    perfume.topNoteNames.length > 0 ||
    perfume.heartNoteNames.length > 0 ||
    perfume.baseNoteNames.length > 0
  ) {
    perfume.topNoteNames.forEach((n) => tryMapNote(n, 'top'));
    perfume.heartNoteNames.forEach((n) => tryMapNote(n, 'heart'));
    perfume.baseNoteNames.forEach((n) => tryMapNote(n, 'base'));
  } else {
    perfume.allNoteNames.forEach((n) => tryMapNote(n, 'flat'));
  }

  // Fallback anchor when reference perfume only listed niche/unmapped botanicals
  if (Object.keys(selection).length === 0) {
    const fam = perfume.family.toLowerCase();
    const fallbackIds = fam.includes('citrus')
      ? ['bergamot', 'neroli', 'musk']
      : fam.includes('bloom') || fam.includes('petal')
      ? ['rose', 'jasmine', 'sandalwood']
      : fam.includes('smoke') || fam.includes('oud')
      ? ['saffron', 'oud-smoke', 'amber']
      : ['bergamot', 'lavender', 'cedarwood'];

    fallbackIds.forEach((id) => {
      const n = labNoteById.get(id);
      if (n) {
        selection[id] = 3;
        mappedMaterials.push({
          refNote: `${perfume.family} accord`,
          labNoteId: id,
          labNoteName: n.name,
          drops: 3,
          matchType: 'related',
        });
      }
    });
  }

  const disclosureNote =
    'Loaded as an approximate Atelier study mapped from documented Scento pyramid notes — not the proprietary commercial formula.';

  return {
    selection,
    context: {
      sourcePerfumeId: perfume.id,
      sourcePerfumeName: perfume.name,
      sourceHouse: perfume.house,
      sourceFamily: perfume.family,
      documentedPyramidComplete: perfume.pyramidComplete,
      mappedMaterials,
      unmappedRefNotes,
      disclosureNote,
    },
  };
}
