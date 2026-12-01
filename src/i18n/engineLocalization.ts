import { ATELIER_PRESETS, FRAGRANCE_NOTES } from '../data/catalog';
import type {
  BalanceDiagnostic,
  BalanceReport,
  BlendSelection,
  ContextCompatibilityLevel,
  EvaluationLabel,
  FormulationEvaluationReport,
  FragranceNote,
  GenderClassificationSource,
  MatchResult,
  NormalizedNoteEntry,
  NoteLayer,
  PerfumeGender,
  ScentProfile,
} from '../types/fragrance';
import type { PassportAnalytics, StylisticArchetypeId } from '../engine/passportAnalytics';
import { generateCompositionTitle } from '../engine/formulationEngine';
import { en } from './en';
import { fa } from './fa';
import type { Locale, LocalizedNoteCopy, LocalizedPresetCopy, TranslationResource } from './types';

const RESOURCES: Record<Locale, TranslationResource> = { en, fa };

export function getDictionary(locale: Locale): TranslationResource {
  return RESOURCES[locale] ?? en;
}

export function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const val = params[key];
    return val !== undefined ? String(val) : '';
  });
}

export function resolveMessage(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>
): string {
  const lookup = (obj: unknown, path: string[]): string | undefined => {
    let curr: unknown = obj;
    for (const part of path) {
      if (!curr || typeof curr !== 'object' || !(part in curr)) return undefined;
      curr = (curr as Record<string, unknown>)[part];
    }
    return typeof curr === 'string' ? curr : undefined;
  };

  const segments = key.split('.');
  const localized = lookup(getDictionary(locale), segments) ?? lookup(en, segments) ?? key;
  return interpolate(localized, params);
}

export function formatLocaleNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions
): string {
  const tag = locale === 'fa' ? 'fa-IR' : 'en-US';
  try {
    return new Intl.NumberFormat(tag, options).format(value);
  } catch {
    return String(value);
  }
}

