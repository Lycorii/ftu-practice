import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  X,
  Scale,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import { ChapterTheory, TheorySection } from '../../types/theory';

interface TheoryViewProps {
  chapters: ChapterTheory[];
  onJumpToChapterPractice?: (chapterId: string) => void;
}

export const TheoryView: React.FC<TheoryViewProps> = ({
  chapters,
  onJumpToChapterPractice,
}) => {
  const [activeChapterId, setActiveChapterId] = useState<string>(
    chapters[0]?.chapterId ?? ''
  );
  const [activeSectionId, setActiveSectionId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedCases, setExpandedCases] = useState<Record<string, boolean>>({});

  const activeChapter = useMemo(
    () =>
      chapters.find((c) => c.chapterId === activeChapterId) ?? chapters[0],
    [chapters, activeChapterId]
  );

  const toggleCase = (caseId: string) => {
    setExpandedCases((prev) => ({
      ...prev,
      [caseId]: !prev[caseId],
    }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections: TheorySection[] = useMemo(() => {
    if (!activeChapter) return [];

    return activeChapter.sections
      .filter(
        (sec) => activeSectionId === 'all' || sec.id === activeSectionId
      )
      .map((sec) => {
        if (!normalizedQuery) return sec;

        const sectionHeaderMatches =
          sec.title.toLowerCase().includes(normalizedQuery) ||
          sec.summary.toLowerCase().includes(normalizedQuery) ||
          (sec.legalBasis ?? []).some((b) =>
            b.toLowerCase().includes(normalizedQuery)
          );

        if (sectionHeaderMatches) return sec;

        const matchingKeyPoints = sec.keyPoints.filter((kp) =>
          kp.toLowerCase().includes(normalizedQuery)
        );
        const matchingComparisons = sec.legalComparisons.filter(
          (comp) =>
            comp.aspect.toLowerCase().includes(normalizedQuery) ||
            comp.cisg.toLowerCase().includes(normalizedQuery) ||
            comp.blds2015.toLowerCase().includes(normalizedQuery) ||
            comp.ltm2005.toLowerCase().includes(normalizedQuery) ||
            (comp.notes ?? '').toLowerCase().includes(normalizedQuery)
        );
        const matchingCases = sec.caseStudies.filter(
          (cs) =>
            cs.title.toLowerCase().includes(normalizedQuery) ||
            cs.scenario.toLowerCase().includes(normalizedQuery) ||
            cs.legalIssue.toLowerCase().includes(normalizedQuery) ||
            cs.resolution.toLowerCase().includes(normalizedQuery) ||
            cs.keyTakeaway.toLowerCase().includes(normalizedQuery) ||
            cs.applicableLaws.some((law) =>
              law.toLowerCase().includes(normalizedQuery)
            ) ||
            cs.analysis.some((step) =>
              step.toLowerCase().includes(normalizedQuery)
            )
        );

        if (
          matchingKeyPoints.length === 0 &&
          matchingComparisons.length === 0 &&
          matchingCases.length === 0
        ) {
          return null;
        }

        return {
          ...sec,
          keyPoints: matchingKeyPoints,
          legalComparisons: matchingComparisons,
          caseStudies: matchingCases,
        };
      })
      .filter((sec): sec is TheorySection => sec !== null);
  }, [activeChapter, activeSectionId, normalizedQuery]);

  if (!activeChapter) {
    return (
      <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
        <p className="type-sm text-[var(--ink-muted)]">
          Chưa có dữ liệu lý thuyết cho môn học này.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Chapter Selector & Header */}
      <section className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-7 space-y-4">
        {chapters.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {chapters.map((chap) => {
              const isSelected = chap.chapterId === activeChapter.chapterId;
              return (
                <button
                  key={chap.chapterId}
                  type="button"
                  onClick={() => {
                    setActiveChapterId(chap.chapterId);
                    setActiveSectionId('all');
                  }}
                  className={`px-3 py-1.5 rounded-xl type-sm font-semibold border transition-colors duration-150 ease-out ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                      : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {chap.shortName}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-[var(--accent-primary)] type-sm font-semibold">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Tổng hợp lý thuyết &amp; Đối chiếu pháp luật</span>
            </div>
            <h1 className="type-page-title text-[var(--ink-primary)]">
              {activeChapter.chapterTitle}
            </h1>
            <p className="type-sm text-[var(--ink-secondary)] leading-relaxed max-w-[75ch]">
              {activeChapter.overview}
            </p>
            <p className="type-sm text-[var(--ink-muted)]">
              <span className="font-semibold text-[var(--ink-secondary)]">
                Cơ sở pháp lý:
              </span>{' '}
              {activeChapter.articleRange}
            </p>
          </div>

          {onJumpToChapterPractice && (
            <button
              type="button"
              onClick={() => onJumpToChapterPractice(activeChapter.chapterId)}
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-primary)] font-semibold type-sm hover:opacity-90 transition-opacity duration-150"
            >
              <span>Luyện tập chương này</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search & Section Filter Bar */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh khái niệm, điều luật (CISG, BLDS 2015, LTM 2005) hoặc tình huống..."
              className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl pl-9 pr-9 py-2.5 type-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveSectionId('all')}
              className={`px-3 py-1.5 rounded-xl type-sm font-semibold border transition-colors duration-150 ease-out ${
                activeSectionId === 'all'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                  : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Tất cả ({activeChapter.sections.length})
            </button>
            {activeChapter.sections.map((sec) => {
              const isSelected = activeSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSectionId(sec.id)}
                  className={`px-3 py-1.5 rounded-xl type-sm font-semibold border transition-colors duration-150 ease-out ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                      : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sections Content */}
      {filteredSections.length === 0 ? (
        <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center space-y-2">
          <p className="type-sm font-semibold text-[var(--ink-primary)]">
            Không tìm thấy nội dung phù hợp với "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveSectionId('all');
            }}
            className="type-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Xóa bộ lọc lý thuyết
          </button>
        </div>
      ) : (
        filteredSections.map((section) => (
          <article
            key={section.id}
            className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-7 space-y-6"
          >
            {/* Section Header */}
            <header className="space-y-2.5 pb-4 border-b border-[var(--border-hairline)]">
              <h2 className="type-heading text-[var(--ink-primary)]">
                {section.title}
              </h2>
              <p className="type-sm text-[var(--ink-secondary)] leading-relaxed">
                {section.summary}
              </p>
              {section.legalBasis && section.legalBasis.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {section.legalBasis.map((basis, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] type-sm font-medium text-[var(--ink-secondary)]"
                    >
                      {basis}
                    </span>
                  ))}
                </div>
              )}
            </header>

            {/* Key Points */}
            {section.keyPoints.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="type-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span>Điểm trọng tâm cần nhớ</span>
                </h3>
                <ul className="space-y-2">
                  {section.keyPoints.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 type-sm text-[var(--ink-secondary)] leading-relaxed"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Legal Comparisons Table */}
            {section.legalComparisons.length > 0 && (
              <div className="space-y-3">
                <h3 className="type-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span>Bảng đối chiếu pháp luật (CISG 1980 · BLDS 2015 · LTM 2005)</span>
                </h3>
                <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
                  <table className="min-w-[720px] w-full text-left border-collapse">
                    <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)]">
                      <tr>
                        <th className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)] w-[18%]">
                          Nội dung
                        </th>
                        <th className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)] w-[24%]">
                          CISG 1980
                        </th>
                        <th className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)] w-[22%]">
                          BLDS 2015
                        </th>
                        <th className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)] w-[20%]">
                          LTM 2005 / NĐ
                        </th>
                        <th className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)] w-[16%]">
                          Ghi chú
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {section.legalComparisons.map((comp, idx) => (
                        <tr
                          key={idx}
                          className="align-top hover:bg-[var(--surface-subtle)]/50 transition-colors duration-150"
                        >
                          <td className="px-4 py-3 type-sm font-semibold text-[var(--ink-primary)]">
                            {comp.aspect}
                          </td>
                          <td className="px-4 py-3 type-sm text-[var(--ink-secondary)] leading-relaxed">
                            {comp.cisg}
                          </td>
                          <td className="px-4 py-3 type-sm text-[var(--ink-secondary)] leading-relaxed">
                            {comp.blds2015}
                          </td>
                          <td className="px-4 py-3 type-sm text-[var(--ink-secondary)] leading-relaxed">
                            {comp.ltm2005}
                          </td>
                          <td className="px-4 py-3 type-sm text-[var(--ink-muted)] leading-relaxed">
                            {comp.notes || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Case Studies Accordion */}
            {section.caseStudies.length > 0 && (
              <div className="space-y-3">
                <h3 className="type-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span>Tình huống thực tế &amp; Hướng dẫn giải ({section.caseStudies.length})</span>
                </h3>
                <div className="space-y-2.5">
                  {section.caseStudies.map((cs) => {
                    const isOpen = !!expandedCases[cs.id];
                    return (
                      <div
                        key={cs.id}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleCase(cs.id)}
                          aria-expanded={isOpen}
                          className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                        >
                          <span className="type-sm font-semibold text-[var(--ink-primary)]">
                            {cs.title}
                          </span>
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-[var(--border-hairline)] bg-[var(--surface-primary)] space-y-3 type-sm">
                            <div>
                              <span className="font-semibold text-[var(--ink-primary)]">
                                Tình huống:{' '}
                              </span>
                              <span className="text-[var(--ink-secondary)] leading-relaxed">
                                {cs.scenario}
                              </span>
                            </div>

                            <div>
                              <span className="font-semibold text-[var(--ink-primary)]">
                                Vấn đề pháp lý:{' '}
                              </span>
                              <span className="text-[var(--ink-secondary)] leading-relaxed">
                                {cs.legalIssue}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {cs.applicableLaws.map((law, lIdx) => (
                                <span
                                  key={lIdx}
                                  className="px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent-primary)] font-medium"
                                >
                                  {law}
                                </span>
                              ))}
                            </div>

                            <div className="space-y-1.5">
                              <div className="font-semibold text-[var(--ink-primary)]">
                                Phân tích:
                              </div>
                              <ol className="list-decimal list-inside space-y-1 text-[var(--ink-secondary)] leading-relaxed">
                                {cs.analysis.map((step, sIdx) => (
                                  <li key={sIdx}>{step}</li>
                                ))}
                              </ol>
                            </div>

                            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                              <span className="font-semibold text-[var(--ink-primary)]">
                                Kết luận:{' '}
                              </span>
                              <span className="text-[var(--ink-secondary)]">
                                {cs.resolution}
                              </span>
                            </div>

                            <div className="flex items-start gap-2 text-[var(--accent-primary)] font-medium">
                              <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" />
                              <span>{cs.keyTakeaway}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </article>
        ))
      )}
    </div>
  );
};
