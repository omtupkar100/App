import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Home,
  LayoutGrid,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppLang, Translations } from '../lib/i18n';
import {
  appendSheetRow,
  createSpreadsheet,
  deleteSheetRow,
  extractSpreadsheetId,
  fetchSheetValues,
  fetchSpreadsheetMeta,
  rowsToCsv,
  SheetsApiError,
  SpreadsheetMeta,
  updateSheetRow,
} from '../lib/sheetsApi';
import {
  loadRecentSheets,
  RecentSheetRef,
  removeRecentSheet,
  saveRecentSheet,
} from '../lib/recentSheets';
import { ConfirmModal } from './ConfirmModal';
import { CreateSheetModal } from './CreateSheetModal';
import { RowEditorSheet } from './RowEditorSheet';

type NavTab = 'home' | 'sheet' | 'account';
type ViewMode = 'cards' | 'table';

interface PendingConfirm {
  kind: 'add' | 'edit' | 'delete' | 'headers' | 'removeRecent';
  title: string;
  description: string;
  previewItems?: Array<{ label: string; value: string }>;
  destructive?: boolean;
  confirmLabel: string;
  payload: {
    values?: string[];
    rowNumber1Based?: number;
    rowIndex0Based?: number;
    recentId?: string;
  };
}

interface WorkspaceViewProps {
  user: User;
  token: string;
  lang: AppLang;
  t: Translations;
  onToggleLang: () => void;
  onSignOut: () => void;
  onAuthExpired: () => void;
}