export function formatLocaleDate(
  locale: Locale,
  value: string | Date,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const tag = locale === 'fa' ? 'fa-IR' : 'en-US';
  try {
    return new Intl.DateTimeFormat(tag, options).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function getLocalizedNote(locale: Locale, note: FragranceNote): LocalizedNoteCopy {
  const dict = getDictionary(locale);
  const hit = dict.domain.notes[note.id];
  if (hit) return hit;
  return {
    name: note.name,
    description: note.description,
    origin: note.origin,
    accords: note.accords,
  };
}

export function getLocalizedNoteNameByIdOrName(locale: Locale, rawIdOrName: string): string {
  const dict = getDictionary(locale);
  const byId = dict.domain.notes[rawIdOrName];
  if (byId) return byId.name;
  const note = FRAGRANCE_NOTES.find(
    (n) => n.id === rawIdOrName || n.name.toLowerCase() === rawIdOrName.toLowerCase()
  );
  if (note) return dict.domain.notes[note.id]?.name ?? note.name;
  return rawIdOrName;
}

export function getLocalizedPreset(
  locale: Locale,
  presetId: string
): LocalizedPresetCopy {
  const dict = getDictionary(locale);
  const hit = dict.domain.presets[presetId];
  if (hit) return hit;
  const fallback = ATELIER_PRESETS.find((p) => p.id === presetId);
  return {
    name: fallback?.name ?? presetId,
    subtitle: fallback?.subtitle ?? '',
  };
}

export function getLocalizedFamily(locale: Locale, family: string): string {
  const dict = getDictionary(locale);
  const famMap = dict.domain.families as Record<string, string>;
  return famMap[family] ?? family;
}

export function getLocalizedLayer(locale: Locale, layer: NoteLayer): string {
  return getDictionary(locale).domain.layers[layer] ?? layer;
}

export function getLocalizedGender(locale: Locale, gender: PerfumeGender | undefined): string {
  const g: PerfumeGender = gender ?? 'unknown';
  return getDictionary(locale).domain.genders[g] ?? g;
}

export function getLocalizedGenderSource(
  locale: Locale,
  source: GenderClassificationSource | undefined
): string {
  const s: GenderClassificationSource = source ?? 'unknown';
  return getDictionary(locale).domain.genderSources[s] ?? s;
}

export function getLocalizedAccord(locale: Locale, accord: string): string {
  if (locale === 'en') return accord;
  const map = getDictionary(locale).domain.accords;
  return map[accord] ?? map[accord.toLowerCase()] ?? accord;
}

export function getLocalizedMoodTag(locale: Locale, tag: string): string {
  return getDictionary(locale).domain.moodTags[tag] ?? tag;
}

export function getLocalizedSeasonTag(locale: Locale, tag: string): string {
  return getDictionary(locale).domain.seasonTags[tag] ?? tag;
}

export function getLocalizedDiagnostic(
  locale: Locale,
  diag: BalanceDiagnostic,
  balance: BalanceReport
): { title: string; detail: string; suggestion: string } {
  if (locale === 'en') {
    return { title: diag.title, detail: diag.detail, suggestion: diag.suggestion };
  }
  const n = (v: number) => formatLocaleNumber(locale, v);
  const p = balance.pyramid;
  const f = balance.facets;

  switch (diag.id) {
    case 'empty-vessel':
      return {
        title: 'در انتظار قطره‌های نخستین',
        detail: 'هنوز هیچ نتی به ظرف ترکیب افزوده نشده است.',
        suggestion: 'با ۲ تا ۴ قطره نت آغازین درخشان، ۳ تا ۵ قطره نت میانی و ۳ تا ۵ قطره نت پایه شروع کنید.',
      };
    case 'low-top':
      return {
        title: 'شروع ملایم و کم‌فراز',
        detail: `نت‌های آغازین تنها ${n(p.top)}٪ ترکیب را تشکیل می‌دهند؛ بنابراین عطر ممکن است بدون بازشدن درخشان، سنگین آغاز شود.`,
        suggestion: 'برای شفاف‌تر کردن لحظه نخست، ۲ تا ۳ قطره ترنج کالابریا، لیمو یا فلفل صورتی اضافه کنید.',
      };
    case 'high-top':
      return {
        title: 'تمرکز بالای نت‌های فرّار',
        detail: `نت‌های آغازین ${n(p.top)}٪ فرمول را تشکیل می‌دهند که شروعی سریع اما با عمق ساختاری کمتر ایجاد می‌کند.`,
        suggestion: 'شروع پرشتاب را با چوب صندل، سدر یا رزین کهربایی لابدانوم تثبیت کنید.',
      };
    case 'low-heart':
      return {
        title: 'پل میانی کم‌حجم',
        detail: `نت‌های میانی در سطح ${n(p.heart)}٪ قرار دارند که گذار میان آغاز و پایه را تندتر می‌کند.`,
        suggestion: 'رز دمشقی، هل سبز، اسطوخودوس یا کره زنبق را برای ایجاد قلبی منسجم اضافه کنید.',
      };
    case 'low-base':
      return {
        title: 'تکیه‌گاه ساختاری سبک',
        detail: `نت‌های پایه تنها ${n(p.base)}٪ ترکیب را می‌سازند و ته‌بویی سبک و زودگذر ایجاد می‌کنند.`,
        suggestion: 'بنیان عطر را با مشک سفید، چوب صندل، خس‌خس یا دانه تونکا عمیق‌تر کنید.',
      };
    case 'heavy-base':
      return {
        title: 'غلبه‌ سنگین رزین و پایه',
        detail: `نت‌های پایه با ${n(p.base)}٪ غلبه دارند و پروفایلی متراکم و کم‌نوسان می‌سازند.`,
        suggestion: 'با افزودن ترنج کالابریا، گریپ‌فروت یا توت ارس کوهستانی به این سنگینی روشنایی ببخشید.',
      };
    case 'over-warm':
      return {
        title: 'کنتراست طراوت پایین',
        detail: `شاخص گرمی ${n(f.warmth)} از ۱۰۰ است در حالی که شادابی در سطح ${n(f.freshness)} از ۱۰۰ قرار دارد.`,
        suggestion: 'مقداری اندک پوست مرکبات یا هل سبز، کنتراستی درخشان و متعادل ایجاد می‌کند.',
      };
    case 'high-sweetness':
      return {
        title: 'شیرینی غنی و گورماند',
        detail: `شیرینی برابر با ${n(f.sweetness)} از ۱۰۰ است و تضاد چوبی یا معدنی خشک آن محدود مانده است.`,
        suggestion: 'شیرینی را با چوب سدر اطلس، خس‌خس هائیتی یا نمک دریایی اطلس متعادل کنید.',
      };
    case 'single-note':
      return {
        title: 'مطالعه تک‌نت (سولیفلور)',
        detail: 'در حال حاضر تنها یک ماده معطر در ظرف ترکیب فعال است.',
        suggestion: 'برای ساخت یک هرم سه‌لایه کلاسیک، دست‌کم با دو لایه مکمل دیگر ترکیب کنید.',
      };
    case 'single-tier':
      return {
        title: 'تمرکز بر یک لایه هرم',
        detail: 'تمام مواد انتخاب‌شده در یک لایه قرار دارند و تضاد ساختاری سایر لایه‌ها در فرمول دیده نمی‌شود.',
        suggestion: 'برای شکل‌گیری تحول تدریجی رایحه، نت‌هایی از لایه‌های مکمل اضافه کنید.',
      };
    case 'well-proportioned':
      return {
        title: 'معماری سه‌لایه متوازن',
        detail: `توزیع متعادل ${n(p.top)}٪ آغازین / ${n(p.heart)}٪ میانی / ${n(p.base)}٪ پایه همراه با تضاد مکمل.`,
        suggestion: 'ترکیب شما به‌خوبی کالیبره شده و آماده تقطیر یا تنظیم‌های ظریف نهایی است.',
      };
    default:
      return { title: diag.title, detail: diag.detail, suggestion: diag.suggestion };
  }
}

export function getLocalizedBalanceSummary(locale: Locale, balance: BalanceReport): string {
  if (locale === 'en') return balance.summary;
  const n = (v: number) => formatLocaleNumber(locale, v);
  const p = balance.pyramid;
  if (balance.totalDrops === 0) {
    return 'ظرف ترکیب خالی است. برای بررسی تعادل هرم، قطره‌هایی از نت‌های آغازین، میانی و پایه اضافه کنید.';
  }
  const famLabel = balance.dominantFamily
    ? getLocalizedFamily(locale, balance.dominantFamily)
    : 'چندوجهی';
  if (balance.overallStatus === 'balanced') {
    return `ترکیب ${famLabel} متعادل و خوش‌ساخت (هرم ${n(p.top)}/${n(p.heart)}/${n(p.base)}).`;
  }
  if (balance.overallStatus === 'advisory') {
    return `ترکیب ${famLabel} بیانگر با ظرفیت تنظیم ظریف میان لایه‌ها.`;
  }
  return `نسبت هرم ${n(p.top)}/${n(p.heart)}/${n(p.base)} به‌شدت نامتوازن است — راهنمای تعادل زیر را ببینید.`;
}

export function getLocalizedScentProfile(
  locale: Locale,
  profile: ScentProfile
): { label: string; summary: string } {
  if (locale === 'en') {
    return { label: profile.label, summary: profile.summary };
  }
  const dict = getDictionary(locale);
  const tempLabel =
    profile.temperaturePreference === 'fresh'
      ? 'درخشان و خنک'
      : profile.temperaturePreference === 'warm'
      ? 'گرم و کهربایی'
      : 'متعادل';
  const topFamilies = profile.preferredFamilies.slice(0, 2).map((f) => getLocalizedFamily(locale, f));
  const famText = topFamilies.length > 0 ? topFamilies.join(' / ') : 'چندوجهی';
  const occasionLabel =
    dict.discovery.occasionOptions[profile.occasion]?.label ??
    (profile.mood ? dict.discovery.moodOptions[profile.mood]?.label : undefined) ??
    profile.occasion;
  const atmosphereLabel =
    dict.discovery.atmosphereOptions[profile.atmosphere]?.label ?? profile.atmosphere;
  const intensityLabel = dict.discovery.intensityOptions[profile.intensityPreference];

  return {
    label: `${tempLabel} · ${famText}`,
    summary: `طراحی‌شده برای موقعیت «${occasionLabel}» با اتمسفر «${atmosphereLabel}» و حضور ${intensityLabel} در محور ${famText}.`,
  };
}

export function getLocalizedMatchExplanation(locale: Locale, match: MatchResult): string {
  if (locale === 'en') return match.explanation;
  const details = match.matchedDetails ?? [];
  const exactCount = details.filter((d) => d.matchType === 'exact').length;
  const relatedCount = details.filter((d) => d.matchType === 'related').length;
  const alignedCount = details.filter((d) => d.tierAligned).length;
  const shareSum = Math.round(details.reduce((s, d) => s + d.userShare, 0));
  const n = (v: number) => formatLocaleNumber(locale, v);

  if (exactCount > 0) {
    return `${n(exactCount)} نت استاندارد دقیقاً تطبیق یافت${
      match.perfume.pyramidComplete && alignedCount > 0
        ? ` (${n(alignedCount)} نت در لایه هم‌تراز هرم)`
        : ''
    }؛ هم‌سویی وزنی ترکیب ${n(shareSum)}٪.`;
  }
  if (relatedCount > 0) {
    return `پیوند از طریق ${n(relatedCount)} خانواده ماده معطر خویشاوند و آکوردهای مشترک (${
      match.sharedAccords.slice(0, 2).map((a) => getLocalizedAccord(locale, a)).join(' / ') || 'نزدیکی وجوه'
    }).`;
  }
  return `شباهت اکتشافی عمدتاً بر پایه نزدیکی شاخص‌های کاراکتر (${
    match.sharedAccords.slice(0, 2).map((a) => getLocalizedAccord(locale, a)).join(' / ') ||
    match.perfume.family
  }).`;
}

export function getLocalizedMatchDifferences(
  locale: Locale,
  match: MatchResult,
  _selection?: BlendSelection
): string[] {
  if (locale === 'en') return match.keyDifferences;
  return match.keyDifferences.map((diff) => {
    if (diff.startsWith('Reference includes ') && diff.endsWith(' absent in your blend')) {
      const notesStr = diff
        .replace('Reference includes ', '')
        .replace(' absent in your blend', '');
      return `عطر مرجع شامل ${notesStr} است که در ترکیب شما وجود ندارد`;
    }
    if (diff.startsWith('Your formula introduces ')) {
      const notesStr = diff.replace('Your formula introduces ', '');
      const localized = notesStr
        .split(' & ')
        .map((n) => getLocalizedNoteNameByIdOrName('fa', n))
        .join(' و ');
      return `فرمول شما شامل ${localized} است`;
    }
    if (diff.startsWith('Reference catalog entry lists flat notes only')) {
      return 'رکورد کاتالوگ مرجع فقط فهرست نت دارد (ساختار هرم ثبت نشده است)';
    }
    if (diff.startsWith('Single-tier user formula concentrates 100%')) {
      return 'فرمول شما ۱۰۰٪ بر یک لایه متمرکز است در حالی که عطر مرجع هرم سه‌لایه کامل دارد';
    }
    if (diff.includes('Closely aligned')) {
      return 'تطبیق نزدیک در مواد تشکیل‌دهنده و نسبت‌های هرم بویایی';
    }
    return diff;
  });
}

export function getLocalizedDeterministicCritique(
  locale: Locale,
  fragranceName: string,
  entries: NormalizedNoteEntry[],
  balance: BalanceReport,
  topMatch: MatchResult | null
): string {
  if (locale === 'en') {
    const topNotes = entries.filter((e) => e.note.layer === 'top').map((e) => e.note.name);
    const heartNotes = entries.filter((e) => e.note.layer === 'heart').map((e) => e.note.name);
    const baseNotes = entries.filter((e) => e.note.layer === 'base').map((e) => e.note.name);

    const openingClause =
      topNotes.length > 0
        ? `opens with ${topNotes.slice(0, 2).join(' and ')} (${balance.pyramid.top}% top share)`
        : `bypasses a volatile citrus opening in favor of immediate heart density`;
    const heartClause =
      heartNotes.length > 0
        ? `transitions through a ${heartNotes.slice(0, 2).join(' and ')} core (${balance.pyramid.heart}% heart share)`
        : `bridges quickly toward its drydown without a dedicated mid-palate anchor`;
    const baseClause =
      baseNotes.length > 0
        ? `settles onto ${baseNotes.slice(0, 2).join(' and ')} (${balance.pyramid.base}% base share)`
        : `remains intentionally light without a heavy resinous base`;
    const accordText =
      balance.dominantAccords.length > 0
        ? balance.dominantAccords
            .slice(0, 2)
            .map((a) => a.accord.toLowerCase())
            .join(' and ')
        : 'nuanced';
    const matchSentence = topMatch
      ? `Within our internal algorithmic catalog, this structure shares ${topMatch.similarityScore}% profile proximity with ${topMatch.perfume.name} (${topMatch.perfume.house})${
          topMatch.sharedNotes.length > 0
            ? `, anchored by shared ${topMatch.sharedNotes.slice(0, 2).join(' and ')}.`
            : '.'
        }`
      : '';
    return `${fragranceName || 'This composition'} ${openingClause}, ${heartClause}, and ${baseClause}. Driven by ${accordText} facets, its balance reads ${balance.overallStatus === 'balanced' ? 'composed and structurally poised' : 'characterful with clear directional emphasis'}. ${matchSentence}`.trim();
  }

  const n = (v: number) => formatLocaleNumber('fa', v);
  const topNotes = entries
    .filter((e) => e.note.layer === 'top')
    .map((e) => getLocalizedNoteNameByIdOrName('fa', e.note.id));
  const heartNotes = entries
    .filter((e) => e.note.layer === 'heart')
    .map((e) => getLocalizedNoteNameByIdOrName('fa', e.note.id));
  const baseNotes = entries
    .filter((e) => e.note.layer === 'base')
    .map((e) => getLocalizedNoteNameByIdOrName('fa', e.note.id));

  const openingClause =
    topNotes.length > 0
      ? `با ${topNotes.slice(0, 2).join(' و ')} (${n(balance.pyramid.top)}٪ سهم آغازین) گشوده می‌شود`
      : `از شروع مرکباتی فرّار عبور کرده و مستقیماً به تراکم قلب رایحه می‌رسد`;
  const heartClause =
    heartNotes.length > 0
      ? `از میان هسته‌ای با محوریت ${heartNotes.slice(0, 2).join(' و ')} (${n(balance.pyramid.heart)}٪ سهم میانی) عبور می‌کند`
      : `بدون لنگر میانی مجزا، به‌سرعت به سمت لایه خشک‌شدن حرکت می‌کند`;
  const baseClause =
    baseNotes.length > 0
      ? `و بر بستر ${baseNotes.slice(0, 2).join(' و ')} (${n(balance.pyramid.base)}٪ سهم پایه) آرام می‌گیرد`
      : `و به‌شکل آگاهانه بدون پایه رزینی سنگین، سبک باقی می‌ماند`;
  const accordText =
    balance.dominantAccords.length > 0
      ? balance.dominantAccords
          .slice(0, 2)
          .map((a) => getLocalizedAccord('fa', a.accord))
          .join(' و ')
      : 'ظریف';
  const matchSentence = topMatch
    ? `در کاتالوگ الگوریتمی داخلی ما، این ساختار ${n(topMatch.similarityScore)}٪ نزدیکی پروفایل با ${topMatch.perfume.name} (${topMatch.perfume.house}) دارد${
        topMatch.sharedNotes.length > 0
          ? ` که بر پایه اشتراک ${topMatch.sharedNotes
              .slice(0, 2)
              .map((sn) => getLocalizedNoteNameByIdOrName('fa', sn))
              .join(' و ')} شکل گرفته است.`
          : '.'
      }`
    : '';
  const balanceTone =
    balance.overallStatus === 'balanced'
      ? 'متوازن و از نظر ساختاری سنجیده'
      : 'پُرشخصیت و دارای تأکید جهت‌دار مشخص';

  return `${fragranceName || 'این ترکیب'} ${openingClause}، ${heartClause} ${baseClause}. این فرمول با محوریت وجوه ${accordText}، تعادلی ${balanceTone} از خود نشان می‌دهد. ${matchSentence}`.trim();
}

export function getLocalizedCompositionTitle(
  locale: Locale,
  entries: NormalizedNoteEntry[],
  balance: BalanceReport
): string {
  if (locale === 'en') {
    return generateCompositionTitle(entries, balance);
  }
  if (entries.length === 0) return 'ترکیب آتلیه';

  const ranked = [...entries].sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    return b.note.intensity - a.note.intensity;
  });

  const lead = getLocalizedNoteNameByIdOrName('fa', ranked[0].note.id);
  const second = ranked[1] ? getLocalizedNoteNameByIdOrName('fa', ranked[1].note.id) : null;
  const { pyramid, facets, dominantFamily } = balance;

  let motif = 'آکورد';
  if (pyramid.top >= 55 && facets.freshness >= 70) {
    motif = 'کُلن آفتابی';
  } else if (facets.smokiness >= 48) {
    motif = facets.warmth >= 68 ? 'رزرو اخگر و دود' : 'نگارش ابسیدین';
  } else if (facets.floralcy >= 64) {
    motif = facets.freshness >= 45 ? 'شکوفه درخشان' : 'الکسیر مخملی';
  } else if (facets.warmth >= 72 && facets.sweetness >= 60) {
    motif = 'طلایی مخمل';
  } else if (facets.dryness >= 72) {
    motif = 'سیلوئت خشک';
  } else if (facets.freshness >= 64) {
    motif = 'نسیم شفاف';
  } else if (pyramid.base >= 52) {
    motif = 'عصاره عمیق';
  } else if (dominantFamily === 'Aromatic & Herbal') {
    motif = 'فوژر گیاهی';
  } else if (dominantFamily === 'Spicy') {
    motif = 'مطالعه ادویه‌ای';
  }

  if (second && ranked[0].percentage < 46 && ranked[1].percentage >= 18) {
    return `${motif} ${lead} و ${second}`;
  }
  return `${motif} ${lead}`;
}

