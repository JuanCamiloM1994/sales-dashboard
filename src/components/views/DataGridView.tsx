import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { DataRow, Dataset } from '../../types/data';
import { formatNumber } from '../../utils/dataEngine';

interface DataGridViewProps {
  dataset: Dataset;
  filteredRows: DataRow[];
  onUpdateCell: (rowIndex: number, columnKey: string, nextValue: string) => void;
  onAddRow: () => void;
  onDeleteRow: (rowIndex: number) => void;
}

export const DataGridView: React.FC<DataGridViewProps> = ({
  dataset,
  filteredRows,
  onUpdateCell,
  onAddRow,
  onDeleteRow,
}) => {
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; colKey: string } | null>(null);
  const [draftVal, setDraftVal] = useState('');

  // Track original indices in dataset.rows so inline edits mutate exact row
  const indexedRows = useMemo(() => {
    const rowSet = new Set(filteredRows);
    const list: { row: DataRow; originalIndex: number }[] = [];
    dataset.rows.forEach((r, idx) => {
      if (rowSet.has(r)) list.push({ row: r, originalIndex: idx });
    });

    if (!sortKey) return list;

    return [...list].sort((a, b) => {
      const av = a.row[sortKey];
      const bv = b.row[sortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [dataset.rows, filteredRows, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Click any column header to sort · Click any cell to edit inline ·{' '}
          <span className="font-mono tabular-nums">
            {indexedRows.length} of {dataset.rows.length} rows
          </span>
        </div>

        <button
          type="button"
          onClick={onAddRow}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70">
              <th className="w-10 px-3 py-2.5 text-left font-mono text-[11px] font-medium text-slate-400">
                #
              </th>
              {dataset.columns.map((col) => {
                const isSorted = sortKey === col.key;
                const isNum = col.type === 'number';
                return (
                  <th
                    key={col.key}
                    className={`px-3 py-2.5 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap ${
                      isNum ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 ${
                        isNum ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      <span className="text-[10px] font-normal text-slate-400">
                        {col.type === 'number' ? '123' : col.type === 'date' ? 'Cal' : 'Abc'}
                      </span>
                      {isSorted &&
                        (sortDir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 text-blue-600" />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-blue-600" />
                        ))}
                    </button>
                  </th>
                );
              })}
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {indexedRows.map(({ row, originalIndex }, viewIdx) => (
              <tr
                key={originalIndex}
                className="group h-9 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-3 py-1.5 font-mono tabular-nums text-[11px] text-slate-400">
                  {viewIdx + 1}
                </td>

                {dataset.columns.map((col) => {
                  const isEditing =
                    editingCell?.rowIdx === originalIndex &&
                    editingCell.colKey === col.key;
                  const val = row[col.key];
                  const isNum = col.type === 'number';

                  if (isEditing) {
                    return (
                      <td key={col.key} className="px-2 py-1">
                        <input
                          autoFocus
                          value={draftVal}
                          onChange={(e) => setDraftVal(e.target.value)}
                          onBlur={() => {
                            onUpdateCell(originalIndex, col.key, draftVal);
                            setEditingCell(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              onUpdateCell(originalIndex, col.key, draftVal);
                              setEditingCell(null);
                            } else if (e.key === 'Escape') {
                              setEditingCell(null);
                            }
                          }}
                          className={`w-full rounded border border-blue-500 bg-white px-2 py-1 text-xs focus:outline-none dark:bg-slate-950 ${
                            isNum ? 'text-right font-mono tabular-nums' : ''
                          }`}
                        />
                      </td>
                    );
                  }

                  return (
                    <td
                      key={col.key}
                      onClick={() => {
                        setEditingCell({ rowIdx: originalIndex, colKey: col.key });
                        setDraftVal(val === null || val === undefined ? '' : String(val));
                      }}
                      className={`cursor-text px-3 py-1.5 whitespace-nowrap ${
                        isNum
                          ? 'text-right font-mono tabular-nums text-slate-900 dark:text-slate-100'
                          : 'text-left text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {val === null || val === undefined || val === ''
                        ? '—'
                        : typeof val === 'number'
                          ? formatNumber(val, 2)
                          : val}
                    </td>
                  );
                })}

                <td className="px-2 py-1.5 text-right">
                  <button
                    type="button"
                    aria-label="Delete row"
                    onClick={() => onDeleteRow(originalIndex)}
                    className="rounded p-1 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
