import {
  AggregationType,
  ChartMapping,
  ColumnType,
  DataColumn,
  DataRow,
  DataValue,
  Dataset,
} from '../types/data';

export const CHART_PALETTE = [
  '#2563EB', // Cobalt
  '#0D9488', // Teal
  '#D97706', // Amber
  '#E11D48', // Rose
  '#4F46E5', // Indigo
  '#16A34A', // Emerald
  '#7C3AED', // Violet
  '#475569', // Slate
];

export function formatLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function tryParseNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  // Strip common currency symbols, commas, percent signs
  const cleaned = trimmed.replace(/^[$€£¥]/, '').replace(/,/g, '').replace(/%$/, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function isLikelyDate(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < 6 || trimmed.length > 32) return false;
  // Match ISO dates, YYYY-MM, MM/DD/YYYY, YYYY Q1, Jan 2026
  if (/^\d{4}[-/]\d{1,2}([-/]\d{1,2})?/.test(trimmed)) return true;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(trimmed)) return true;
  if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}$/i.test(trimmed)) return true;
  return false;
}

export function inferSchemaAndNormalize(
  rawRows: Record<string, unknown>[],
  name: string,
  description = '',
  isStarter = false
): Dataset {
  const keySet = new Set<string>();
  rawRows.forEach((row) => {
    Object.keys(row).forEach((k) => {
      if (k.trim()) keySet.add(k.trim());
    });
  });

  const keys = Array.from(keySet);
  const columns: DataColumn[] = [];
  const columnTypeMap: Record<string, ColumnType> = {};

  for (const key of keys) {
    let nonEmpty = 0;
    let numericCount = 0;
    let dateCount = 0;
    const uniqueValues = new Set<string>();
    const nums: number[] = [];

    for (const row of rawRows) {
      const raw = row[key];
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      nonEmpty++;
      uniqueValues.add(String(raw).trim());
      const num = tryParseNumber(raw);
      if (num !== null) {
        numericCount++;
        nums.push(num);
      } else if (isLikelyDate(raw)) {
        dateCount++;
      }
    }

    let type: ColumnType = 'category';
    if (nonEmpty > 0 && numericCount / nonEmpty >= 0.8) {
      type = 'number';
    } else if (nonEmpty > 0 && dateCount / nonEmpty >= 0.8) {
      type = 'date';
    }

    columnTypeMap[key] = type;

    if (type === 'number' && nums.length > 0) {
      const sorted = [...nums].sort((a, b) => a - b);
      const sum = nums.reduce((acc, n) => acc + n, 0);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

      columns.push({
        key,
        label: formatLabel(key),
        type,
        uniqueCount: uniqueValues.size,
        min: sorted[0],
        max: sorted[sorted.length - 1],
        sum,
        mean: sum / nums.length,
        median,
      });
    } else {
      columns.push({
        key,
        label: formatLabel(key),
        type,
        uniqueCount: uniqueValues.size,
      });
    }
  }

  const rows: DataRow[] = rawRows.map((rawRow) => {
    const cleanRow: DataRow = {};
    for (const col of columns) {
      const raw = rawRow[col.key];
      if (raw === null || raw === undefined || String(raw).trim() === '') {
        cleanRow[col.key] = null;
      } else if (col.type === 'number') {
        const parsed = tryParseNumber(raw);
        cleanRow[col.key] = parsed !== null ? parsed : null;
      } else {
        cleanRow[col.key] = String(raw).trim();
      }
    }
    return cleanRow;
  });

  return {
    id: `ds_${Date.now()}`,
    name: name.trim() || 'Untitled Dataset',
    description: description.trim() || `${rows.length} records across ${columns.length} fields`,
    isStarter,
    updatedAt: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    columns,
    rows,
  };
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseRawInput(
  input: string,
  name = 'Imported Dataset'
): { dataset?: Dataset; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { error: 'Paste CSV, TSV, or JSON data to import.' };
  }

  // Try JSON first if it starts with [ or {
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      let arr: unknown[] | null = null;
      if (Array.isArray(parsed)) {
        arr = parsed;
      } else if (parsed && typeof parsed === 'object') {
        const candidate = Object.values(parsed).find((v) => Array.isArray(v));
        if (Array.isArray(candidate)) {
          arr = candidate;
        }
      }
      if (!arr || arr.length === 0) {
        return { error: 'JSON must contain a non-empty array of record objects.' };
      }
      const objects = arr.filter(
        (item): item is Record<string, unknown> =>
          item !== null && typeof item === 'object' && !Array.isArray(item)
      );
      if (objects.length === 0) {
        return { error: 'JSON array items must be key-value objects.' };
      }
      return { dataset: inferSchemaAndNormalize(objects, name) };
    } catch {
      return { error: 'Invalid JSON syntax. Please check brackets and quotes.' };
    }
  }

  // Parse CSV or TSV
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return { error: 'Tabular input needs a header row and at least one data row.' };
  }

  const firstLine = lines[0];
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter =
    tabCount >= commaCount && tabCount >= semiCount && tabCount > 0
      ? '\t'
      : semiCount > commaCount
        ? ';'
        : ',';

  const headers = splitDelimitedLine(firstLine, delimiter).map((h, idx) => h || `Column_${idx + 1}`);
  const records: Record<string, unknown>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitDelimitedLine(lines[i], delimiter);
    if (cells.every((c) => c === '')) continue;
    const row: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });
    records.push(row);
  }

  if (records.length === 0) {
    return { error: 'No valid data rows were found below the header.' };
  }

  return { dataset: inferSchemaAndNormalize(records, name) };
}