export function getLocalizedEvaluationLabel(locale: Locale, label: EvaluationLabel): string {
  return getDictionary(locale).evaluationPage.labels[label] ?? label;
}

export function getLocalizedContextLevel(
  locale: Locale,
  level: ContextCompatibilityLevel
): string {
  return getDictionary(locale).reveal.contextLevels[level] ?? level;
}

export function getLocalizedEvaluationReport(
  locale: Locale,
  report: FormulationEvaluationReport
): {
  overallSummary: string;
  archetypeLabel: string;
  archetypeNote: string;
  structuralExplanation: string;
  harmonyExplanation: string;
  performanceExplanation: string;
  structuralMethodology: string;
  harmonyMethodology: string;
  performanceMethodology: string;
  concentrationNote: string;
  personalSummary: string;
  personalIndependenceNote: string;
  limitations: string[];
} {
  if (locale === 'en') {
    const archetypeTitles: Record<FormulationEvaluationReport['artisticIntentionality']['archetype'], string> = {
      'classic-three-tier': 'Classic 3-Tier Pyramid',
      'soliflore-study': 'Soliflore Study',
      'minimalist-monolith': 'Minimalist Palette',
      'avant-garde-contrast': 'Avant-Garde Contrast',
      'unfinished-sketch': 'Directional Single-Tier Sketch',
    };
    return {
      overallSummary: report.overallSummary,
      archetypeLabel: archetypeTitles[report.artisticIntentionality.archetype],
      archetypeNote: report.artisticIntentionality.note,
      structuralExplanation: report.structuralQuality.explanation,
      harmonyExplanation: report.olfactoryHarmony.explanation,
      performanceExplanation: report.formulationPerformance.explanation,
      structuralMethodology: report.structuralQuality.methodologyNote,
      harmonyMethodology: report.olfactoryHarmony.methodologyNote,
      performanceMethodology: report.formulationPerformance.methodologyNote,
      concentrationNote: report.formulationPerformance.concentrationAssumptionNote,
      personalSummary: report.personalPreference.summary,
      personalIndependenceNote: report.personalPreference.independenceNote,
      limitations: report.specialistAnalysis.limitations,
    };
  }

  const n = (v: number) => formatLocaleNumber('fa', v);
  const archetypeTitlesFa: Record<FormulationEvaluationReport['artisticIntentionality']['archetype'], string> = {
    'classic-three-tier': 'هرم سه‌لایه کلاسیک',
    'soliflore-study': 'مطالعه تک‌نت (سولیفلور)',
    'minimalist-monolith': 'پالت مینیمالیستی متمرکز',
    'avant-garde-contrast': 'کنتراست آوانگارد',
    'unfinished-sketch': 'طرح اولیه تک‌لایه',
  };
  const archetypeNotesFa: Record<FormulationEvaluationReport['artisticIntentionality']['archetype'], string> = {
    'classic-three-tier': 'هرم کلاسیک سه‌لایه با سیر تکامل آغازین، میانی و پایه.',
    'soliflore-study': 'مطالعه تک‌ماده‌ای سولیفلور — بر اساس شفافیت ارزیابی می‌شود و به دلیل تک‌نت بودن جریمه نمی‌شود.',
    'minimalist-monolith': 'ترکیب مینیمالیستی متمرکز با پالت محدود در چند لایه.',
    'avant-garde-contrast': 'تنش آگاهانه و پرکنتراست میان طراوت معدنی/مرکباتی و دود، چوب خشک یا گلبرگ‌های متراکم.',
    'unfinished-sketch': 'تمرکز تک‌لایه — به‌عنوان اتود جهت‌دار قابل قبول است اما تحول عمودی هرم را ندارد.',
  };

  const avg = Math.round(
    (report.structuralQuality.score +
      report.olfactoryHarmony.score +
      report.formulationPerformance.score) /
      3
  );
  const overallSummary = report.isEmpty
    ? 'برای دریافت ارزیابی فنی کامل، مواد معطر را در آزمایشگاه به ظرف اضافه کنید.'
    : avg >= 78
    ? `فرمولاسیون دقیق و خوش‌ساخت (${n(report.structuralQuality.score)} ساختار · ${n(report.olfactoryHarmony.score)} هماهنگی · ${n(report.formulationPerformance.score)} عملکرد).`
    : avg >= 60
    ? 'فرمولی توانمند با نقاط قوت مشخص و فرصت‌های هدفمند برای پالایش دقیق‌تر.'
    : 'ترکیب در مرحله اولیه یا با تمرکز شدید یک‌طرفه که با لایه‌بندی متوازن‌تر تقویت می‌شود.';

  const personalSummary =
    report.personalPreference.alignmentTier === 'no-profile'
      ? 'بخش کشف هویت بویایی را تکمیل کنید تا این فرمول با موقعیت، اتمسفر و سلیقه شخصی شما سنجیده شود.'
      : report.personalPreference.alignmentTier === 'high-fit'
      ? `انطباق بالای سلیقه شخصی (${n(report.personalPreference.fitScore ?? 0)}٪): هم‌راستا با پالت، گرما و موقعیت انتخابی شما.`
      : report.personalPreference.alignmentTier === 'moderate-fit'
      ? `انطباق متوسط سلیقه شخصی (${n(report.personalPreference.fitScore ?? 0)}٪): در کنار اشتراک با پروفایل شما، مسیرهای تازه‌ای را کاوش می‌کند.`
      : `فاصله از سلیقه شخصی (${n(report.personalPreference.fitScore ?? 0)}٪): از نظر فنی مستقل است اما با پروفایل فعلی کشف بویایی فاصله دارد.`;

  return {
    overallSummary,
    archetypeLabel: archetypeTitlesFa[report.artisticIntentionality.archetype],
    archetypeNote: archetypeNotesFa[report.artisticIntentionality.archetype],
    structuralExplanation: report.isEmpty
      ? 'هیچ ماده‌ای برای سنجش توزیع هرم یا پایداری پایه در ظرف نیست.'
      : `کیفیت ساختاری ${n(report.structuralQuality.score)} از ۱۰۰ بر اساس پوشش لایه‌ها و لنگر پایه محاسبه شد.`,
    harmonyExplanation: report.isEmpty
      ? 'آکوردی برای تحلیل پیوستگی یا تضاد وجوه بویایی وجود ندارد.'
      : `هماهنگی بویایی ${n(report.olfactoryHarmony.score)} از ۱۰۰ بر پایه توازن شدت مواد و پیوستگی آکوردها.`,
    performanceExplanation: report.isEmpty
      ? 'شاخص‌های فرّاریت، پایداری و شدت بو نیازمند دست‌کم یک قطره فعال هستند.'
      : `فرّاریت وزنی ${n(report.formulationPerformance.volatilityIndex)} از ۱۰۰، پایداری پایه ${n(report.formulationPerformance.longevityProxy)} از ۱۰۰ و شدت ذاتی ${n(report.formulationPerformance.odorIntensityIndex)} از ۱۰۰.`,
    structuralMethodology:
      'توزیع عمودی هرم، گرادیان فرّاریت در آغازین/میانی/پایه، سهم تثبیت‌کننده و تمرکز پالت را بدون جریمه مطالعات مینیمالیستی می‌سنجد.',
    harmonyMethodology:
      'پیوستگی آکوردها، ریسک غلبه ماده پُرقدرت (سهم × شدت)، تعادل گرما/شیرینی و وضوح نت‌های ظریف را ارزیابی می‌کند.',
    performanceMethodology:
      'سرعت تبخیر آغازین (فرّاریت)، شاخص ماندگاری پایه (پایداری) و شدت ذاتی رایحه را صراحتاً از هم جدا می‌کند.',
    concentrationNote:
      'فقط بر اساس نسبت‌های نسبی کنسانتره محاسبه شده است؛ ساعت ماندگاری واقعی به درصد رقیق‌سازی نهایی (EdT/EdP/Extrait)، حلال، محدودیت‌های IFRA و شیمی پوست بستگی دارد.',
    personalSummary,
    personalIndependenceNote:
      'امتیاز تناسب سلیقه شخصی هرگز امتیازهای فنی ساختار، هماهنگی یا عملکرد را افزایش یا کاهش نمی‌دهد.',
    limitations: [
      'سهم‌های قطره مجازی نسبت کنسانتره را مدل می‌کنند، نه درصد الکل یا غلظت اسپری نهایی.',
      'فشار بخار واقعی، سقف آلرژن‌های IFRA و اکسیداسیون عمل‌آوری خارج از این مدل مجازی هستند.',
    ],
  };
}

