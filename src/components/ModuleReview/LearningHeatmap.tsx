import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  CartesianGrid,
} from 'recharts';
import { ChapterId, ChapterMeta } from '../../types';
import { UserStudyData } from '../../utils/storage';

export type TrackableSource = 'question' | 'oral' | 'flashcard';

export interface TrackableItem {
  id: string;
  chapterId: ChapterId;
  source: TrackableSource;
}

interface LearningHeatmapProps {
  chapters: ChapterMeta[];
  items: TrackableItem[];
  studyData: UserStudyData;
  hasOralItems?: boolean;
}

type TimeRangeDays = 14 | 30;
type HeatmapMetric = 'activity' | 'completion';
type SourceFilter = 'all' | TrackableSource;

interface DayBucket {
  index: number;
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  weekdayLabel: string;
  endOfDayMs: number;
}

interface HeatmapCellDatum {
  dayIndex: number;
  chapterIndex: number;
  dateKey: string;
  shortDate: string;
  fullDate: string;
  weekdayLabel: string;
  chapterId: string;
  chapterShortName: string;
  chapterTitle: string;
  dailyActivityCount: number;
  dailyCorrectCount: number;
  cumulativeCompletedCount: number;
  totalChapterQuestions: number;
  cumulativeCompletionRate: number;
  level: 0 | 1 | 2 | 3 | 4;
  fill: string;
  zValue: number;
}

interface ChapterBarDatum {
  chapterId: string;
  shortName: string;
  title: string;
  total: number;
  completed: number;
  attempted: number;
  completionRate: number;
  accuracy: number;
  fill: string;
}

const ACTIVITY_COLORS = ['#EEF1F5', '#DBEAFE', '#93C5FD', '#2563EB', '#1D4ED8'] as const;
const COMPLETION_COLORS = ['#EEF1F5', '#D1FAE5', '#6EE7B7', '#10B981', '#047857'] as const;

const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function toLocalDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildDayWindow(daysCount: TimeRangeDays): DayBucket[] {
  const now = new Date();
  const buckets: DayBucket[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 23, 59, 59, 999);
    const key = toLocalDateKey(d.getTime());
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    buckets.push({
      index: daysCount - 1 - i,
      dateKey: key,
      shortLabel: `${dd}/${mm}`,
      fullLabel: `${dd}/${mm}/${yyyy}`,
      weekdayLabel: WEEKDAY_VI[d.getDay()],
      endOfDayMs: d.getTime(),
    });
  }
  return buckets;
}

function getActivityLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (maxCount <= 1) return 4;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function getCompletionLevel(rate: number): 0 | 1 | 2 | 3 | 4 {
  if (rate <= 0) return 0;
  if (rate < 25) return 1;
  if (rate < 50) return 2;
  if (rate < 75) return 3;
  return 4;
}

interface HeatmapTileShapeProps {
  cx?: number;
  cy?: number;
  payload?: HeatmapCellDatum;
  tileWidth: number;
  tileHeight: number;
  isHovered: boolean;
  onHoverChange: (cell: HeatmapCellDatum | null) => void;
}

const HeatmapTileShape: React.FC<HeatmapTileShapeProps> = ({
  cx,
  cy,
  payload,
  tileWidth,
  tileHeight,
  isHovered,
  onHoverChange,
}) => {
  if (typeof cx !== 'number' || typeof cy !== 'number' || !payload) {
    return null;
  }

  const x = cx - tileWidth / 2;
  const y = cy - tileHeight / 2;
  const radius = Math.min(5, Math.max(3, Math.floor(Math.min(tileWidth, tileHeight) * 0.2)));

  return (
    <rect
      x={x}
      y={y}
      width={tileWidth}
      height={tileHeight}
      rx={radius}
      ry={radius}
      fill={payload.fill}
      stroke={isHovered ? '#0F172A' : '#DCE1E9'}
      strokeWidth={isHovered ? 1.5 : 0.75}
      className="transition-opacity duration-150 cursor-pointer"
      onMouseEnter={() => onHoverChange(payload)}
      onMouseLeave={() => onHoverChange(null)}
    />
  );
};

interface CustomHeatmapTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HeatmapCellDatum }>;
}

