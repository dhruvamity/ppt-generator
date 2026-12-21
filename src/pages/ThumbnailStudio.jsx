import React, { useRef, useState } from 'react';
import { Download, Eye, ImagePlus, PackageCheck, RotateCcw, Sliders, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useStore } from '../store/useStore';
import { THUMBNAIL_TEMPLATES, THUMBNAIL_FIELDS, DEFAULT_THUMBNAIL, thumbnailAccent } from '../utils/thumbnailDesign.js';
import { downloadBlob } from '../utils/download.js';
import '@fontsource/inter/latin-900.css';
import '@fontsource/roboto-slab/latin-900.css';
import ThumbnailSvg from '../components/Thumbnail/ThumbnailSvg';
import { Plate, PlateHead, StatusChip, TrackBar } from '../components/ui/Plate';
import { RulerSlider, SegmentedControl } from '../components/ui/Controls';

const inputClass =
    'w-full bg-surface-container-low/60 border border-outline-variant rounded-lg px-2.5 py-2 text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest transition-all';
const labelClass = 'font-label-sm text-xs font-semibold text-on-surface-variant block mb-1';
const SUBJECT_FILTERS = [
    ['any', 'All'],
    ['maths', 'Maths'],
    ['cat', 'CAT'],
    ['aptitude', 'Aptitude'],
];

function ThumbnailPlacementPreview({ template, data, showSafeZone }) {
    return (
        <div className="flex flex-wrap items-start gap-4">
            {[
                { label: 'Home feed', width: 320 },
                { label: 'Sidebar', width: 168 },
            ].map(({ label, width }) => (
                <figure key={label} className="max-w-full" style={{ width }}>
                    <div className="relative overflow-hidden rounded-lg border border-outline-variant">
                        <ThumbnailSvg template={template} data={data} />
                        {showSafeZone && (
                            <div
                                aria-hidden="true"
                                className="absolute bottom-0 right-0 border-l border-t border-dashed border-white bg-black/25"
                                style={{ width: '11.72%', height: '11.11%' }}
                            />
                        )}
                        <span
                            aria-hidden="true"
                            className="absolute bottom-[4%] right-[3%] rounded bg-black/90 px-[2%] py-[1%] text-[10px] font-semibold leading-none text-white"
                        >
                            12:34
                        </span>
                    </div>
                    <figcaption className="mt-1.5 font-mono text-[11px] text-on-surface-variant">
                        {label} · {width} px
                    </figcaption>
                </figure>
            ))}
        </div>
    );
}