export function getLocalizedPassportAnalytics(
  locale: Locale,
  analytics: PassportAnalytics
): { signatureHeadline: string; stylisticInterpretation: string } {
  if (locale === 'en') {
    return {
      signatureHeadline: analytics.signatureHeadline,
      stylisticInterpretation: analytics.stylisticInterpretation,
    };
  }
  const headlinesFa: Record<StylisticArchetypeId, string> = {
    'smoked-avant-garde': 'آوانگارد معدنی و دودی',
    'chiaroscuro-resin': 'کنتراست رزین و چوب شبانه',
    'velvet-floral': 'معماری گلی مخملی',
    'luminous-colonnade': 'ایوان مرکباتی-گیاهی درخشان',
    'minimalist-equilibrium': 'تعادل معماری و پوستی',
  };
  const interpretationsFa: Record<StylisticArchetypeId, string> = {
    'smoked-avant-garde':
      'گرایش به سایه‌های تراش‌خورده، چوب‌های دودی و تضادهای گیاهی ترد با فاصله‌گیری آگاهانه از شیرینی متداول.',
    'chiaroscuro-resin':
      'تمایل به درخشش کهربا، گرمای ادویه‌ای و چوب‌های کم‌فرّار برای بافت شبانه و خشک‌شدن عمیق.',
    'velvet-floral':
      'محوریت گلبرگ‌های مخملی در چارچوب ساختار پودری یا چوبی، با پیوند میان وقار کلاسیک و غنای حسی.',
    'luminous-colonnade':
      'ترجیح مرکبات شفاف مدیترانه‌ای، آروماتیک‌های خنک و وضوح معدنی با شروعی درخشان.',
    'minimalist-equilibrium':
      'توازن ظریف میان وجوه تمیز و ساختار کنترل‌شده با اولویت وقار سنجیده به‌جای نمایش اغراق‌آمیز.',
  };
  return {
    signatureHeadline: headlinesFa[analytics.archetypeId],
    stylisticInterpretation: interpretationsFa[analytics.archetypeId],
  };
}

