import React, { useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Dataset } from '../types/data';
import { parseRawInput } from '../utils/dataEngine';

interface ImportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (dataset: Dataset) => void;
}

export const ImportDataModal: React.FC<ImportDataModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [name, setName] = useState('Custom Dataset');
  const [rawText, setRawText] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseRawInput(rawText, name);
  }, [rawText, name]);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setFileError(null);
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File exceeds 5 MB limit.');
      return;
    }
    const text = await file.text();
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    if (baseName) setName(baseName);
    setRawText(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview?.dataset) return;
    onImport(preview.dataset);
    setRawText('');
    setFileError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-dialog-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="import-dialog-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Import Structured Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste CSV, spreadsheet tab-delimited rows, or JSON array of objects
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Dataset Title
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Q4 Sales Performance"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>

            <div className="flex flex-col justify-end">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFile(f);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-blue-400"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload .csv, .tsv, or .json
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Data Input
            </span>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => {
                setFileError(null);
                setRawText(e.target.value);
              }}
              placeholder={`Month,Category,Revenue,Orders\n2026-01,Hardware,42500,140\n2026-02,Software,68200,310`}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </label>

          {fileError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {fileError}
            </p>
          )}

          {preview?.error && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {preview.error}
            </p>
          )}

          {preview?.dataset && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  Detected Schema
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {preview.dataset.rows.length} rows · {preview.dataset.columns.length} columns
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                {preview.dataset.columns.map((c) => (
                  <span key={c.key} className="font-mono">
                    {c.key}{' '}
                    <span className="text-slate-400">
                      ({c.type === 'number' ? 'num' : c.type === 'date' ? 'date' : 'text'})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!preview?.dataset}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Load Into Dashboard
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
