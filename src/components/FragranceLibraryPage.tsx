import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  FlaskConical,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { getLocalizedGender } from '../i18n/engineLocalization';
import type {
  LibraryCatalogResponse,
  PerfumeGender,
  ReferencePerfume,
} from '../types/fragrance';
import { PerfumeBottleArtwork } from './PerfumeBottleArtwork';

interface FragranceLibraryPageProps {
  selectedPerfumeId: string | null;
  onSelectPerfumeId: (id: string | null) => void;
  onOpenInAtelier: (perfume: ReferencePerfume) => void;
}

const GENDER_OPTIONS: (PerfumeGender | 'all')[] = [
  'all',
  'masculine',
  'feminine',
  'unisex',
  'unknown',
];

export const FragranceLibraryPage: React.FC<FragranceLibraryPageProps> = ({
  selectedPerfumeId,
  onSelectPerfumeId,
  onOpenInAtelier,
}) => {
  const { locale, dict, t, formatNumber, formatDate, getLayerLabel, getAccordLabel } = useI18n();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [houseFilter, setHouseFilter] = useState('');
  const [familyFilter, setFamilyFilter] = useState('');
  const [noteFilter, setNoteFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState<PerfumeGender | 'all'>('all');
  const [page, setPage] = useState(1);

  const [catalogData, setCatalogData] = useState<LibraryCatalogResponse | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [detailPerfume, setDetailPerfume] = useState<ReferencePerfume | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchLibraryList = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '18',
      });
      if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
      if (houseFilter) params.set('house', houseFilter);
      if (familyFilter) params.set('family', familyFilter);
      if (noteFilter) params.set('note', noteFilter);
      if (genderFilter !== 'all') params.set('gender', genderFilter);

      const res = await fetch(`/api/library/perfumes?${params.toString()}`);
      if (!res.ok) throw new Error(dict.fragranceLibrary.loadError);
      const data = (await res.json()) as LibraryCatalogResponse;
      setCatalogData(data);
    } catch (err) {
      setListError(err instanceof Error ? err.message : dict.fragranceLibrary.loadError);
    } finally {
      setIsLoadingList(false);
    }
  }, [page, debouncedQ, houseFilter, familyFilter, noteFilter, genderFilter, dict.fragranceLibrary.loadError]);

  useEffect(() => {
    void fetchLibraryList();
  }, [fetchLibraryList]);

  useEffect(() => {
    if (!selectedPerfumeId) {
      setDetailPerfume(null);
      setDetailError(null);
      return;
    }

    let cancelled = false;
    setIsLoadingDetail(true);
    setDetailError(null);

    fetch(`/api/library/perfumes/${encodeURIComponent(selectedPerfumeId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(dict.fragranceLibrary.loadError);
        const json = (await res.json()) as { perfume: ReferencePerfume };
        if (!cancelled) {
          setDetailPerfume(json.perfume);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : dict.fragranceLibrary.loadError);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPerfumeId, dict.fragranceLibrary.loadError]);

  const clearAllFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setHouseFilter('');
    setFamilyFilter('');
    setNoteFilter('');
    setGenderFilter('all');
    setPage(1);
  };

  if (selectedPerfumeId) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-6">
        <button
          type="button"
          onClick={() => onSelectPerfumeId(null)}
          data-testid="library-back-btn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--vpl-border-strong)] text-sm font-medium text-[var(--vpl-text-secondary)] hover:border-[var(--vpl-accent)] hover:text-[var(--vpl-text)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{dict.fragranceLibrary.backToLibrary}</span>
        </button>

        {isLoadingDetail ? (
          <div className="p-10 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] text-center text-sm text-[var(--vpl-text-muted)]">
            {dict.fragranceLibrary.loading}
          </div>
        ) : detailError || !detailPerfume ? (
          <div className="p-8 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-danger-border)] text-center text-sm text-[var(--vpl-danger-text)]">
            {detailError || dict.fragranceLibrary.loadError}
          </div>
        ) : (
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            data-testid={`library-detail-${detailPerfume.id}`}
          >
            {/* Bottle Artwork Column */}
            <div className="lg:col-span-4 flex flex-col items-center lg:sticky lg:top-24 space-y-4">
              <PerfumeBottleArtwork
                imageMeta={detailPerfume.imageMeta}
                perfumeName={detailPerfume.name}
                houseName={detailPerfume.house}
                size="lg"
                verifiedLabel={dict.fragranceLibrary.verifiedBottleBadge}
                illustrationLabel={dict.fragranceLibrary.atelierIllustrationBadge}
                showProvenanceBadge
              />

              <button
                type="button"
                onClick={() => onOpenInAtelier(detailPerfume)}
                data-testid="library-detail-open-atelier"
                className="w-full max-w-[260px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--vpl-accent)] text-[var(--vpl-accent-text-on-fill)] text-sm font-semibold hover:bg-[var(--vpl-accent-hover)] transition-colors cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
                <span>{dict.fragranceLibrary.openInAtelier}</span>
              </button>

              <p className="text-[11px] text-[var(--vpl-text-muted)] max-w-[260px] leading-relaxed text-center">
                {dict.fragranceLibrary.remixDisclaimer}
              </p>
            </div>

            {/* Detailed Reference Metadata Column */}
            <div className="lg:col-span-8 space-y-6">
              <section className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border-gold-soft)] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--vpl-accent)]">
                      <span dir="ltr">{detailPerfume.house}</span>
                      {detailPerfume.concentration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="capitalize">
                            {detailPerfume.concentration.replace(/-/g, ' ')}
                          </span>
                        </>
                      )}
                      {detailPerfume.releaseYear && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatNumber(detailPerfume.releaseYear, { useGrouping: false })}
                          </span>
                        </>
                      )}
                    </div>
                    <h1 dir="ltr" className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--vpl-text)] mt-1 text-start">
                      {detailPerfume.name}
                    </h1>
                  </div>

                  <span className="px-2.5 py-1 rounded-md bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-strong)] text-xs font-mono text-[var(--vpl-text-secondary)]">
                    {getLocalizedGender(locale, detailPerfume.gender)}
                  </span>
                </div>

                <p dir="ltr" className="text-sm text-[var(--vpl-text-body)] leading-relaxed text-start">
                  {detailPerfume.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--vpl-border-subtle)] text-xs">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--vpl-text-muted)]">
                      {dict.admin.colFamily}
                    </div>
                    <div dir="ltr" className="text-[var(--vpl-text)] font-medium mt-0.5 text-start">
                      {detailPerfume.family}
                      {detailPerfume.secondaryFamily ? ` · ${detailPerfume.secondaryFamily}` : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--vpl-text-muted)] flex items-center gap-1">
                      <User className="w-3 h-3" aria-hidden="true" />
                      <span>{dict.reveal.perfumersLabel}</span>
                    </div>
                    <div dir="ltr" className="text-[var(--vpl-text)] font-medium mt-0.5 text-start">
                      {detailPerfume.perfumers.length > 0
                        ? detailPerfume.perfumers.join(', ')
                        : dict.reveal.noneLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--vpl-text-muted)]">
                      {dict.admin.colCompleteness}
                    </div>
                    <div className="text-[var(--vpl-text)] font-medium mt-0.5">
                      {dict.reveal.completeness[detailPerfume.completeness]}
                    </div>
                  </div>
                </div>
              </section>

              {/* Documented Timing, Seasons & Accords */}
              <section className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-[var(--vpl-accent)] mb-2">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.fragranceLibrary.timesOfDayTitle}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(detailPerfume.timesOfDay ?? []).length > 0 ? (
                        detailPerfume.timesOfDay!.map((tod) => {
                          const todKey = tod.toLowerCase();
                          return (
                            <span
                              key={tod}
                              className="px-2.5 py-1 rounded-md bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border)] text-xs text-[var(--vpl-text)]"
                            >
                              {dict.fragranceLibrary.timeLabels[todKey] ??
                                dict.fragranceLibrary.timeLabels[tod] ??
                                tod}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-xs text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-[var(--vpl-accent)] mb-2">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.fragranceLibrary.seasonsTitle}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {detailPerfume.seasons.length > 0 ? (
                        detailPerfume.seasons.map((season) => {
                          const capSeason =
                            season.charAt(0).toUpperCase() + season.slice(1).toLowerCase();
                          return (
                            <span
                              key={season}
                              className="px-2.5 py-1 rounded-md bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border)] text-xs text-[var(--vpl-text)]"
                            >
                              {dict.fragranceLibrary.seasonLabels[capSeason] ??
                                dict.fragranceLibrary.seasonLabels[season] ??
                                capSeason}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-xs text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--vpl-border-subtle)]">
                  <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-[var(--vpl-accent)] mb-2.5">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.fragranceLibrary.accordsTitle}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detailPerfume.accords.map((acc) => (
                      <span
                        key={acc}
                        className="px-2.5 py-1 rounded-md bg-[var(--vpl-accent-soft)] border border-[var(--vpl-border-gold-soft)] text-xs text-[var(--vpl-text)]"
                      >
                        {getAccordLabel(acc)}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              {/* Documented Pyramid or Flat Notes */}
              <section className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-4">
                <h2 className="font-serif text-xl font-semibold text-[var(--vpl-text)]">
                  {detailPerfume.pyramidComplete ||
                  detailPerfume.topNoteNames.length > 0 ||
                  detailPerfume.heartNoteNames.length > 0 ||
                  detailPerfume.baseNoteNames.length > 0
                    ? dict.fragranceLibrary.pyramidTitle
                    : dict.fragranceLibrary.flatNotesTitle}
                </h2>

                {detailPerfume.topNoteNames.length > 0 ||
                detailPerfume.heartNoteNames.length > 0 ||
                detailPerfume.baseNoteNames.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        ['top', detailPerfume.topNoteNames],
                        ['heart', detailPerfume.heartNoteNames],
                        ['base', detailPerfume.baseNoteNames],
                      ] as const
                    ).map(([layer, list]) => (
                      <div
                        key={layer}
                        className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)]"
                      >
                        <div className="text-[11px] font-mono uppercase text-[var(--vpl-accent)] mb-1.5">
                          {getLayerLabel(layer)}
                        </div>
                        <div dir="ltr" className="text-xs text-[var(--vpl-text-secondary)] leading-relaxed text-start">
                          {list.length > 0 ? list.join(', ') : dict.reveal.noneLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] space-y-1.5">
                    <p className="text-xs text-[var(--vpl-warning)]">
                      {dict.reveal.flatNotesOnlyNotice}
                    </p>
                    <p dir="ltr" className="text-xs text-[var(--vpl-text-secondary)] leading-relaxed text-start">
                      {detailPerfume.allNoteNames.join(', ')}
                    </p>
                  </div>
                )}
              </section>

              {/* House Metadata & Provenance */}
              <section className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-4">
                {detailPerfume.houseMeta && (
                  <div className="space-y-2 pb-4 border-b border-[var(--vpl-border-subtle)]">
                    <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-[var(--vpl-accent)]">
                      <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.fragranceLibrary.houseInfoTitle}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-[var(--vpl-text-muted)]">{dict.fragranceLibrary.houseCountry}: </span>
                        <span dir="ltr" className="text-[var(--vpl-text)] font-medium">
                          {detailPerfume.houseMeta.country || dict.reveal.noneLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--vpl-text-muted)]">{dict.fragranceLibrary.houseFounded}: </span>
                        <span className="text-[var(--vpl-text)] font-mono tabular-nums">
                          {detailPerfume.houseMeta.founded
                            ? formatNumber(detailPerfume.houseMeta.founded, { useGrouping: false })
                            : dict.reveal.noneLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--vpl-text-muted)]">{dict.fragranceLibrary.houseType}: </span>
                        <span dir="ltr" className="text-[var(--vpl-text)] capitalize">
                          {detailPerfume.houseMeta.type || dict.reveal.noneLabel}
                        </span>
                      </div>
                    </div>
                    {detailPerfume.houseMeta.portrait && (
                      <p dir="ltr" className="text-xs text-[var(--vpl-text-body)] leading-relaxed text-start pt-1">
                        {detailPerfume.houseMeta.portrait}
                      </p>
                    )}
                  </div>
                )}

                {detailPerfume.provenance && (
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--vpl-text-muted)]">
                    <div>
                      <span className="font-mono uppercase text-[10px] block text-[var(--vpl-accent)]">
                        {dict.fragranceLibrary.provenanceTitle}
                      </span>
                      <span>
                        {t('reveal.sourceLabel', {
                          provider: detailPerfume.provenance.provider,
                          license: detailPerfume.provenance.license,
                        })}{' '}
                        ·{' '}
                        {formatDate(detailPerfume.provenance.verifiedAt, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <a
                      href={detailPerfume.provenance.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[var(--vpl-accent)] hover:underline font-medium"
                    >
                      <span>{dict.fragranceLibrary.openSourceRecord}</span>
                      <ExternalLink className="w-3.5 h-3.5 rtl:-scale-x-100" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    );
  }

  const totalPages = catalogData
    ? Math.max(1, Math.ceil(catalogData.totalFiltered / catalogData.limit))
    : 1;

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[var(--vpl-border)]">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--vpl-accent)]">
          {dict.fragranceLibrary.eyebrow}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--vpl-text)] mt-1">
          {dict.fragranceLibrary.title}
        </h1>
        <p className="text-sm text-[var(--vpl-text-body)] mt-2 max-w-[74ch]">
          {t('fragranceLibrary.subtitle', {
            total: formatNumber(catalogData?.totalCatalog ?? 1479),
          })}
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <section className="p-4 sm:p-5 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <label htmlFor="lib-search-input" className="sr-only">
              {dict.fragranceLibrary.searchAria}
            </label>
            <Search
              className="w-4 h-4 text-[var(--vpl-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="lib-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={dict.fragranceLibrary.searchPlaceholder}
              className="w-full ps-10 pe-4 py-2.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-strong)] text-sm text-[var(--vpl-text)] placeholder:text-[var(--vpl-text-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--vpl-accent)]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lib-house-filter" className="sr-only">
              {dict.fragranceLibrary.houseFilterAria}
            </label>
            <select
              id="lib-house-filter"
              value={houseFilter}
              onChange={(e) => {
                setHouseFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-strong)] text-sm text-[var(--vpl-text-secondary)] cursor-pointer"
            >
              <option value="">{dict.fragranceLibrary.allHouses}</option>
              {(catalogData?.facets.houses ?? []).map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="lib-family-filter" className="sr-only">
              {dict.fragranceLibrary.familyFilterAria}
            </label>
            <select
              id="lib-family-filter"
              value={familyFilter}
              onChange={(e) => {
                setFamilyFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-strong)] text-sm text-[var(--vpl-text-secondary)] cursor-pointer"
            >
              <option value="">{dict.fragranceLibrary.allFamilies}</option>
              {(catalogData?.facets.families ?? []).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lib-note-filter" className="sr-only">
              {dict.fragranceLibrary.noteFilterAria}
            </label>
            <select
              id="lib-note-filter"
              value={noteFilter}
              onChange={(e) => {
                setNoteFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-strong)] text-sm text-[var(--vpl-text-secondary)] cursor-pointer"
            >
              <option value="">{dict.fragranceLibrary.allNotes}</option>
              {(catalogData?.facets.notes ?? []).map((nOpt) => (
                <option key={nOpt.id} value={nOpt.id}>
                  {nOpt.label} ({formatNumber(nOpt.count)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vpl-border-subtle)] text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {GENDER_OPTIONS.map((gOpt) => (
              <button
                key={gOpt}
                type="button"
                aria-pressed={genderFilter === gOpt}
                onClick={() => {
                  setGenderFilter(gOpt);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                  genderFilter === gOpt
                    ? 'bg-[var(--vpl-accent)] text-[var(--vpl-accent-text-on-fill)] border-[var(--vpl-accent)]'
                    : 'bg-[var(--vpl-bg-inset)] border-[var(--vpl-border)] text-[var(--vpl-text-muted)] hover:text-[var(--vpl-text)]'
                }`}
              >
                {gOpt === 'all' ? dict.reveal.allGenders : getLocalizedGender(locale, gOpt)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {catalogData && (
              <span className="font-mono text-[var(--vpl-text-muted)] tabular-nums">
                {t('fragranceLibrary.resultsCount', {
                  shown: formatNumber(catalogData.items.length),
                  total: formatNumber(catalogData.totalFiltered),
                })}
              </span>
            )}
            {(searchInput || houseFilter || familyFilter || noteFilter || genderFilter !== 'all') && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[var(--vpl-accent)] hover:underline font-medium cursor-pointer"
              >
                {dict.fragranceLibrary.clearFilters}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      {isLoadingList ? (
        <div className="p-12 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] text-center text-sm text-[var(--vpl-text-muted)]">
          {dict.fragranceLibrary.loading}
        </div>
      ) : listError ? (
        <div className="p-8 rounded-xl bg-[var(--vpl-danger-bg)] border border-[var(--vpl-danger-border)] text-center text-sm text-[var(--vpl-danger-text)]">
          {listError}
        </div>
      ) : !catalogData || catalogData.items.length === 0 ? (
        <div className="p-12 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] text-center space-y-2">
          <h2 className="font-serif text-2xl text-[var(--vpl-text)]">
            {dict.fragranceLibrary.emptyTitle}
          </h2>
          <p className="text-sm text-[var(--vpl-text-muted)]">
            {dict.fragranceLibrary.emptyDescription}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {catalogData.items.map((perfume) => (
              <article
                key={perfume.id}
                data-testid={`library-card-${perfume.id}`}
                className="p-5 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] hover:border-[var(--vpl-border-gold)] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <PerfumeBottleArtwork
                    imageMeta={perfume.imageMeta}
                    perfumeName={perfume.name}
                    houseName={perfume.house}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--vpl-accent)]">
                      <span dir="ltr" className="truncate">
                        {perfume.house}
                      </span>
                      {perfume.releaseYear && (
                        <span className="tabular-nums shrink-0 text-[var(--vpl-text-muted)]">
                          {formatNumber(perfume.releaseYear, { useGrouping: false })}
                        </span>
                      )}
                    </div>
                    <h2 dir="ltr" className="font-serif text-xl font-semibold text-[var(--vpl-text)] leading-snug mt-0.5 truncate text-start">
                      <button
                        type="button"
                        onClick={() => onSelectPerfumeId(perfume.id)}
                        className="hover:text-[var(--vpl-accent)] transition-colors cursor-pointer text-start truncate max-w-full"
                      >
                        {perfume.name}
                      </button>
                    </h2>
                    <div className="text-xs text-[var(--vpl-text-muted)] mt-1 flex flex-wrap items-center gap-x-2">
                      <span dir="ltr">{perfume.family}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getLocalizedGender(locale, perfume.gender)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {perfume.accords.slice(0, 3).map((acc) => (
                        <span
                          key={acc}
                          className="px-2 py-0.5 rounded bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] text-[10px] font-mono text-[var(--vpl-text-secondary)]"
                        >
                          {getAccordLabel(acc)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--vpl-border-subtle)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPerfumeId(perfume.id)}
                    data-testid={`library-inspect-${perfume.id}`}
                    className="px-3 py-1.5 rounded-lg border border-[var(--vpl-border-strong)] text-xs font-medium text-[var(--vpl-text)] hover:border-[var(--vpl-accent)] transition-colors cursor-pointer"
                  >
                    {dict.fragranceLibrary.inspectProfile}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInAtelier(perfume)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--vpl-accent-soft)] border border-[var(--vpl-border-gold)] text-xs font-medium text-[var(--vpl-text)] hover:bg-[var(--vpl-accent)] hover:text-[var(--vpl-accent-text-on-fill)] transition-colors cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.fragranceLibrary.openInAtelier}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-lg border border-[var(--vpl-border-strong)] text-xs font-medium text-[var(--vpl-text-secondary)] hover:border-[var(--vpl-accent)] disabled:opacity-40 cursor-pointer"
              >
                {dict.fragranceLibrary.prevPage}
              </button>
              <span className="text-xs font-mono text-[var(--vpl-text-muted)] tabular-nums">
                {t('fragranceLibrary.pageIndicator', {
                  page: formatNumber(page),
                  totalPages: formatNumber(totalPages),
                })}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-lg border border-[var(--vpl-border-strong)] text-xs font-medium text-[var(--vpl-text-secondary)] hover:border-[var(--vpl-accent)] disabled:opacity-40 cursor-pointer"
              >
                {dict.fragranceLibrary.nextPage}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
