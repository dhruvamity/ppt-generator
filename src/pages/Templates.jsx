import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Maximize2, Plus, Search, Sparkles, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { THEMES, THEME_GROUPS, themeGroup } from '../utils/themeConfig';
import { DESIGN_LAYOUTS, hasSignatureLayout } from '../utils/teachingDesign.js';
import DesignThumbnail, { PreviewViews } from '../components/Generator/DesignThumbnail';

const BUILT_IN_THEMES = Object.entries(THEMES).map(([id, theme]) => ({ ...theme, id }));
const FEATURED_IDS = ['opennote-journal', 'chronicle-proof', 'evergrid-pine', 'linear-obsidian'];

export default function Templates() {
    const savedThemes = useStore((state) => state.savedThemes);
    const setThemeId = useStore((state) => state.setThemeId);
    const setLayoutId = useStore((state) => state.setLayoutId);
    const searchQuery = useStore((state) => state.searchQuery);
    const setSearchQuery = useStore((state) => state.setSearchQuery);
    const navigate = useNavigate();

    const [view, setView] = useState('question');
    const [layout, setLayout] = useState(() => useStore.getState().layoutId || 'modern-sidebar');
    const [inspectTheme, setInspectTheme] = useState(null);
    const [inspectView, setInspectView] = useState('question');

    useEffect(() => {
        if (!inspectTheme) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setInspectTheme(null);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [inspectTheme]);

    const applyTheme = (id) => {
        setThemeId(id);
        setLayoutId(layout);
        navigate('/generator');
    };

    const matches = (theme) =>
        `${theme.name} ${theme.description || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase());

    const groups = [
        ...THEME_GROUPS.filter((group) => group.id !== 'all').map((group) => [
            `${group.name} · ${group.hint}`,
            BUILT_IN_THEMES.filter((theme) => themeGroup(theme) === group.id),
        ]),
        ['Your custom themes', savedThemes],
    ];

    const featured = FEATURED_IDS.map((id) => ({ ...THEMES[id], id })).filter(Boolean);

    return (
        <main className="flex-1 max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop pt-24 pb-16">
            <div className="max-w-2xl mb-8">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-2">
                    The teaching collection
                </p>
                <h1 className="font-display text-3xl md:text-4xl font-semibold text-on-surface tracking-tight mb-3">
                    Clear slides. More room to solve.
                </h1>
                <p className="text-on-surface-variant leading-relaxed">
                    Choose a curated design with your lesson in view. Inspect real question, title, and workspace canvases before applying.
                </p>
            </div>

            {/* Filter & View Bar */}
            <div className="hairline-card flex flex-wrap items-center gap-4 justify-between mb-10 p-4">
                <PreviewViews value={view} onChange={setView} />
                <label className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
                    Layout
                    <select
                        aria-label="Layout"
                        value={layout}
                        onChange={(event) => {
                            setLayout(event.target.value);
                            setLayoutId(event.target.value);
                        }}
                        className="bg-surface-container-low rounded-lg px-2.5 py-1.5 text-xs font-medium text-on-surface border border-outline-variant"
                    >
                        {DESIGN_LAYOUTS.map((item) => (
                            <option value={item.id} key={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center gap-2 border border-outline-variant bg-surface-container-low/50 rounded-lg px-3 py-1.5">
                    <Search size={14} className="text-outline" />
                    <input
                        aria-label="Search designs"
                        placeholder="Search designs…"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        className="bg-transparent outline-none text-xs w-44 text-on-surface placeholder:text-outline"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            aria-label="Clear design search"
                            onClick={() => setSearchQuery('')}
                            className="text-outline hover:text-on-surface"
                        >
                            <X size={13} />
                        </button>
                    )}
                </label>
            </div>

            {/* Featured Notion Editorial Strip */}
            {!searchQuery.trim() && (
                <section className="mb-12">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Sparkles size={16} className="text-primary" />
                            <h2 className="font-headline-md text-lg font-semibold text-on-surface">
                                Featured Signature Editions
                            </h2>
                        </div>
                        <span className="font-mono text-xs text-outline">NEW COMPOSITIONS</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {featured.map((theme) => (
                            <div
                                key={theme.id}
                                className="hairline-card overflow-hidden flex flex-col justify-between group hover:border-primary transition-colors"
                            >
                                <div className="relative">
                                    <DesignThumbnail theme={theme} layoutId={layout} view={view} />
                                    <button
                                        type="button"
                                        aria-label={`Inspect ${theme.name}`}
                                        onClick={() => {
                                            setInspectTheme(theme);
                                            setInspectView(view);
                                        }}
                                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-surface/90 border border-outline-variant text-on-surface opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:border-primary"
                                    >
                                        <Maximize2 size={13} />
                                    </button>
                                </div>
                                <div className="p-3.5 flex items-center justify-between gap-2 border-t border-outline-variant">
                                    <div className="min-w-0">
                                        <p className="font-semibold text-xs text-on-surface truncate">{theme.name}</p>
                                        <p className="font-mono text-[10px] text-outline uppercase">Signature</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => applyTheme(theme.id)}
                                        className="px-2.5 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container shrink-0"
                                    >
                                        Use
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Full Categorized Collection */}
            {groups.map(
                ([title, items]) =>
                    items.some(matches) && (
                        <section key={title} className="mb-10">
                            <h2 className="font-headline-md text-lg font-semibold text-on-surface mb-4">{title}</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {items.filter(matches).map((theme) => (
                                    <div
                                        key={theme.id}
                                        className="group hairline-card overflow-hidden hover:border-primary hover:shadow-card transition-all flex flex-col"
                                    >
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => applyTheme(theme.id)}
                                                className="w-full text-left block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                            >
                                                <DesignThumbnail theme={theme} layoutId={layout} view={view} />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={`Inspect ${theme.name}`}
                                                onClick={() => {
                                                    setInspectTheme(theme);
                                                    setInspectView(view);
                                                }}
                                                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-surface/90 border border-outline-variant text-on-surface opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:border-primary"
                                            >
                                                <Maximize2 size={14} />
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => applyTheme(theme.id)}
                                            className="p-4 text-left flex-1 flex flex-col justify-between"
                                        >
                                            <div className="flex justify-between items-center gap-2">
                                                <h3 className="font-semibold text-sm text-on-surface flex items-center gap-2 group-hover:text-primary transition-colors">
                                                    {theme.name}
                                                    {theme.isDefault && (
                                                        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                                            Default
                                                        </span>
                                                    )}
                                                </h3>
                                                <ArrowUpRight size={16} className="text-primary shrink-0" />
                                            </div>
                                            <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                                                {theme.description ||
                                                    (hasSignatureLayout(theme)
                                                        ? 'Original collection · Signature layout'
                                                        : 'Original collection · Flexible layouts')}
                                            </p>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ),
            )}

            {!groups.some(([, items]) => items.some(matches)) && (
                <p role="status" className="py-12 text-center text-on-surface-variant">
                    No designs match “{searchQuery}”. Try another name or colour.
                </p>
            )}

            <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
                <Plus size={18} />
                Create your own colour theme
            </Link>

            {/* Quick Enlarge Modal */}
            {inspectTheme && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="inspect-theme-title"
                    onClick={() => setInspectTheme(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface border border-outline-variant rounded-2xl w-full max-w-4xl overflow-hidden shadow-card flex flex-col"
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant">
                            <div>
                                <h2 id="inspect-theme-title" className="font-headline-md text-lg font-semibold text-on-surface">
                                    {inspectTheme.name}
                                </h2>
                                <p className="text-xs text-on-surface-variant">{inspectTheme.description}</p>
                            </div>
                            <button
                                type="button"
                                aria-label="Close inspection dialog"
                                onClick={() => setInspectTheme(null)}
                                className="p-2 rounded-lg hover:bg-surface-container-low text-on-surface-variant"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-6 bg-surface-container-low flex flex-col gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <PreviewViews value={inspectView} onChange={setInspectView} />
                                <button
                                    type="button"
                                    onClick={() => applyTheme(inspectTheme.id)}
                                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                                >
                                    Open in Generator →
                                </button>
                            </div>
                            <div className="rounded-xl overflow-hidden shadow-card border border-outline-variant">
                                <DesignThumbnail theme={inspectTheme} layoutId={layout} view={inspectView} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
