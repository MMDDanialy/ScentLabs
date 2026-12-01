import fs from 'fs';
import path from 'path';
import type {
  BottleSilhouette,
  PerfumeImageMetadata,
  ReferencePerfume,
} from '../types/fragrance';
import { normalizeNoteKey } from '../engine/noteNormalization';

interface VerifiedImageManifestEntry {
  perfumeId?: string;
  house: string;
  name: string;
  concentration?: string | null;
  src: string;
  webpSrc?: string;
  avifSrc?: string;
  sourceLabel?: string;
  verifiedMatch: boolean;
}

const FAMILY_GLASS_TINTS: Record<string, string> = {
  'sunlit citrus': '#D8B85C',
  'white bloom': '#DFD1B4',
  'petal garden': '#C87886',
  'wood & root': '#9E744B',
  'amber & resin': '#C57B35',
  'velvet sweet': '#B97848',
  'spice route': '#BA5C3B',
  'smoke & leather': '#5A4338',
  'oud court': '#4F382E',
  'green leaf': '#6F9370',
  'salt & mineral': '#7BA6B6',
  'powder veil': '#A99CB8',
  'skin musk': '#CFC7BA',
  'orchard fruit': '#CE7E68',
};

function selectBottleSilhouette(perfume: ReferencePerfume): BottleSilhouette {
  const conc = (perfume.concentration ?? '').toLowerCase();
  const fam = perfume.family.toLowerCase();
  if (conc.includes('extrait') || conc.includes('parfum') || conc.includes('elixir')) {
    return 'flacon-decanted';
  }
  if (fam.includes('wood') || fam.includes('smoke') || fam.includes('oud') || fam.includes('amber')) {
    return 'flacon-apothecary';
  }
  if (conc.includes('cologne') || fam.includes('citrus') || fam.includes('green')) {
    return 'flacon-tall';
  }
  return 'flacon-classic';
}

export class PerfumeImageService {
  private readonly byId = new Map<string, VerifiedImageManifestEntry>();
  private readonly byCompositeKey = new Map<string, VerifiedImageManifestEntry>();
  private readonly publicDir: string;

  constructor(dataDir = path.resolve(process.cwd(), 'data'), publicDir = path.resolve(process.cwd(), 'public')) {
    this.publicDir = publicDir;
    this.loadManifest(path.join(dataDir, 'verified_bottle_images.json'));
  }

  private loadManifest(manifestPath: string): void {
    if (!fs.existsSync(manifestPath)) return;
    try {
      const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as VerifiedImageManifestEntry[];
      if (!Array.isArray(raw)) return;
      for (const entry of raw) {
        if (!entry || entry.verifiedMatch !== true || !entry.src) continue;
        // Ensure local asset actually exists on disk before accepting it as verified
        if (entry.src.startsWith('/')) {
          const diskPath = path.join(this.publicDir, entry.src.replace(/^\/+/, ''));
          if (!fs.existsSync(diskPath)) continue;
        } else {
          continue;
        }
        if (entry.perfumeId) {
          this.byId.set(entry.perfumeId, entry);
        }
        const composite = [
          normalizeNoteKey(entry.house),
          normalizeNoteKey(entry.name),
          normalizeNoteKey(entry.concentration ?? ''),
        ].join('::');
        this.byCompositeKey.set(composite, entry);
      }
    } catch {
      // Ignore malformed manifest; deterministic fallback stays clean
    }
  }

  public resolveForPerfume(perfume: ReferencePerfume): PerfumeImageMetadata {
    const silhouette = selectBottleSilhouette(perfume);
    const glassTintHex =
      FAMILY_GLASS_TINTS[perfume.family.toLowerCase()] ?? '#B89B6A';
    const conc = (perfume.concentration ?? '').toLowerCase();
    const capToneHex =
      conc.includes('extrait') || conc.includes('parfum') ? '#D4AF6E' : '#8E7346';

    const byIdHit = this.byId.get(perfume.id);
    const compositeHit = this.byCompositeKey.get(
      [
        normalizeNoteKey(perfume.house),
        normalizeNoteKey(perfume.name),
        normalizeNoteKey(perfume.concentration ?? ''),
      ].join('::')
    );

    const verified = byIdHit ?? compositeHit;
    if (verified) {
      return {
        status: 'verified-official',
        src: verified.src,
        webpSrc: verified.webpSrc,
        avifSrc: verified.avifSrc,
        alt: `${perfume.name} by ${perfume.house} bottle`,
        sourceLabel: verified.sourceLabel || 'Verified catalog bottle asset',
        bottleSilhouette: silhouette,
        glassTintHex,
        capToneHex,
      };
    }

    return {
      status: 'vector-placeholder',
      alt: `Atelier illustration for ${perfume.name} by ${perfume.house}`,
      sourceLabel: 'Atelier luxury bottle illustration (no official bottle photo in Scento dataset)',
      bottleSilhouette: silhouette,
      glassTintHex,
      capToneHex,
    };
  }
}