export function WorkspaceView({
  user,
  token,
  lang,
  t,
  onToggleLang,
  onSignOut,
  onAuthExpired,
}: WorkspaceViewProps) {
  const [navTab, setNavTab] = useState<NavTab>('home');
  const [recentSheets, setRecentSheets] = useState<RecentSheetRef[]>(() =>
    loadRecentSheets()
  );

  // Open existing sheet input
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  // Active spreadsheet state
  const [meta, setMeta] = useState<SpreadsheetMeta | null>(null);
  const [activeTabTitle, setActiveTabTitle] = useState<string | null>(null);
  const [rawValues, setRawValues] = useState<string[][]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [loadingValues, setLoadingValues] = useState(false);
  const [apiError, setApiError] = useState<{ message: string; isAuth: boolean } | null>(
    null
  );

  // Viewing/filtering
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'table' : 'cards'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & sheets
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editorState, setEditorState] = useState<{
    open: boolean;
    mode: 'add' | 'edit' | 'headers';
    rowNumber1Based?: number;
    initialValues: string[];
  }>({ open: false, mode: 'add', initialValues: [] });

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [mutating, setMutating] = useState(false);

  // Subtle transient status banner
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'error' } | null>(
    null
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof SheetsApiError && err.status === 401) {
        setApiError({ message: t.sessionExpired, isAuth: true });
        return;
      }
      const message =
        err instanceof Error && err.message ? err.message : 'Unable to reach Google Sheets.';
      setApiError({ message, isAuth: false });
    },
    [t.sessionExpired]
  );

  const loadTabData = useCallback(
    async (spreadsheetId: string, tabTitle: string) => {
      setLoadingValues(true);
      setApiError(null);
      try {
        const values = await fetchSheetValues(spreadsheetId, tabTitle, token);
        setRawValues(values);
      } catch (err) {
        setRawValues([]);
        handleApiError(err);
      } finally {
        setLoadingValues(false);
      }
    },
    [token, handleApiError]
  );

  const openSpreadsheet = useCallback(
    async (spreadsheetId: string) => {
      setLoadingMeta(true);
      setApiError(null);
      setSearchQuery('');
      setNavTab('sheet');
      try {
        const nextMeta = await fetchSpreadsheetMeta(spreadsheetId, token);
        setMeta(nextMeta);
        setRecentSheets(saveRecentSheet(nextMeta.spreadsheetId, nextMeta.title));
        const firstTab = nextMeta.sheets[0]?.title ?? null;
        setActiveTabTitle(firstTab);
        if (firstTab) {
          await loadTabData(nextMeta.spreadsheetId, firstTab);
        } else {
          setRawValues([]);
        }
      } catch (err) {
        setMeta(null);
        setActiveTabTitle(null);
        setRawValues([]);
        handleApiError(err);
      } finally {
        setLoadingMeta(false);
      }
    },
    [token, loadTabData, handleApiError]
  );

  const handleOpenByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(sheetUrlInput);
    if (!id) {
      setUrlError(t.invalidSheetUrl);
      return;
    }
    setUrlError(null);
    setSheetUrlInput('');
    await openSpreadsheet(id);
  };

  const handleSelectTab = async (tabTitle: string) => {
    if (!meta || tabTitle === activeTabTitle) return;
    setActiveTabTitle(tabTitle);
    setSearchQuery('');
    await loadTabData(meta.spreadsheetId, tabTitle);
  };

  const handleCreateSheet = async (
    title: string,
    tabName: string,
    columns: string[]
  ) => {
    setCreatingSheet(true);
    setCreateError(null);
    try {
      const createdMeta = await createSpreadsheet(title, tabName, columns, token);
      setCreateOpen(false);
      setMeta(createdMeta);
      setRecentSheets(saveRecentSheet(createdMeta.spreadsheetId, createdMeta.title));
      const firstTab = createdMeta.sheets[0]?.title ?? null;
      setActiveTabTitle(firstTab);
      setNavTab('sheet');
      setSearchQuery('');
      setToast({ text: t.successCreated, tone: 'success' });
      if (firstTab) {
        await loadTabData(createdMeta.spreadsheetId, firstTab);
      } else {
        setRawValues([]);
      }
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        setCreateOpen(false);
        setApiError({ message: t.sessionExpired, isAuth: true });
        return;
      }
      setCreateError(
        err instanceof Error ? err.message : 'Could not create spreadsheet.'
      );
    } finally {
      setCreatingSheet(false);
    }
  };

  // Derived headers & rows from live sheet values
  const maxCols = useMemo(() => {
    let max = 0;
    for (const row of rawValues) {
      if (row.length > max) max = row.length;
    }
    return max;
  }, [rawValues]);

  const headers = useMemo(() => {
    if (rawValues.length === 0) return [];
    const firstRow = rawValues[0] ?? [];
    const len = Math.max(firstRow.length, maxCols);
    return Array.from({ length: len }, (_, idx) => firstRow[idx] ?? '');
  }, [rawValues, maxCols]);

  const dataRows = useMemo(() => {
    if (rawValues.length <= 1) return [];
    return rawValues.slice(1).map((cells, idx) => ({
      rowIndex0Based: idx + 1,
      rowNumber1Based: idx + 2,
      cells: Array.from({ length: headers.length }, (_, cIdx) => cells[cIdx] ?? ''),
    }));
  }, [rawValues, headers.length]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataRows;
    return dataRows.filter((row) =>
      row.cells.some((cell) => cell.toLowerCase().includes(q))
    );
  }, [dataRows, searchQuery]);

  const activeTabMeta = useMemo(
    () => meta?.sheets.find((s) => s.title === activeTabTitle) ?? null,
    [meta, activeTabTitle]
  );

  // Trigger Add / Edit / Headers editor
  const openAddEditor = () => {
    if (!meta || !activeTabTitle) {
      setCreateOpen(true);
      return;
    }
    if (headers.length === 0) {
      setEditorState({ open: true, mode: 'headers', initialValues: [] });
      return;
    }
    setEditorState({
      open: true,
      mode: 'add',
      initialValues: Array(headers.length).fill(''),
    });
  };

  const openEditEditor = (rowNumber1Based: number, cells: string[]) => {
    setEditorState({
      open: true,
      mode: 'edit',
      rowNumber1Based,
      initialValues: [...cells],
    });
  };

  const handleEditorSubmit = (values: string[]) => {
    if (!meta || !activeTabTitle) return;
    setEditorState((prev) => ({ ...prev, open: false }));

    if (editorState.mode === 'headers') {
      setPendingConfirm({
        kind: 'headers',
        title: t.confirmSetupHeadersTitle,
        description: t.confirmSetupHeadersDesc(activeTabTitle),
        previewItems: values.map((val, idx) => ({
          label: t.colFallback(idx),
          value: val,
        })),
        confirmLabel: t.confirm,
        payload: { values },
      });
      return;
    }

    const previewItems = values.map((val, idx) => ({
      label: headers[idx]?.trim() || t.colFallback(idx),
      value: val,
    }));

    if (editorState.mode === 'add') {
      setPendingConfirm({
        kind: 'add',
        title: t.confirmAddTitle,
        description: t.confirmAddDesc(activeTabTitle),
        previewItems,
        confirmLabel: t.addRow,
        payload: { values },
      });
      return;
    }

    if (editorState.mode === 'edit' && editorState.rowNumber1Based) {
      setPendingConfirm({
        kind: 'edit',
        title: t.confirmEditTitle,
        description: t.confirmEditDesc(editorState.rowNumber1Based, activeTabTitle),
        previewItems,
        confirmLabel: t.save,
        payload: { values, rowNumber1Based: editorState.rowNumber1Based },
      });
    }
  };

  const requestDeleteRow = (
    rowNumber1Based: number,
    rowIndex0Based: number,
    cells: string[]
  ) => {
    if (!activeTabTitle) return;
    const previewItems = cells
      .slice(0, 5)
      .map((val, idx) => ({
        label: headers[idx]?.trim() || t.colFallback(idx),
        value: val,
      }));
    setPendingConfirm({
      kind: 'delete',
      title: t.confirmDeleteTitle,
      description: t.confirmDeleteDesc(rowNumber1Based, activeTabTitle),
      previewItems,
      destructive: true,
      confirmLabel: t.delete,
      payload: { rowNumber1Based, rowIndex0Based },
    });
  };

  const requestRemoveRecent = (item: RecentSheetRef) => {
    setPendingConfirm({
      kind: 'removeRecent',
      title: t.confirmRemoveRecentTitle,
      description: t.confirmRemoveRecentDesc(item.title),
      destructive: true,
      confirmLabel: t.delete,
      payload: { recentId: item.id },
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const { kind, payload } = pendingConfirm;

    if (kind === 'removeRecent' && payload.recentId) {
      setRecentSheets(removeRecentSheet(payload.recentId));
      setPendingConfirm(null);
      return;
    }

    if (!meta || !activeTabTitle) {
      setPendingConfirm(null);
      return;
    }

    setMutating(true);
    try {
      if (kind === 'headers' && payload.values) {
        await updateSheetRow(
          meta.spreadsheetId,
          activeTabTitle,
          1,
          payload.values,
          token
        );
        setToast({ text: t.successUpdated, tone: 'success' });
      } else if (kind === 'add' && payload.values) {
        await appendSheetRow(meta.spreadsheetId, activeTabTitle, payload.values, token);
        setToast({ text: t.successAdded, tone: 'success' });
      } else if (
        kind === 'edit' &&
        payload.values &&
        payload.rowNumber1Based !== undefined
      ) {
        await updateSheetRow(
          meta.spreadsheetId,
          activeTabTitle,
          payload.rowNumber1Based,
          payload.values,
          token
        );
        setToast({ text: t.successUpdated, tone: 'success' });
      } else if (
        kind === 'delete' &&
        payload.rowIndex0Based !== undefined &&
        activeTabMeta
      ) {
        await deleteSheetRow(
          meta.spreadsheetId,
          activeTabMeta.sheetId,
          payload.rowIndex0Based,
          token
        );
        setToast({ text: t.successDeleted, tone: 'success' });
      }

      setPendingConfirm(null);
      await loadTabData(meta.spreadsheetId, activeTabTitle);
    } catch (err) {
      setPendingConfirm(null);
      if (err instanceof SheetsApiError && err.status === 401) {
        setApiError({ message: t.sessionExpired, isAuth: true });
      } else {
        setToast({
          text: err instanceof Error ? err.message : 'Operation failed.',
          tone: 'error',
        });
      }
    } finally {
      setMutating(false);
    }
  };

  const handleExportCsv = () => {
    if (!meta || !activeTabTitle || headers.length === 0) return;
    const csv = rowsToCsv(
      headers,
      filteredRows.map((r) => r.cells)
    );
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeTitle = `${meta.title}-${activeTabTitle}`.replace(/[^a-zA-Z0-9-_]+/g, '_');
    link.download = `${safeTitle}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatDate = (timestamp: number) => {
    try {
      return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-US', {
        dateStyle: 'medium',
      }).format(new Date(timestamp));
    } catch {
      return '';
    }
  };

  const userInitial = (user.displayName || user.email || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="min-h-dvh flex flex-col bg-[#f6f7f9] text-slate-900">
      {/* Top Bar (3-zone on desktop, compact 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e4e7ec] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
        <button
          type="button"
          onClick={() => setNavTab('home')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0f7b55] rounded-md"
        >
          {t.appName}
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setNavTab('home')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              navTab === 'home'
                ? 'border-[#0f7b55] text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => setNavTab('sheet')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              navTab === 'sheet'
                ? 'border-[#0f7b55] text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t.navSheet}
          </button>
          <button
            type="button"
            onClick={() => setNavTab('account')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              navTab === 'account'
                ? 'border-[#0f7b55] text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t.navAccount}
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#0f7b55] text-white text-xs sm:text-sm font-semibold hover:bg-[#0b5e41] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.createNewSheet}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {/* Session Expired / Auth Banner */}
        {apiError?.isAuth && (
          <div
            role="alert"
            className="mb-6 rounded-2xl bg-red-50 border border-red-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{apiError.message}</p>
            </div>
            <button
              type="button"
              onClick={onAuthExpired}
              className="min-h-[44px] px-5 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t.reconnectGoogle}
            </button>
          </div>
        )}

        {/* HOME VIEW */}
        {navTab === 'home' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Open Existing Sheet */}
              <section className="lg:col-span-7 bg-white rounded-2xl border border-[#e4e7ec] p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">
                    {t.openSheetTitle}
                  </h1>
                  <form
                    onSubmit={handleOpenByUrl}
                    className="mt-4 flex flex-col sm:flex-row gap-2.5"
                  >
                    <div className="relative flex-1">
                      <FolderOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={sheetUrlInput}
                        onChange={(e) => {
                          setSheetUrlInput(e.target.value);
                          setUrlError(null);
                        }}
                        placeholder={t.openSheetPlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-[#d0d5dd] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loadingMeta}
                      className="min-h-[48px] px-6 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {t.openSheetButton}
                    </button>
                  </form>
                  {urlError && (
                    <p className="mt-2.5 text-sm text-red-700">{urlError}</p>
                  )}
                </div>
              </section>

              {/* Quick Create Card */}
              <section className="lg:col-span-5 bg-[#ecf8f3] rounded-2xl border border-[#d1eee2] p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {t.createNewSheet}
                  </h2>
                  <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                    {t.createSheetSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreateError(null);
                    setCreateOpen(true);
                  }}
                  className="mt-4 min-h-[48px] w-full px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.createNewSheet}</span>
                </button>
              </section>
            </div>

            {/* Recent Sheets */}
            <section>
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  {t.recentSheetsTitle}
                </h2>
                {recentSheets.length > 0 && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    {recentSheets.length}
                  </span>
                )}
              </div>

              {recentSheets.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#e4e7ec] px-6 py-12 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#f6f7f9] text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {t.noRecentSheets}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    {t.noRecentSheetsDesc}
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#e4e7ec] divide-y divide-[#e4e7ec] overflow-hidden">
                  {recentSheets.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-[#f6f7f9]/70 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => openSpreadsheet(item.id)}
                        className="flex-1 min-w-0 flex items-center gap-3.5 text-left min-h-[44px]"
                      >
                        <span className="w-10 h-10 rounded-xl bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center shrink-0">
                          <Table2 className="w-5 h-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900 truncate">
                            {item.title}
                          </span>
                          <span className="block text-xs text-slate-500 mt-0.5 tabular-nums truncate">
                            {t.lastOpened} · {formatDate(item.lastOpenedAt)}
                          </span>
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openSpreadsheet(item.id)}
                          className="min-h-[40px] px-3.5 rounded-lg text-xs font-semibold text-[#0f7b55] hover:bg-[#ecf8f3] transition-colors whitespace-nowrap"
                        >
                          {t.openAgain}
                        </button>
                        <button
                          type="button"
                          onClick={() => requestRemoveRecent(item)}
                          aria-label={t.removeRecent}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SHEET VIEW */}
        {navTab === 'sheet' && (
          <div className="space-y-5">
            {loadingMeta ? (
              <div className="space-y-4">
                <div className="h-8 w-64 rounded-lg bg-slate-200/80 animate-pulse" />
                <div className="h-11 w-full rounded-xl bg-slate-200/70 animate-pulse" />
                <div className="h-48 w-full rounded-2xl bg-white border border-[#e4e7ec] animate-pulse" />
              </div>
            ) : !meta ? (
              <div className="bg-white rounded-2xl border border-[#e4e7ec] px-6 py-14 text-center">
                {apiError && !apiError.isAuth ? (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-3">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {apiError.message}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setNavTab('home')}
                      className="mt-5 min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                    >
                      {t.backToHome}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-[#f6f7f9] text-slate-400 flex items-center justify-center mx-auto mb-3">
                      <FileSpreadsheet className="w-6 h-6" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {t.noSheetSelectedTitle}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                      {t.noSheetSelectedDesc}
                    </p>
                    <button
                      type="button"
                      onClick={() => setNavTab('home')}
                      className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] transition-colors"
                    >
                      {t.backToHome}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                {/* Sheet Title & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                      {meta.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1 tabular-nums">
                      <span>
                        {dataRows.length} {t.rowsLabel}
                      </span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        {headers.length} {t.colsLabel}
                      </span>
                      {activeTabTitle && (
                        <>
                          <span className="mx-2" aria-hidden="true">
                            ·
                          </span>
                          <span>{activeTabTitle}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTabTitle) loadTabData(meta.spreadsheetId, activeTabTitle);
                      }}
                      disabled={loadingValues}
                      aria-label={t.refresh}
                      className="min-h-[42px] px-3.5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${loadingValues ? 'animate-spin' : ''}`}
                      />
                      <span className="hidden sm:inline">{t.refresh}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={headers.length === 0}
                      className="min-h-[42px] px-3.5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">{t.exportCsv}</span>
                    </button>
                    <a
                      href={meta.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-3.5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span className="hidden sm:inline">{t.openInSheets}</span>
                    </a>
                    <button
                      type="button"
                      onClick={openAddEditor}
                      className="min-h-[42px] px-4 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{headers.length === 0 ? t.setupHeadersAction : t.addRow}</span>
                    </button>
                  </div>
                </div>

                {/* Sheet Tabs (dynamically fetched from spreadsheet metadata) */}
                {meta.sheets.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
                    {meta.sheets.map((tab) => {
                      const active = tab.title === activeTabTitle;
                      return (
                        <button
                          key={tab.sheetId}
                          type="button"
                          onClick={() => handleSelectTab(tab.title)}
                          className={`min-h-[40px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-[#e4e7ec] text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {tab.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Search & View Switcher */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#e4e7ec] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                    />
                  </div>

                  <div className="inline-flex p-1 rounded-xl bg-white border border-[#e4e7ec] self-start sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        viewMode === 'cards'
                          ? 'bg-[#ecf8f3] text-[#0f7b55]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      {t.viewCards}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        viewMode === 'table'
                          ? 'bg-[#ecf8f3] text-[#0f7b55]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Table2 className="w-3.5 h-3.5" />
                      {t.viewTable}
                    </button>
                  </div>
                </div>

                {/* Inline Error State */}
                {apiError && !apiError.isAuth && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-red-50 border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <p className="text-sm text-red-800">{apiError.message}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTabTitle) loadTabData(meta.spreadsheetId, activeTabTitle);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 whitespace-nowrap"
                    >
                      {t.retry}
                    </button>
                  </div>
                )}

                {/* Sheet Data Content */}
                {loadingValues ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-24 rounded-2xl bg-white border border-[#e4e7ec] animate-pulse"
                      />
                    ))}
                  </div>
                ) : headers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e4e7ec] px-6 py-14 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center mx-auto mb-3">
                      <Table2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {t.setupHeadersTitle}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                      {t.setupHeadersDesc}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditorState({ open: true, mode: 'headers', initialValues: [] })
                      }
                      className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] transition-colors"
                    >
                      {t.setupHeadersAction}
                    </button>
                  </div>
                ) : dataRows.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e4e7ec] px-6 py-14 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center mx-auto mb-3">
                      <Plus className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {t.emptySheetTitle}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                      {t.emptySheetDesc}
                    </p>
                    <button
                      type="button"
                      onClick={openAddEditor}
                      className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      {t.addRow}
                    </button>
                  </div>
                ) : filteredRows.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e4e7ec] px-6 py-12 text-center">
                    <p className="text-sm text-slate-600">{t.noSearchMatches}</p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="mt-4 min-h-[40px] px-4 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {t.clearSearch}
                    </button>
                  </div>
                ) : viewMode === 'cards' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredRows.map((row) => (
                      <article
                        key={row.rowNumber1Based}
                        className="bg-white rounded-2xl border border-[#e4e7ec] p-4 sm:p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs text-slate-500 tabular-nums">
                                {t.rowLabel} #{row.rowNumber1Based}
                              </p>
                              <h3 className="text-base font-semibold text-slate-900 mt-0.5 break-words">
                                {row.cells[0] || '—'}
                              </h3>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  openEditEditor(row.rowNumber1Based, row.cells)
                                }
                                aria-label={t.editRow}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-[#0f7b55] hover:bg-[#ecf8f3] transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requestDeleteRow(
                                    row.rowNumber1Based,
                                    row.rowIndex0Based,
                                    row.cells
                                  )
                                }
                                aria-label={t.deleteRow}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {headers.length > 1 && (
                            <dl className="divide-y divide-[#e4e7ec] border-t border-[#e4e7ec]">
                              {headers.slice(1).map((colHeader, idx) => (
                                <div
                                  key={`${colHeader}-${idx}`}
                                  className="py-2 flex items-baseline justify-between gap-4 text-sm"
                                >
                                  <dt className="text-slate-500 shrink-0 max-w-[42%] truncate">
                                    {colHeader.trim() || t.colFallback(idx + 1)}
                                  </dt>
                                  <dd className="text-slate-900 font-medium text-right break-words tabular-nums">
                                    {row.cells[idx + 1] || '—'}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#e4e7ec] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e4e7ec] bg-[#f6f7f9]/80">
                            <th className="py-3 px-4 font-semibold text-slate-500 whitespace-nowrap w-14">
                              #
                            </th>
                            {headers.map((header, idx) => (
                              <th
                                key={`${header}-${idx}`}
                                className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap"
                              >
                                {header.trim() || t.colFallback(idx)}
                              </th>
                            ))}
                            <th className="py-3 px-4 font-semibold text-slate-500 whitespace-nowrap text-right w-28">
                              {t.edit}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e7ec]">
                          {filteredRows.map((row) => (
                            <tr
                              key={row.rowNumber1Based}
                              className="hover:bg-[#f6f7f9]/60 transition-colors"
                            >
                              <td className="py-3 px-4 text-slate-400 tabular-nums whitespace-nowrap">
                                {row.rowNumber1Based}
                              </td>
                              {row.cells.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="py-3 px-4 text-slate-900 tabular-nums whitespace-nowrap max-w-[260px] truncate"
                                >
                                  {cell || '—'}
                                </td>
                              ))}
                              <td className="py-2 px-3 whitespace-nowrap text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openEditEditor(row.rowNumber1Based, row.cells)
                                    }
                                    aria-label={t.editRow}
                                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-[#0f7b55] hover:bg-[#ecf8f3] transition-colors"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      requestDeleteRow(
                                        row.rowNumber1Based,
                                        row.rowIndex0Based,
                                        row.cells
                                      )
                                    }
                                    aria-label={t.deleteRow}
                                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ACCOUNT VIEW */}
        {navTab === 'account' && (
          <div className="max-w-xl mx-auto space-y-5">
            <section className="bg-white rounded-2xl border border-[#e4e7ec] p-5 sm:p-6">
              <h1 className="text-lg font-semibold text-slate-900">{t.accountTitle}</h1>
              <div className="mt-5 flex items-center gap-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || user.email || 'Google user'}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-[#e4e7ec] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#ecf8f3] text-[#0f7b55] font-bold text-lg flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-base font-semibold text-slate-900 truncate">
                    {user.displayName || user.email}
                  </p>
                  <p className="text-sm text-slate-500 truncate">{user.email}</p>
                  <p className="text-xs text-[#0f7b55] font-medium mt-1">
                    {t.accountConnected}
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#e4e7ec] divide-y divide-[#e4e7ec]">
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {t.languageLabel}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'hi' ? 'हिंदी सक्रिय है' : 'English active'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="min-h-[42px] px-4 rounded-xl border border-[#e4e7ec] bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
                </button>
              </div>

              <div className="p-5">
                <p className="text-xs text-slate-500 leading-relaxed">{t.privacyNote}</p>
              </div>
            </section>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full min-h-[48px] px-5 rounded-xl border border-red-200 bg-white text-red-700 text-sm font-semibold hover:bg-red-50 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              {t.signOut}
            </button>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Navigation (Android Material-inspired, 64px height) */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e4e7ec] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => setNavTab('home')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              navTab === 'home' ? 'text-[#0f7b55]' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-none">{t.navHome}</span>
          </button>

          <button
            type="button"
            onClick={() => setNavTab('sheet')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              navTab === 'sheet' ? 'text-[#0f7b55]' : 'text-slate-500'
            }`}
          >
            <Table2 className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-none">{t.navSheet}</span>
          </button>

          <button
            type="button"
            onClick={openAddEditor}
            className="h-full min-h-[44px] flex flex-col items-center justify-center gap-1 text-slate-700"
          >
            <Plus className="w-5 h-5 text-[#0f7b55]" />
            <span className="text-[11px] font-medium leading-none">{t.navAdd}</span>
          </button>

          <button
            type="button"
            onClick={() => setNavTab('account')}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
              navTab === 'account' ? 'text-[#0f7b55]' : 'text-slate-500'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-none">{t.navAccount}</span>
          </button>
        </div>
      </nav>

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg flex items-center gap-3 max-w-[92vw] animate-sheet-up ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : 'bg-slate-900 text-white'
          }`}
        >
          <span className="truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t.close}
            className="text-white/80 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create New Sheet Modal */}
      <CreateSheetModal
        open={createOpen}
        lang={lang}
        t={t}
        creating={creatingSheet}
        error={createError}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateSheet}
      />

      {/* Row / Header Editor Bottom Sheet */}
      <RowEditorSheet
        open={editorState.open}
        mode={editorState.mode}
        headers={headers}
        initialValues={editorState.initialValues}
        rowNumber={editorState.rowNumber1Based}
        t={t}
        onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
        onSubmit={handleEditorSubmit}
      />

      {/* Mandatory Confirmation Dialog for Every Mutation / Delete */}
      <ConfirmModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ''}
        description={pendingConfirm?.description ?? ''}
        previewItems={pendingConfirm?.previewItems}
        destructive={pendingConfirm?.destructive}
        confirmLabel={pendingConfirm?.confirmLabel ?? t.confirm}
        cancelLabel={t.cancel}
        busy={mutating}
        onConfirm={executeConfirmedAction}
        onCancel={() => {
          if (!mutating) setPendingConfirm(null);
        }}
      />
    </div>
  );
}