const CustomHeatmapTooltip: React.FC<CustomHeatmapTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const item = payload[0].payload;
  return (
    <div className="bg-[var(--ink-primary)] text-white rounded-xl px-4 py-3 shadow-lg type-sm max-w-xs border border-slate-800">
      <div className="font-semibold text-white truncate">{item.chapterTitle}</div>
      <div className="text-slate-300 mt-0.5 tabular-nums">
        {item.weekdayLabel}, {item.fullDate}
      </div>
      <div className="mt-2.5 pt-2.5 border-t border-slate-700/80 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Luyện tập trong ngày</span>
          <span className="font-semibold text-white">{item.dailyActivityCount} mục</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Đã nắm vững</span>
          <span className="font-semibold text-emerald-300">{item.dailyCorrectCount} mục</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Hoàn thành lũy kế</span>
          <span className="font-semibold text-sky-300">
            {item.cumulativeCompletedCount}/{item.totalChapterQuestions} ({item.cumulativeCompletionRate}%)
          </span>
        </div>
      </div>
    </div>
  );
};

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChapterBarDatum }>;
}

const CustomBarTooltip: React.FC<CustomBarTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const item = payload[0].payload;
  return (
    <div className="bg-[var(--ink-primary)] text-white rounded-xl px-4 py-3 shadow-lg type-sm max-w-xs border border-slate-800">
      <div className="font-semibold text-white">{item.title}</div>
      <div className="mt-2 pt-2 border-t border-slate-700/80 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Hoàn thành</span>
          <span className="font-semibold text-emerald-300">{item.completionRate}%</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Đã nắm vững</span>
          <span className="font-semibold text-white">
            {item.completed} / {item.total} mục
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-300">Độ chính xác</span>
          <span className="font-semibold text-sky-300">
            {item.attempted > 0 ? `${item.accuracy}% (${item.attempted} mục)` : 'Chưa luyện'}
          </span>
        </div>
      </div>
    </div>
  );
};

