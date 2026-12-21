import React, { useState } from 'react';
import { Download, FileSpreadsheet, PackageCheck, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import ThemeSelector from '../components/Generator/ThemeSelector';
import SlideConfigPanel from '../components/Generator/SlideConfigPanel';
import PresentationOptions from '../components/Generator/PresentationOptions';
import RawTextInput from '../components/Generator/RawTextInput';
import SlidePreview from '../components/Generator/SlidePreview';
import UpgradeButton from '../components/Generator/UpgradeButton';
import { Plate, PlateHead, TrackBar, StatusChip } from '../components/ui/Plate';
import { SegmentedControl } from '../components/ui/Controls';
import { useStore, DEFAULT_THEME_ID } from '../store/useStore';
import { THEMES } from '../utils/themeConfig';

export default function Generator() {
    const activeSlides = useStore((state) => state.activeSlides);
    const presentationMotion = useStore((state) => state.presentationMotion);
    const setPresentationMotion = useStore((state) => state.setPresentationMotion);
    const pptxMode = useStore((state) => state.pptxMode);
    const setPptxMode = useStore((state) => state.setPptxMode);

    const [exportStatus, setExportStatus] = useState('');
    const [exportProgress, setExportProgress] = useState(0);
    const [perPage, setPerPage] = useState(4);
    const [includeAnswers, setIncludeAnswers] = useState(false);
    const [studioView, setStudioView] = useState('split');

    const handleExport = async (format) => {
        const state = useStore.getState();
        const {
            config: currentConfig,
            activeSlides: currentSlides,
            themeId: currentTheme,
            layoutId: currentLayout,
            savedThemes,
            presentationMotion: currentMotion,
            pptxMode: currentPptxMode,
            logActivity,
        } = state;

        if (exportStatus || !currentSlides?.length) return;
        const printWindow = format === 'print' ? window.open('', '_blank') : null;
        if (format === 'print' && !printWindow) {
            toast.error('Allow pop-ups to open the handout print dialog.');
            return;
        }
        if (printWindow) printWindow.opener = null;

        setExportStatus('Preparing export…');
        setExportProgress(18);

        try {
            const themeData =
                THEMES[currentTheme] || savedThemes.find((t) => t.id === currentTheme) || THEMES[DEFAULT_THEME_ID];

            if (format === 'handout' || format === 'print') {
                const [{ offlineKatexCss }, { downloadHandout }] = await Promise.all([
                    import('../utils/exportKatexAssets.js'),
                    import('../utils/handoutExport.js'),
                ]);
                setExportProgress(85);
                downloadHandout(currentConfig, currentSlides, { perPage, includeAnswers }, offlineKatexCss, printWindow);
                logActivity('export', `Generated ${format === 'print' ? 'PDF print' : 'handout'}`, `${currentSlides.length} items`);
            } else if (format === 'pptx') {
                const { loadExportAssets } = await import('../utils/exportAssets.js');
                const exportAssets = await loadExportAssets();
                const { exportPowerPoint } = await import('../utils/powerPointExport.js');
                await exportPowerPoint(
                    currentConfig,
                    currentSlides,
                    themeData,
                    currentLayout,
                    exportAssets,
                    (index, total) => {
                        setExportStatus(`Rendering slide ${index} of ${total}…`);
                        setExportProgress(Math.round((index / Math.max(1, total)) * 90) + 10);
                    },
                    { mode: currentPptxMode },
                );
                logActivity(
                    'export',
                    `Exported PowerPoint (${currentPptxMode === 'editable' ? 'Native' : 'Snapshot'})`,
                    `${currentSlides.length} items`,
                );
            } else {
                const [{ loadExportAssets }, { exportToRevealJS }] = await Promise.all([
                    import('../utils/exportAssets.js'),
                    import('../utils/exportRevealJS.js'),
                ]);
                setExportProgress(80);
                exportToRevealJS(currentConfig, currentSlides, themeData, currentLayout, await loadExportAssets(), {
                    motionPreset: currentMotion,
                });
                logActivity('export', 'Exported HTML presentation', `${currentMotion} motion`);
            }
            state.saveCurrentDeck();
            setExportProgress(100);
            if (!printWindow) toast.success('Download ready.');
        } catch (error) {
            printWindow?.close();
            console.error('Export Error:', error);
            toast.error(`Export failed: ${error.message}`);
        } finally {
            setExportStatus('');
            setTimeout(() => setExportProgress(0), 600);
        }
    };

    return (
        <main className="flex-1 max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop pt-24 pb-16 flex flex-col lg:flex-row gap-gutter">
            {/* Sidebar Configuration */}
            <aside className="w-full lg:w-[340px] shrink-0 flex flex-col gap-5">
                <div className="hairline-card p-5 flex flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto custom-scrollbar">
                    <ThemeSelector />
                    <SlideConfigPanel />
                    <PresentationOptions />

                    {/* Dark ow-plate Format & Export Instrument */}
                    <Plate theme="dark" hue="#2563eb" radius={16} padding="16px" glow={0.18}>
                        <PlateHead
                            theme="dark"
                            hue="#2563eb"
                            icon={PackageCheck}
                            title="Format & Export"
                            right={
                                <StatusChip theme="dark" hue={exportStatus ? '#38bdf8' : '#10b981'} pulse={Boolean(exportStatus)}>
                                    {exportStatus ? 'Exporting' : `${activeSlides?.length || 0} items`}
                                </StatusChip>
                            }
                        />

                        <div className="mt-4 flex flex-col gap-3.5">
                            {/* Presentation Motion Preset */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex justify-between items-center text-[11px] font-mono text-white/65">
                                    <span>Reveal Motion</span>
                                    <span className="uppercase">{presentationMotion}</span>
                                </div>
                                <SegmentedControl
                                    theme="dark"
                                    label="Reveal presentation motion style"
                                    value={presentationMotion}
                                    onChange={setPresentationMotion}
                                    options={[
                                        { value: 'clean', label: 'Clean' },
                                        { value: 'course', label: 'Course' },
                                        { value: 'stem', label: 'STEM' },
                                        { value: 'editorial', label: 'Editorial' },
                                    ]}
                                />
                            </div>

                            {/* PPTX Mode Toggle */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex justify-between items-center text-[11px] font-mono text-white/65">
                                    <span>PPTX Engine</span>
                                    <span className="uppercase">
                                        {pptxMode === 'editable' ? 'Native shapes' : 'High-DPI image'}
                                    </span>
                                </div>
                                <SegmentedControl
                                    theme="dark"
                                    label="PowerPoint export fidelity mode"
                                    value={pptxMode}
                                    onChange={setPptxMode}
                                    options={[
                                        { value: 'editable', label: 'Editable' },
                                        { value: 'snapshot', label: 'Snapshot' },
                                    ]}
                                />
                            </div>

                            {exportProgress > 0 && (
                                <TrackBar theme="dark" hue="#38bdf8" value={exportProgress} height={5} />
                            )}

                            <div className="flex flex-col gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => handleExport('html')}
                                    disabled={Boolean(exportStatus) || !activeSlides?.length}
                                    className="w-full flex items-center justify-center gap-2 bg-primary-container hover:bg-primary text-white disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 rounded-xl font-label-md text-xs font-semibold transition-all shadow-sm"
                                >
                                    <Download size={15} />
                                    Download HTML Presentation
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleExport('pptx')}
                                    disabled={Boolean(exportStatus) || !activeSlides?.length}
                                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white disabled:opacity-40 px-4 py-2.5 text-xs font-semibold transition-colors"
                                >
                                    <FileSpreadsheet size={15} />
                                    Download PowerPoint (.pptx)
                                </button>
                            </div>

                            {exportStatus && (
                                <p role="status" className="font-mono text-[11px] text-sky-300 text-center">
                                    {exportStatus}
                                </p>
                            )}
                        </div>
                    </Plate>

                    <details className="rounded-xl border border-outline-variant bg-surface-container-low/40 p-3 text-sm">
                        <summary className="cursor-pointer font-medium text-xs text-on-surface flex items-center gap-2">
                            <Printer size={14} className="text-outline" />
                            Printable handout & PDF
                        </summary>
                        <label className="mt-3 flex justify-between items-center gap-2 text-xs text-on-surface-variant">
                            Questions per page
                            <select
                                value={perPage}
                                onChange={(event) => setPerPage(Number(event.target.value))}
                                className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs text-on-surface"
                            >
                                {[2, 4, 6].map((count) => (
                                    <option key={count}>{count}</option>
                                ))}
                            </select>
                        </label>
                        <label className="mt-2 flex items-center gap-2 text-xs text-on-surface-variant">
                            <input
                                type="checkbox"
                                checked={includeAnswers}
                                onChange={(event) => setIncludeAnswers(event.target.checked)}
                                className="accent-primary"
                            />
                            Include answer key
                        </label>
                        <button
                            type="button"
                            onClick={() => handleExport('handout')}
                            disabled={Boolean(exportStatus) || !activeSlides?.some((slide) => !slide.kind)}
                            className="mt-3 w-full rounded-lg border border-outline-variant bg-surface-container-lowest hover:border-primary p-2 text-xs font-semibold text-primary disabled:opacity-50"
                        >
                            Download print-ready handout
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('print')}
                            disabled={Boolean(exportStatus) || !activeSlides?.some((slide) => !slide.kind)}
                            className="mt-2 w-full rounded-lg border border-outline-variant bg-surface-container-lowest hover:border-primary p-2 text-xs font-semibold text-primary disabled:opacity-50"
                        >
                            Print or save handout as PDF
                        </button>
                    </details>

                    <div className="rounded-xl border border-outline-variant bg-surface-container-low/50 p-3">
                        <p className="text-[11px] font-medium text-on-surface-variant mb-1">
                            Need unlimited batch runs & priority formatting?
                        </p>
                        <UpgradeButton compact />
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col gap-6 min-w-0">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                        <span className="font-mono text-xs uppercase tracking-wider text-outline">Studio View</span>
                    </div>
                    <SegmentedControl
                        theme="light"
                        label="Generator workspace mode"
                        value={studioView}
                        onChange={setStudioView}
                        options={[
                            { value: 'split', label: 'Compose & Preview' },
                            { value: 'compose', label: 'Source Only' },
                            { value: 'preview', label: 'Slides Focus' },
                        ]}
                    />
                </div>

                {studioView !== 'preview' && <RawTextInput />}
                {studioView !== 'compose' && <SlidePreview gridMode={studioView === 'preview'} />}
            </div>
        </main>
    );
}
