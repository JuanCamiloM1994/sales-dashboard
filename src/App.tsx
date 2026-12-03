import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Grid3x3,
  LayoutDashboard,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_STARTER_DATASET } from './data/defaultDataset';
import {
  ActiveFilter,
  ChartMapping,
  Dataset,
  WorkspaceTab,
} from './types/data';
import {
  exportRowsToCsv,
  inferDefaultMapping,
  inferSchemaAndNormalize,
} from './utils/dataEngine';
import { OverviewCanvas } from './components/views/OverviewCanvas';
import { ChartStudioView } from './components/views/ChartStudioView';
import { PivotMatrixView } from './components/views/PivotMatrixView';
import { DataGridView } from './components/views/DataGridView';
import { ImportDataModal } from './components/ImportDataModal';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'studio', label: 'Chart Studio', icon: BarChart3 },
  { id: 'pivot', label: 'Pivot Matrix', icon: Grid3x3 },
  { id: 'grid', label: 'Data Grid', icon: Table2 },
];

export default function App() {
  const [dataset, setDataset] = useState<Dataset | null>(DEFAULT_STARTER_DATASET);
  const [mapping, setMapping] = useState<ChartMapping>(() =>
    inferDefaultMapping(DEFAULT_STARTER_DATASET)
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();

    return dataset.rows.filter((row) => {
      if (activeFilter) {
        const cell = row[activeFilter.column];
        const cellStr = cell === null || cell === undefined || cell === '' ? '(Blank)' : String(cell);
        if (cellStr !== activeFilter.value) return false;
      }
      if (q) {
        const match = Object.values(row).some(
          (val) => val !== null && val !== undefined && String(val).toLowerCase().includes(q)
        );
        if (!match) return false;
      }
      return true;
    });
  }, [dataset, activeFilter, searchQuery]);

  const handleLoadDataset = (next: Dataset) => {
    setDataset(next);
    setMapping(inferDefaultMapping(next));
    setActiveFilter(null);
    setSearchQuery('');
  };

  const handleSelectCategory = (column: string, value: string) => {
    setActiveFilter((prev) => {
      if (prev && prev.column === column && prev.value === value) {
        return null;
      }
      return { column, value };
    });
  };

  const handleUpdateCell = (rowIndex: number, columnKey: string, nextValue: string) => {
    if (!dataset) return;
    const rawObjects = dataset.rows.map((r, idx) => {
      if (idx !== rowIndex) return { ...r };
      return { ...r, [columnKey]: nextValue };
    });
    const updated = inferSchemaAndNormalize(
      rawObjects,
      dataset.name,
      dataset.description,
      dataset.isStarter
    );
    setDataset(updated);
  };

  const handleAddRow = () => {
    if (!dataset) return;
    const blankRow: Record<string, unknown> = {};
    dataset.columns.forEach((c) => {
      blankRow[c.key] = c.type === 'number' ? 0 : '';
    });
    const rawObjects = [...dataset.rows, blankRow];
    const updated = inferSchemaAndNormalize(
      rawObjects,
      dataset.name,
      dataset.description,
      dataset.isStarter
    );
    setDataset(updated);
  };

  const handleDeleteRow = (rowIndex: number) => {
    if (!dataset) return;
    const rawObjects = dataset.rows.filter((_, idx) => idx !== rowIndex);
    const updated = inferSchemaAndNormalize(
      rawObjects,
      dataset.name,
      dataset.description,
      dataset.isStarter
    );
    setDataset(updated);
  };

  const handleExportCsv = () => {
    if (!dataset) return;
    const csv = exportRowsToCsv(dataset, filteredRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${dataset.name.toLowerCase().replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Lattice
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Workspace views">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Dataset Schema Inspector */}
        <div className="flex-1 overflow-y-auto border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Dataset Fields</span>
            {dataset && (
              <span className="font-mono tabular-nums">{dataset.columns.length}</span>
            )}
          </div>

          {dataset ? (
            <ul className="mt-3 space-y-1.5">
              {dataset.columns.map((col) => (
                <li
                  key={col.key}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <span className="truncate text-slate-700 dark:text-slate-300" title={col.label}>
                    {col.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {col.type === 'number' ? '123' : col.type === 'date' ? 'Cal' : 'Abc'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-400">No dataset loaded.</p>
          )}
        </div>

        {/* Sidebar Bottom Controls */}
        <div className="border-t border-slate-200 p-3 space-y-1 dark:border-slate-800">
          {dataset && !dataset.isStarter && (
            <button
              type="button"
              onClick={() => handleLoadDataset(DEFAULT_STARTER_DATASET)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Starter Data</span>
            </button>
          )}
          {dataset && (
            <button
              type="button"
              onClick={() => {
                setDataset(null);
                setActiveFilter(null);
                setSearchQuery('');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Dataset</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Contextual Breadcrumb on left, 1–2 primary actions on right */}
        <header className="flex h-14 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap shrink-0">
                {activeNavLabel}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {dataset ? dataset.name : 'No Dataset Loaded'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {dataset && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Data
            </button>
          </div>
        </header>

        {/* Workspace Toolbar: Metadata + Search + Cross-Filter Status */}
        {dataset && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/70 px-4 py-2.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {filteredRows.length} of {dataset.rows.length} rows
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {dataset.columns.length} fields
              </span>
              {dataset.isStarter && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    Starter dataset (click Import Data to load yours)
                  </span>
                </>
              )}
              {activeFilter && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setActiveFilter(null)}
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <span>
                      Filtered: {activeFilter.column} = {activeFilter.value}
                    </span>
                    <X className="h-3 w-3" />
                  </button>
                </>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter rows..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          {!dataset ? (
            <div className="mx-auto mt-12 max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Ready for Your Data
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Paste CSV, tab-delimited spreadsheet rows, or JSON to generate interactive charts, cross-tab pivots, and an editable data grid, or load the starter dataset to preview every chart type.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import Data
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadDataset(DEFAULT_STARTER_DATASET)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Load Starter Dataset
                </button>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[1400px]">
              {activeTab === 'overview' && (
                <OverviewCanvas
                  dataset={dataset}
                  filteredRows={filteredRows}
                  mapping={mapping}
                  activeFilter={activeFilter}
                  onSelectCategory={handleSelectCategory}
                  onChangeMapping={(patch) =>
                    setMapping((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}
              {activeTab === 'studio' && (
                <ChartStudioView
                  dataset={dataset}
                  filteredRows={filteredRows}
                  mapping={mapping}
                  activeFilter={activeFilter}
                  onSelectCategory={handleSelectCategory}
                  onChangeMapping={(patch) =>
                    setMapping((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}
              {activeTab === 'pivot' && (
                <PivotMatrixView
                  dataset={dataset}
                  filteredRows={filteredRows}
                  onSelectCategory={handleSelectCategory}
                />
              )}
              {activeTab === 'grid' && (
                <DataGridView
                  dataset={dataset}
                  filteredRows={filteredRows}
                  onUpdateCell={handleUpdateCell}
                  onAddRow={handleAddRow}
                  onDeleteRow={handleDeleteRow}
                />
              )}
            </div>
          )}
        </main>
      </div>

      <ImportDataModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleLoadDataset}
      />
    </div>
  );
}