export default function ThumbnailStudio() {
    const thumbnail = useStore((state) => state.thumbnail) || DEFAULT_THUMBNAIL;
    const setThumbnail = useStore((state) => state.setThumbnail);
    const setThumbnailPhotoAdjust = useStore((state) => state.setThumbnailPhotoAdjust);
    const photoHref = useStore((state) => state.thumbnailPhoto);
    const setThumbnailPhoto = useStore((state) => state.setThumbnailPhoto);
    const logActivity = useStore((state) => state.logActivity);

    const [filter, setFilter] = useState('any');
    const [busy, setBusy] = useState(false);
    const [series, setSeries] = useState({ first: '', last: '' });
    const [seriesProgress, setSeriesProgress] = useState({ label: '', pct: 0 });
    const [showSafeZone, setShowSafeZone] = useState(true);
    const [compareOriginal, setCompareOriginal] = useState(false);
    const [jpgQuality, setJpgQuality] = useState('0.95');
    const [lastSizeKb, setLastSizeKb] = useState(null);
    const svgRef = useRef(null);

    const template = THUMBNAIL_TEMPLATES.find((item) => item.id === thumbnail.templateId) || THUMBNAIL_TEMPLATES[0];
    const photo = {
        ...DEFAULT_THUMBNAIL.photo,
        brightness: 100,
        warmth: 0,
        saturation: 100,
        ...(thumbnail.photo || {}),
    };
    const data = {
        ...thumbnail,
        photo,
        photoHref,
        compareOriginal,
    };
    const visible = THUMBNAIL_TEMPLATES.filter((item) => filter === 'any' || item.subject === filter || item.subject === 'any');

    const onUpload = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return toast.error('Upload a PNG, JPG or WebP image.');
        if (file.size > 12 * 1024 * 1024) return toast.error('Keep the photo under 12 MB.');
        const reader = new FileReader();
        reader.onload = () => {
            setThumbnailPhoto(reader.result);
            toast.success('Photo added. Use the sliders to frame and grade it.');
        };
        reader.onerror = () => toast.error('The photo could not be read.');
        reader.readAsDataURL(file);
    };

    const onDownload = async (format) => {
        if (!svgRef.current) return;
        setBusy(true);
        try {
            const { renderThumbnailJpg, renderThumbnailPng } = await import('../utils/thumbnailExport.js');
            const blob =
                format === 'jpg'
                    ? await renderThumbnailJpg(svgRef.current, Number(jpgQuality))
                    : await renderThumbnailPng(svgRef.current);
            setLastSizeKb(Math.round(blob.size / 1024));
            downloadBlob(
                blob,
                `${thumbnail.chapter || 'thumbnail'}-lecture-${thumbnail.lecture || '0'}.${format}`.replace(/[^\w.-]+/g, '-'),
            );
            logActivity('thumbnail', `Exported ${format.toUpperCase()} thumbnail`, `${Math.round(blob.size / 1024)} KB`);
            toast.success(`Thumbnail downloaded (1280 × 720 ${format.toUpperCase()}).`);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setBusy(false);
        }
    };

    const onDownloadSeries = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            const { downloadThumbnailSeries } = await import('../components/Thumbnail/thumbnailSeries.jsx');
            await downloadThumbnailSeries(template, data, series.first, series.last, (done, total) =>
                setSeriesProgress({ label: `Rendering ${done} of ${total}`, pct: Math.round((done / Math.max(1, total)) * 100) }),
            );
            logActivity('thumbnail', 'Exported thumbnail ZIP series', `Lec ${series.first}-${series.last}`);
            toast.success('Thumbnail series downloaded.');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setBusy(false);
            setSeriesProgress({ label: '', pct: 0 });
        }
    };

    const resetPhoto = () => {
        setThumbnailPhotoAdjust({
            ...DEFAULT_THUMBNAIL.photo,
            brightness: 100,
            warmth: 0,
            saturation: 100,
        });
    };

    return (
        <main className="flex-1 max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop pt-24 pb-16 flex flex-col lg:flex-row gap-gutter">
            <aside className="w-full lg:w-[340px] shrink-0 flex flex-col gap-5">
                <div className="hairline-card p-5 flex flex-col gap-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto custom-scrollbar">
                    {/* Photo & Framing Instrument */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider font-semibold">
                                Teacher Photo & Tone
                            </h3>
                            {photoHref && (
                                <button
                                    type="button"
                                    onPointerDown={() => setCompareOriginal(true)}
                                    onPointerUp={() => setCompareOriginal(false)}
                                    onPointerLeave={() => setCompareOriginal(false)}
                                    onBlur={() => setCompareOriginal(false)}
                                    onKeyDown={(e) => {
                                        if (e.key === ' ' || e.key === 'Enter') setCompareOriginal(true);
                                    }}
                                    onKeyUp={() => setCompareOriginal(false)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-outline-variant bg-surface-container-low text-[10px] font-mono font-semibold text-on-surface hover:border-primary"
                                >
                                    <Eye size={11} />
                                    {compareOriginal ? 'Original' : 'Hold Compare'}
                                </button>
                            )}
                        </div>
                        <p className="text-xs text-on-surface-variant">
                            A cutout PNG looks best. Double-click any slider to reset; processed locally.
                        </p>
                        <div className="flex gap-2">
                            <label className="flex-1 flex items-center justify-center gap-2 cursor-pointer bg-primary text-on-primary px-3 py-2 rounded-lg text-xs font-semibold hover:bg-primary-container focus-within:outline focus-within:outline-2 focus-within:outline-primary transition-colors">
                                <ImagePlus size={15} />
                                {photoHref ? 'Replace photo' : 'Upload photo'}
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="sr-only"
                                    onChange={onUpload}
                                    aria-label="Upload teacher photo"
                                />
                            </label>
                            {photoHref && (
                                <button
                                    type="button"
                                    onClick={() => setThumbnailPhoto(null)}
                                    className="p-2 rounded-lg border border-outline-variant text-on-surface-variant hover:text-error hover:border-error"
                                    aria-label="Remove photo"
                                >
                                    <Trash2 size={15} />
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Photo fit">
                            {[
                                ['cover', 'Fill the frame'],
                                ['contain', 'Cutout, feet down'],
                            ].map(([value, name]) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={photo.fit === value}
                                    onClick={() => setThumbnailPhotoAdjust({ fit: value })}
                                    className={`px-2 py-2 rounded-lg text-xs border transition-colors ${
                                        photo.fit === value
                                            ? 'border-primary bg-primary/10 text-primary font-semibold'
                                            : 'border-outline-variant text-on-surface-variant hover:border-outline'
                                    }`}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>

                        {/* Dark ow-plate Editor Sliders HUD */}
                        <Plate theme="dark" hue="#38bdf8" radius={14} padding="14px" glow={0.14}>
                            <PlateHead
                                theme="dark"
                                hue="#38bdf8"
                                icon={Sliders}
                                title="Framing & Grade"
                                right={
                                    <button
                                        type="button"
                                        onClick={resetPhoto}
                                        className="inline-flex items-center gap-1 font-mono text-[10px] text-sky-300 hover:text-white"
                                    >
                                        <RotateCcw size={10} /> Reset
                                    </button>
                                }
                            />
                            <div className="mt-3 flex flex-col gap-3">
                                <RulerSlider
                                    theme="dark"
                                    hue="#38bdf8"
                                    label="Zoom"
                                    min={1}
                                    max={2.5}
                                    step={0.05}
                                    defaultValue={1}
                                    value={photo.zoom}
                                    valueText={`${Number(photo.zoom).toFixed(2)}×`}
                                    onChange={(v) => setThumbnailPhotoAdjust({ zoom: v })}
                                />
                                <RulerSlider
                                    theme="dark"
                                    hue="#38bdf8"
                                    label="Move left / right"
                                    min={-1}
                                    max={1}
                                    step={0.05}
                                    defaultValue={0}
                                    centerMarker
                                    value={photo.x}
                                    valueText={Number(photo.x).toFixed(2)}
                                    onChange={(v) => setThumbnailPhotoAdjust({ x: v })}
                                />
                                <RulerSlider
                                    theme="dark"
                                    hue="#38bdf8"
                                    label="Move up / down"
                                    min={-1}
                                    max={1}
                                    step={0.05}
                                    defaultValue={0}
                                    centerMarker
                                    value={photo.y}
                                    valueText={Number(photo.y).toFixed(2)}
                                    onChange={(v) => setThumbnailPhotoAdjust({ y: v })}
                                />
                                <RulerSlider
                                    theme="dark"
                                    hue="#f59e0b"
                                    label="Brightness"
                                    min={70}
                                    max={135}
                                    step={1}
                                    defaultValue={100}
                                    value={photo.brightness}
                                    valueText={`${Math.round(photo.brightness)}%`}
                                    onChange={(v) => setThumbnailPhotoAdjust({ brightness: v })}
                                />
                                <RulerSlider
                                    theme="dark"
                                    hue="#f59e0b"
                                    label="Warmth"
                                    min={-40}
                                    max={40}
                                    step={2}
                                    defaultValue={0}
                                    centerMarker
                                    railGradient="linear-gradient(90deg, #60a5fa, #e4e4e7, #f59e0b)"
                                    value={photo.warmth}
                                    valueText={photo.warmth > 0 ? `+${photo.warmth}` : `${photo.warmth}`}
                                    onChange={(v) => setThumbnailPhotoAdjust({ warmth: v })}
                                />
                                <RulerSlider
                                    theme="dark"
                                    hue="#34d399"
                                    label="Saturation"
                                    min={50}
                                    max={150}
                                    step={2}
                                    defaultValue={100}
                                    value={photo.saturation}
                                    valueText={`${Math.round(photo.saturation)}%`}
                                    onChange={(v) => setThumbnailPhotoAdjust({ saturation: v })}
                                />
                            </div>
                        </Plate>
                    </div>

                    {/* Text Fields */}
                    <div className="border-t border-outline-variant pt-4 flex flex-col gap-3">
                        <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider font-semibold">Text</h3>
                        {THUMBNAIL_FIELDS.map((field) => (
                            <div key={field.key}>
                                <label htmlFor={`thumb-${field.key}`} className={labelClass}>
                                    {field.label}
                                </label>
                                <input
                                    id={`thumb-${field.key}`}
                                    list={field.suggestions ? `thumb-${field.key}-options` : undefined}
                                    value={thumbnail[field.key] ?? ''}
                                    placeholder={field.placeholder}
                                    onChange={(event) => setThumbnail({ [field.key]: event.target.value })}
                                    className={inputClass}
                                />
                                {field.suggestions && (
                                    <datalist id={`thumb-${field.key}-options`}>
                                        {field.suggestions.map((option) => (
                                            <option key={option} value={option} />
                                        ))}
                                    </datalist>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Brand Style */}
                    <div className="border-t border-outline-variant pt-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="thumb-accent" className={labelClass}>
                                Brand accent
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    id="thumb-accent"
                                    type="color"
                                    value={thumbnail.accent || thumbnailAccent(template.id)}
                                    onChange={(event) => setThumbnail({ accent: event.target.value })}
                                />
                                {thumbnail.accent && (
                                    <button
                                        type="button"
                                        className="text-xs font-medium text-primary hover:underline"
                                        onClick={() => setThumbnail({ accent: '' })}
                                    >
                                        Reset
                                    </button>
                                )}
                            </div>
                        </div>
                        <label className={labelClass}>
                            Title font
                            <select
                                value={thumbnail.font || ''}
                                onChange={(event) => setThumbnail({ font: event.target.value })}
                                className={inputClass}
                            >
                                <option value="">Template default</option>
                                <option value="inter">Inter</option>
                                <option value="roboto-slab">Roboto Slab</option>
                            </select>
                        </label>
                        <p className="text-[11px] text-on-surface-variant">
                            Wrap one title word in <code className="font-mono">*asterisks*</code> to underline it.
                        </p>
                    </div>

                    {/* Format Save Plate */}
                    <Plate theme="dark" hue="#2563eb" radius={16} padding="15px" glow={0.16}>
                        <PlateHead
                            theme="dark"
                            hue="#2563eb"
                            icon={PackageCheck}
                            title="Format & Save"
                            right={
                                <StatusChip theme="dark" hue={lastSizeKb && lastSizeKb < 2048 ? '#10b981' : '#38bdf8'}>
                                    {lastSizeKb ? `${lastSizeKb} KB` : '1280×720'}
                                </StatusChip>
                            }
                        />
                        <div className="mt-3 flex flex-col gap-3">
                            <div>
                                <div className="flex justify-between text-[11px] font-mono text-white/65 mb-1.5">
                                    <span>JPG Quality</span>
                                    <span>{Math.round(Number(jpgQuality) * 100)}%</span>
                                </div>
                                <SegmentedControl
                                    theme="dark"
                                    label="JPG compression quality"
                                    value={jpgQuality}
                                    onChange={setJpgQuality}
                                    options={[
                                        { value: '0.95', label: '95%' },
                                        { value: '0.85', label: '85%' },
                                        { value: '0.75', label: '75%' },
                                    ]}
                                />
                            </div>

                            {lastSizeKb !== null && (
                                <div>
                                    <div className="flex justify-between text-[10px] font-mono text-white/65 mb-1">
                                        <span>YouTube 2 MB Budget</span>
                                        <span>{((lastSizeKb / 2048) * 100).toFixed(0)}%</span>
                                    </div>
                                    <TrackBar
                                        theme="dark"
                                        hue={lastSizeKb < 2000 ? '#10b981' : '#ef4444'}
                                        value={Math.min(100, (lastSizeKb / 2048) * 100)}
                                        height={5}
                                    />
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => onDownload('png')}
                                disabled={busy}
                                className="w-full flex items-center justify-center gap-2 bg-primary-container hover:bg-primary text-white disabled:opacity-50 px-4 py-2.5 rounded-xl font-label-md text-xs font-semibold transition-colors"
                            >
                                <Download size={15} />
                                {busy ? 'Rendering…' : 'Download PNG · 1280 × 720'}
                            </button>
                            <button
                                type="button"
                                onClick={() => onDownload('jpg')}
                                disabled={busy}
                                className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50 transition-colors"
                            >
                                <Download size={15} />
                                Download JPG · under 2 MB
                            </button>
                        </div>
                    </Plate>

                    {/* Lecture Series */}
                    <form onSubmit={onDownloadSeries} className="border-t border-outline-variant pt-4 space-y-3">
                        <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider font-semibold">
                            Lecture Series ZIP
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                ['first', 'First lecture'],
                                ['last', 'Last lecture'],
                            ].map(([key, label]) => (
                                <label className={labelClass} key={key}>
                                    {label}
                                    <input
                                        type="number"
                                        min="1"
                                        max="999"
                                        required
                                        value={series[key]}
                                        onChange={(event) => setSeries({ ...series, [key]: event.target.value })}
                                        className={inputClass}
                                    />
                                </label>
                            ))}
                        </div>
                        {seriesProgress.pct > 0 && <TrackBar theme="light" hue="#2563eb" value={seriesProgress.pct} height={6} />}
                        <button
                            type="submit"
                            disabled={busy}
                            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest hover:border-primary px-4 py-2.5 text-xs font-semibold text-on-surface disabled:opacity-50"
                        >
                            Download JPG series · ZIP
                        </button>
                        {seriesProgress.label && (
                            <p className="font-mono text-[11px] text-primary" role="status">
                                {seriesProgress.label}
                            </p>
                        )}
                    </form>
                </div>
            </aside>

            <div className="flex-1 flex flex-col gap-8 min-w-0">
                <section>
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                        <div>
                            <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-1">
                                Thumbnail studio
                            </p>
                            <h1 className="font-display text-2xl md:text-3xl font-semibold text-on-surface tracking-tight">
                                {template.name}
                            </h1>
                            <p className="text-sm text-on-surface-variant mt-1">{template.description}</p>
                        </div>
                    </div>
                    <div className="hairline-card overflow-hidden shadow-card bg-surface-container-low">
                        <ThumbnailSvg template={template} data={data} svgRef={svgRef} />
                    </div>
                </section>

                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-headline-md text-lg font-semibold text-on-surface">YouTube preview</h2>
                        <label className="flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer">
                            <input
                                type="checkbox"
                                checked={showSafeZone}
                                onChange={(event) => setShowSafeZone(event.target.checked)}
                                className="accent-primary"
                            />
                            Show duration safe zone
                        </label>
                    </div>
                    <ThumbnailPlacementPreview template={template} data={data} showSafeZone={showSafeZone} />
                </section>

                <section>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <h2 className="font-headline-md text-lg font-semibold text-on-surface">Pick a design</h2>
                        <div className="flex gap-1" role="radiogroup" aria-label="Filter designs by subject">
                            {SUBJECT_FILTERS.map(([value, name]) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={filter === value}
                                    onClick={() => setFilter(value)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                                        filter === value
                                            ? 'bg-primary text-on-primary border-primary'
                                            : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary'
                                    }`}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        {visible.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={item.id === template.id}
                                onClick={() => setThumbnail({ templateId: item.id })}
                                className={`text-left rounded-xl border overflow-hidden bg-surface hover:border-primary transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                                    item.id === template.id ? 'border-primary ring-2 ring-primary/25' : 'border-outline-variant'
                                }`}
                            >
                                <div inert aria-hidden="true" className="pointer-events-none">
                                    <ThumbnailSvg template={item} data={data} />
                                </div>
                                <div className="p-3 border-t border-outline-variant/60">
                                    <p className="font-semibold text-sm text-on-surface">{item.name}</p>
                                    <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{item.description}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}
