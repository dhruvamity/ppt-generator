import React, { useEffect, useState } from 'react';
import { Palette, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useStore } from '../../store/useStore';
import LiveSlidePreview from '../Generator/LiveSlidePreview';
import { SegmentedControl } from '../ui/Controls';

const THEME_PRESETS = [
    {
        id: 'opennote',
        label: 'Opennote Cream',
        bgColor: '#FAF8F5',
        cyan: '#004AC6',
        purple: '#006A61',
        gold: '#B45309',
        textWhite: '#161718',
    },
    {
        id: 'chronicle',
        label: 'Chronicle Slate',
        bgColor: '#F3F4F6',
        cyan: '#1D4ED8',
        purple: '#4338CA',
        gold: '#92400E',
        textWhite: '#0F172A',
    },
    {
        id: 'evergrid',
        label: 'Evergrid Pine',
        bgColor: '#0E1C14',
        cyan: '#6EE7B7',
        purple: '#34D399',
        gold: '#FCD34D',
        textWhite: '#F1F5F4',
    },
    {
        id: 'obsidian',
        label: 'Linear Obsidian',
        bgColor: '#0E0E0F',
        cyan: '#60A5FA',
        purple: '#A78BFA',
        gold: '#FBBF24',
        textWhite: '#F4F4F5',
    },
];

const SAMPLE_QUESTION = {
    index: 0,
    badge: 'Q.1',
    qText: 'If $\\gcd(a, b) = 13$ and $a : b = 15 : 11$, what is $a - b$?',
    options: [
        { label: 'a', text: '39' },
        { label: 'b', text: '52' },
        { label: 'c', text: '65' },
        { label: 'd', text: '78' },
    ],
    answer: '(b)',
};

const stripHash = (hex) => String(hex || '').replace('#', '').toUpperCase();

function isLightHex(hex) {
    const clean = stripHash(hex);
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

export default function ThemeBuilderModal({ isOpen, onClose }) {
    const addSavedTheme = useStore((state) => state.addSavedTheme);
    const logActivity = useStore((state) => state.logActivity);

    const [name, setName] = useState('My Custom Theme');
    const [bgColor, setBgColor] = useState('#0E0E0F');
    const [cyan, setCyan] = useState('#60A5FA');
    const [purple, setPurple] = useState('#A78BFA');
    const [gold, setGold] = useState('#FBBF24');
    const [textWhite, setTextWhite] = useState('#F4F4F5');
    const [previewView, setPreviewView] = useState('title');

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const cleanName = name.trim() || 'My Custom Theme';
    const isLightBg = isLightHex(bgColor);

    const mockTheme = {
        name: cleanName,
        bgColor: stripHash(bgColor),
        cyan: stripHash(cyan),
        purple: stripHash(purple),
        gold: stripHash(gold),
        tealDecor: stripHash(isLightBg ? bgColor : purple),
        bgCard: stripHash(bgColor),
        textWhite: stripHash(textWhite),
        textBlack: isLightBg ? stripHash(textWhite) : '111827',
        decorPurple: stripHash(purple),
    };

    const mockConfig = {
        mainTitle1: cleanName,
        mainTitle2: 'Edition',
        pill1: 'PREVIEW',
        pill2: 'LIVE',
        footer: 'DECKFUL STUDIO TEMPLATE',
    };

    const applyPreset = (preset) => {
        setName(preset.label);
        setBgColor(preset.bgColor);
        setCyan(preset.cyan);
        setPurple(preset.purple);
        setGold(preset.gold);
        setTextWhite(preset.textWhite);
    };

    const handleSave = () => {
        const themeId = `custom-${Date.now()}`;
        addSavedTheme({ ...mockTheme, id: themeId });
        logActivity('theme', `Created theme "${cleanName}"`, `#${mockTheme.bgColor}`);
        toast.success(`Saved "${cleanName}"`);
        onClose();
    };

    const swatches = [
        ['Background', bgColor, setBgColor],
        ['Primary Accent', cyan, setCyan],
        ['Secondary Accent', purple, setPurple],
        ['Highlight Gold', gold, setGold],
        ['Slide Text', textWhite, setTextWhite],
    ];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-builder-heading"
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-surface border border-outline-variant rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col shadow-card"
            >
                <div className="flex justify-between items-center px-6 py-4 border-b border-outline-variant sticky top-0 bg-surface/95 backdrop-blur-sm z-10">
                    <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            <Palette size={17} />
                        </span>
                        <div>
                            <h2 id="theme-builder-heading" className="font-headline-md text-lg font-semibold text-on-surface">
                                Theme Builder
                            </h2>
                            <p className="text-xs text-on-surface-variant">
                                Customize palette tokens or start from an editorial preset.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Close theme builder"
                        onClick={onClose}
                        className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 flex flex-col lg:flex-row gap-7">
                    {/* Controls */}
                    <div className="flex flex-col gap-5 w-full lg:w-[310px] shrink-0">
                        <div>
                            <span className="font-mono text-[11px] text-outline uppercase tracking-wider block mb-2">
                                Curated Starters
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                                {THEME_PRESETS.map((preset) => (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => applyPreset(preset)}
                                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest hover:border-primary text-left text-xs font-medium text-on-surface transition-colors"
                                    >
                                        <span
                                            className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                                            style={{
                                                background: `linear-gradient(135deg, ${preset.bgColor} 55%, ${preset.cyan} 55%)`,
                                            }}
                                        />
                                        <span className="truncate">{preset.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="custom-theme-name"
                                className="font-mono text-[11px] text-outline uppercase tracking-wider"
                            >
                                Theme Name
                            </label>
                            <input
                                id="custom-theme-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {swatches.map(([label, hex, setter], idx) => (
                                <label
                                    key={label}
                                    className={`flex items-center justify-between gap-2 p-2 rounded-lg border border-outline-variant bg-surface-container-lowest cursor-pointer hover:border-outline ${
                                        idx === swatches.length - 1 ? 'col-span-2' : ''
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <span className="text-[11px] font-medium text-on-surface-variant block truncate">
                                            {label}
                                        </span>
                                        <span className="font-mono text-[11px] font-semibold text-on-surface uppercase tabular-nums-strict">
                                            {hex}
                                        </span>
                                    </div>
                                    <input
                                        type="color"
                                        aria-label={label}
                                        value={hex}
                                        onChange={(e) => setter(e.target.value)}
                                        className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                                    />
                                </label>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleSave}
                            className="flex justify-center items-center gap-2 bg-primary text-on-primary font-label-md text-sm font-semibold py-2.5 rounded-lg hover:bg-primary-container transition-colors"
                        >
                            <Save size={16} /> Save Theme
                        </button>
                    </div>

                    {/* Live Preview */}
                    <div className="flex-1 flex flex-col gap-3 bg-surface-container-low rounded-xl border border-outline-variant p-4">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] uppercase tracking-wider text-outline">
                                Live 16:9 Slide Preview
                            </span>
                            <SegmentedControl
                                theme="light"
                                label="Slide preview type"
                                value={previewView}
                                onChange={setPreviewView}
                                options={[
                                    { value: 'title', label: 'Title' },
                                    { value: 'question', label: 'Question' },
                                ]}
                            />
                        </div>
                        <div className="flex-1 flex items-center justify-center py-2">
                            <div className="w-full max-w-xl shadow-card rounded-lg overflow-hidden">
                                <LiveSlidePreview
                                    theme={mockTheme}
                                    type={previewView}
                                    config={mockConfig}
                                    questionData={previewView === 'question' ? SAMPLE_QUESTION : undefined}
                                    thumbnail
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