export const LearningHeatmap: React.FC<LearningHeatmapProps> = ({
  chapters,
  items,
  studyData,
  hasOralItems = false,
}) => {
  const [rangeDays, setRangeDays] = useState<TimeRangeDays>(14);
  const [metricMode, setMetricMode] = useState<HeatmapMetric>('activity');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [hoveredCell, setHoveredCell] = useState<HeatmapCellDatum | null>(null);

  useEffect(() => {
    if (!hasOralItems && sourceFilter === 'oral') {
      setSourceFilter('all');
    }
  }, [hasOralItems, sourceFilter]);

  const filteredItems = useMemo(() => {
    if (sourceFilter === 'all') return items;
    return items.filter((it) => it.source === sourceFilter);
  }, [items, sourceFilter]);

  const heatmapWrapperRef = useRef<HTMLDivElement | null>(null);
  const [plotContainerWidth, setPlotContainerWidth] = useState<number>(640);

  useEffect(() => {
    const el = heatmapWrapperRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setPlotContainerWidth(el.clientWidth);
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.width > 0) {
            setPlotContainerWidth(entry.contentRect.width);
          }
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const days = useMemo(() => buildDayWindow(rangeDays), [rangeDays]);

  const {
    cells,
    chapterBars,
    activeDaysCount,
    totalWindowActivity,
    peakDayLabel,
    peakDayCount,
    averageCompletionRate,
  } = useMemo(() => {
    const itemsByChapter = new Map<string, TrackableItem[]>();
    for (const ch of chapters) {
      itemsByChapter.set(ch.id, []);
    }
    for (const q of filteredItems) {
      const list = itemsByChapter.get(q.chapterId);
      if (list) {
        list.push(q);
      }
    }

    const dailyActivityMap = new Map<string, { total: number; correct: number }>();
    const dailyTotalsByDay = new Map<string, number>();

    for (const q of filteredItems) {
      const completed = studyData.completedQuestions[q.id];
      const saved = studyData.questionStates?.[q.id];
      const activityTs = completed?.lastAttemptAt ?? saved?.updatedAt;

      if (typeof activityTs === 'number' && Number.isFinite(activityTs)) {
        const key = toLocalDateKey(activityTs);
        const bucketKey = `${q.chapterId}::${key}`;
        const prev = dailyActivityMap.get(bucketKey) || { total: 0, correct: 0 };
        prev.total += 1;
        if (completed?.isCorrect) {
          prev.correct += 1;
        }
        dailyActivityMap.set(bucketKey, prev);
        dailyTotalsByDay.set(key, (dailyTotalsByDay.get(key) || 0) + 1);
      }
    }

    let maxCellActivity = 0;
    let windowTotal = 0;
    let activeDays = 0;
    let bestDayLabel = 'Chưa có';
    let bestDayCount = 0;

    for (const day of days) {
      const dayTotal = dailyTotalsByDay.get(day.dateKey) || 0;
      if (dayTotal > 0) {
        activeDays += 1;
        windowTotal += dayTotal;
        if (dayTotal >= bestDayCount) {
          bestDayCount = dayTotal;
          bestDayLabel = day.shortLabel;
        }
      }
      for (const ch of chapters) {
        const cellStat = dailyActivityMap.get(`${ch.id}::${day.dateKey}`);
        if (cellStat && cellStat.total > maxCellActivity) {
          maxCellActivity = cellStat.total;
        }
      }
    }

    const builtCells: HeatmapCellDatum[] = [];
    const builtBars: ChapterBarDatum[] = [];
    let completionRateSum = 0;

    chapters.forEach((chap, chapterIndex) => {
      const chapQuestions = itemsByChapter.get(chap.id) || [];
      const totalInChap = chapQuestions.length;

      let completedInChap = 0;
      let attemptedInChap = 0;
      const completedTimestamps: number[] = [];

      for (const q of chapQuestions) {
        const record = studyData.completedQuestions[q.id];
        if (record) {
          attemptedInChap += 1;
          if (record.isCorrect) {
            completedInChap += 1;
            if (typeof record.lastAttemptAt === 'number' && Number.isFinite(record.lastAttemptAt)) {
              completedTimestamps.push(record.lastAttemptAt);
            }
          }
        }
      }

      const currentCompletionRate =
        totalInChap > 0 ? Math.round((completedInChap / totalInChap) * 100) : 0;
      const accuracy =
        attemptedInChap > 0 ? Math.round((completedInChap / attemptedInChap) * 100) : 0;

      completionRateSum += currentCompletionRate;

      builtBars.push({
        chapterId: chap.id,
        shortName: chap.shortName,
        title: chap.title,
        total: totalInChap,
        completed: completedInChap,
        attempted: attemptedInChap,
        completionRate: currentCompletionRate,
        accuracy,
        fill:
          currentCompletionRate >= 75
            ? '#047857'
            : currentCompletionRate > 0
            ? '#1D4ED8'
            : '#CBD5E1',
      });

      days.forEach((day, dayIndex) => {
        const daily = dailyActivityMap.get(`${chap.id}::${day.dateKey}`) || {
          total: 0,
          correct: 0,
        };
        const cumulativeCompletedCount = completedTimestamps.filter(
          (ts) => ts <= day.endOfDayMs
        ).length;
        const cumulativeCompletionRate =
          totalInChap > 0 ? Math.round((cumulativeCompletedCount / totalInChap) * 100) : 0;

        const level =
          metricMode === 'activity'
            ? getActivityLevel(daily.total, maxCellActivity)
            : getCompletionLevel(cumulativeCompletionRate);
        const fill =
          metricMode === 'activity' ? ACTIVITY_COLORS[level] : COMPLETION_COLORS[level];

        builtCells.push({
          dayIndex,
          chapterIndex,
          dateKey: day.dateKey,
          shortDate: day.shortLabel,
          fullDate: day.fullLabel,
          weekdayLabel: day.weekdayLabel,
          chapterId: chap.id,
          chapterShortName: chap.shortName,
          chapterTitle: chap.title,
          dailyActivityCount: daily.total,
          dailyCorrectCount: daily.correct,
          cumulativeCompletedCount,
          totalChapterQuestions: totalInChap,
          cumulativeCompletionRate,
          level,
          fill,
          zValue: 100,
        });
      });
    });

    const avgRate = chapters.length > 0 ? Math.round(completionRateSum / chapters.length) : 0;

    return {
      cells: builtCells,
      chapterBars: builtBars,
      activeDaysCount: activeDays,
      totalWindowActivity: windowTotal,
      peakDayLabel: bestDayLabel,
      peakDayCount: bestDayCount,
      averageCompletionRate: avgRate,
    };
  }, [chapters, filteredItems, studyData, days, metricMode]);

  const rowHeight = 40;
  const chartMargin = { top: 8, right: 12, bottom: 24, left: 6 };
  const yAxisWidth = 86;
  const chartHeight = Math.max(220, chapters.length * rowHeight + chartMargin.top + chartMargin.bottom + 14);
  const plotWidth = Math.max(240, plotContainerWidth - yAxisWidth - chartMargin.left - chartMargin.right);
  const tileWidth = Math.max(8, Math.min(34, Math.floor(plotWidth / rangeDays) - (rangeDays === 30 ? 3 : 5)));
  const tileHeight = 28;

  const xTicks = useMemo(() => {
    const step = rangeDays === 30 ? 4 : 2;
    return days.filter((d, idx) => idx % step === 0 || idx === days.length - 1).map((d) => d.index);
  }, [days, rangeDays]);

  const yTicks = useMemo(() => chapters.map((_, idx) => idx), [chapters]);

  const legendPalette = metricMode === 'activity' ? ACTIVITY_COLORS : COMPLETION_COLORS;

  return (
    <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-6">
      {/* Header & Segmented Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="type-heading text-[var(--ink-primary)]">
            Biểu đồ nhiệt học tập theo ngày và chương
          </h2>
          <p className="type-sm text-[var(--ink-muted)]">
            Tổng hợp hoạt động luyện tập từ câu hỏi, {hasOralItems ? 'sách vấn đáp, ' : ''}flashcard và tỷ lệ hoàn thành theo từng chương.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Source Filter Switch */}
          <div
            role="group"
            aria-label="Lọc nguồn dữ liệu tiến độ"
            className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)]"
          >
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'question', label: 'Câu hỏi' },
                ...(hasOralItems ? [{ id: 'oral' as const, label: 'Sách & Vấn đáp' }] : []),
                { id: 'flashcard', label: 'Flashcard' },
              ] as Array<{ id: SourceFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                  sourceFilter === opt.id
                    ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Metric Segmented Switch */}
          <div
            role="group"
            aria-label="Chế độ hiển thị biểu đồ nhiệt"
            className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              onClick={() => setMetricMode('activity')}
              className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                metricMode === 'activity'
                  ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Hoạt động theo ngày
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('completion')}
              className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                metricMode === 'completion'
                  ? 'bg-[var(--surface-primary)] text-[var(--semantic-success)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Tỷ lệ hoàn thành
            </button>
          </div>

          {/* Window Range Segmented Switch */}
          <div
            role="group"
            aria-label="Khoảng thời gian biểu đồ nhiệt"
            className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              onClick={() => setRangeDays(14)}
              className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out tabular-nums ${
                rangeDays === 14
                  ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              14 ngày
            </button>
            <button
              type="button"
              onClick={() => setRangeDays(30)}
              className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out tabular-nums ${
                rangeDays === 30
                  ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              30 ngày
            </button>
          </div>
        </div>
      </div>

      {/* Inline Metric Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[var(--border-hairline)]">
        <div>
          <div className="type-sm text-[var(--ink-muted)]">Ngày có học ({rangeDays} ngày)</div>
          <div className="type-heading text-[var(--ink-primary)] mt-0.5 tabular-nums">
            {activeDaysCount} / {rangeDays}
          </div>
        </div>
        <div>
          <div className="type-sm text-[var(--ink-muted)]">Lượt luyện tập gần đây</div>
          <div className="type-heading text-[var(--accent-primary)] mt-0.5 tabular-nums">
            {totalWindowActivity} mục
          </div>
        </div>
        <div>
          <div className="type-sm text-[var(--ink-muted)]">Ngày tích cực nhất</div>
          <div className="type-heading text-[var(--ink-primary)] mt-0.5 tabular-nums">
            {peakDayCount > 0 ? `${peakDayLabel} (${peakDayCount})` : 'Chưa có'}
          </div>
        </div>
        <div>
          <div className="type-sm text-[var(--ink-muted)]">Hoàn thành trung bình</div>
          <div className="type-heading text-[var(--semantic-success)] mt-0.5 tabular-nums">
            {averageCompletionRate}%
          </div>
        </div>
      </div>

      {/* Dual Recharts Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Heatmap Matrix */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 type-sm">
            <span className="font-semibold text-[var(--ink-primary)]">
              {metricMode === 'activity'
                ? `Mật độ luyện tập ${rangeDays} ngày gần nhất`
                : `Tiến độ hoàn thành lũy kế theo chương (${rangeDays} ngày)`}
            </span>
            <div className="flex items-center gap-1.5 text-[var(--ink-muted)] tabular-nums">
              <span>{metricMode === 'activity' ? 'Ít' : '0%'}</span>
              {legendPalette.map((color, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="inline-block w-3.5 h-3.5 rounded-xs border border-[var(--border-hairline)]"
                  style={{ backgroundColor: color }}
                />
              ))}
              <span>{metricMode === 'activity' ? 'Nhiều' : '100%'}</span>
            </div>
          </div>

          <div ref={heatmapWrapperRef} className="w-full">
            <ResponsiveContainer width="100%" height={chartHeight}>
              <ScatterChart margin={chartMargin}>
                <XAxis
                  type="number"
                  dataKey="dayIndex"
                  domain={[-0.5, rangeDays - 0.5]}
                  ticks={xTicks}
                  tickFormatter={(val: number) => days[Math.round(val)]?.shortLabel || ''}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#526075', fontSize: 12 }}
                />
                <YAxis
                  type="number"
                  dataKey="chapterIndex"
                  domain={[-0.5, Math.max(0.5, chapters.length - 0.5)]}
                  ticks={yTicks}
                  reversed
                  width={yAxisWidth}
                  tickFormatter={(val: number) =>
                    chapters[Math.round(val)]?.shortName || ''
                  }
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                />
                <ZAxis type="number" dataKey="zValue" range={[100, 100]} />
                <Tooltip cursor={false} content={<CustomHeatmapTooltip />} />
                <Scatter
                  data={cells}
                  isAnimationActive={false}
                  shape={(shapeProps: unknown) => {
                    const p = shapeProps as {
                      cx?: number;
                      cy?: number;
                      payload?: HeatmapCellDatum;
                    };
                    const isHovered =
                      Boolean(hoveredCell) &&
                      hoveredCell?.dayIndex === p.payload?.dayIndex &&
                      hoveredCell?.chapterIndex === p.payload?.chapterIndex;

                    return (
                      <HeatmapTileShape
                        cx={p.cx}
                        cy={p.cy}
                        payload={p.payload}
                        tileWidth={tileWidth}
                        tileHeight={tileHeight}
                        isHovered={isHovered}
                        onHoverChange={setHoveredCell}
                      />
                    );
                  }}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {totalWindowActivity === 0 && (
            <p className="type-sm text-[var(--ink-muted)]">
              Chưa có lượt luyện tập nào trong {rangeDays} ngày qua. Hãy làm bài tại mục Học bài, Luyện thi, Đề vấn đáp hoặc Flashcard để hệ thống ghi nhận hoạt động.
            </p>
          )}
        </div>

        {/* Companion BarChart */}
        <div className="lg:col-span-4 lg:border-l lg:border-[var(--border-hairline)] lg:pl-6 space-y-3">
          <div className="flex items-center justify-between type-sm">
            <span className="font-semibold text-[var(--ink-primary)]">Hoàn thành hiện tại</span>
            <span className="text-[var(--ink-muted)] tabular-nums">Đơn vị: %</span>
          </div>

          <div className="w-full">
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart
                data={chapterBars}
                layout="vertical"
                margin={{ top: 8, right: 16, bottom: 24, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EEF1F5" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#526075', fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={78}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                />
                <Tooltip cursor={{ fill: '#F5F6F8' }} content={<CustomBarTooltip />} />
                <Bar
                  dataKey="completionRate"
                  barSize={18}
                  radius={[0, 6, 6, 0]}
                  background={{ fill: '#EEF1F5', radius: 6 }}
                >
                  {chapterBars.map((entry) => (
                    <Cell key={entry.chapterId} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