export function aggregateValues(values: number[], agg: AggregationType): number {
  if (agg === 'count') return values.length;
  if (values.length === 0) return 0;
  switch (agg) {
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
  }
}

export interface AggregatedPoint {
  label: string;
  value: number;
  count: number;
  groups?: Record<string, number>;
}

export function groupAndAggregate(
  rows: DataRow[],
  xKey: string,
  yKey: string,
  agg: AggregationType,
  groupKey?: string
): { points: AggregatedPoint[]; seriesKeys: string[] } {
  const bucketMap = new Map<
    string,
    { values: number[]; count: number; groupValues: Map<string, number[]> }
  >();
  const seriesSet = new Set<string>();

  for (const row of rows) {
    const xRaw = row[xKey];
    const xLabel = xRaw === null || xRaw === undefined || xRaw === '' ? '(Blank)' : String(xRaw);
    const yVal = typeof row[yKey] === 'number' ? (row[yKey] as number) : null;

    if (!bucketMap.has(xLabel)) {
      bucketMap.set(xLabel, { values: [], count: 0, groupValues: new Map() });
    }
    const bucket = bucketMap.get(xLabel)!;
    bucket.count++;
    if (yVal !== null) {
      bucket.values.push(yVal);
    }

    if (groupKey) {
      const gRaw = row[groupKey];
      const gLabel = gRaw === null || gRaw === undefined || gRaw === '' ? 'Other' : String(gRaw);
      seriesSet.add(gLabel);
      if (!bucket.groupValues.has(gLabel)) {
        bucket.groupValues.set(gLabel, []);
      }
      if (yVal !== null) {
        bucket.groupValues.get(gLabel)!.push(yVal);
      } else if (agg === 'count') {
        bucket.groupValues.get(gLabel)!.push(1);
      }
    }
  }

  const seriesKeys = groupKey ? Array.from(seriesSet) : [yKey];
  const points: AggregatedPoint[] = [];

  for (const [label, bucket] of bucketMap.entries()) {
    const totalValue =
      agg === 'count' ? bucket.count : aggregateValues(bucket.values, agg);
    const groups: Record<string, number> = {};
    if (groupKey) {
      for (const sKey of seriesKeys) {
        const gVals = bucket.groupValues.get(sKey) || [];
        groups[sKey] = agg === 'count' ? gVals.length : aggregateValues(gVals, agg);
      }
    }
    points.push({
      label,
      value: totalValue,
      count: bucket.count,
      groups: groupKey ? groups : undefined,
    });
  }

  return { points, seriesKeys };
}

export function inferDefaultMapping(dataset: Dataset): ChartMapping {
  const dateCol = dataset.columns.find((c) => c.type === 'date');
  const catCols = dataset.columns.filter((c) => c.type === 'category');
  const numCols = dataset.columns.filter((c) => c.type === 'number');

  const xCol = dateCol || catCols[0] || dataset.columns[0];
  const yCol = numCols[0] || dataset.columns[0];
  const ySecondary = numCols[1] || numCols[0];
  const groupCol = catCols.find((c) => c.key !== xCol?.key && c.uniqueCount <= 8);

  return {
    xKey: xCol?.key || '',
    yKey: yCol?.key || '',
    ySecondaryKey: ySecondary?.key || '',
    groupKey: groupCol?.key || '',
    sizeKey: numCols[2]?.key || '',
    aggregation: numCols.length > 0 ? 'sum' : 'count',
    barOrientation: 'vertical',
    barMode: 'grouped',
    bins: 10,
  };
}

export function formatNumber(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '—';
  const isWhole = Math.abs(val - Math.round(val)) < 1e-6;
  return val.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : Math.min(decimals, 2),
    maximumFractionDigits: isWhole ? 0 : decimals,
  });
}

export function formatCompact(val: number): string {
  if (!Number.isFinite(val)) return '—';
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${(val / 1_000).toFixed(1)}k`;
  return formatNumber(val, 1);
}

export function exportRowsToCsv(dataset: Dataset, rows: DataRow[]): string {
  const headers = dataset.columns.map((c) => c.key);
  const escapeCell = (v: DataValue) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ];
  return lines.join('\n');
}
