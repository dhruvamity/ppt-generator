import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Command,
    CornerDownLeft,
    FilePlus2,
    FolderOpen,
    Image as ImageIcon,
    LayoutDashboard,
    Palette,
    Search,
    Sparkles,
    SwatchBook,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useStore } from '../../store/useStore.js';
import { THEMES } from '../../utils/themeConfig.js';

/**
 * Keyboard-accessible Command Palette (Cmd/Ctrl+K) inspired by shadcn/ui Command and Raycast.
 */
export default function CommandPalette({ open, onClose, returnFocusRef }) {
    const navigate = useNavigate();
    const inputRef = useRef(null);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    const {
        recentDecks,
        savedThemes,
        loadDeck,
        clearGeneratorState,
        loadExample,
        setThemeId,
        themeId,
    } = useStore();

    useEffect(() => {
        if (open) {
            setQuery('');
            setActiveIndex(0);
            const id = requestAnimationFrame(() => inputRef.current?.focus());
            return () => cancelAnimationFrame(id);
        }
        return undefined;
    }, [open]);

    const items = useMemo(() => {
        const navItems = [
            { id: 'nav-dashboard', group: 'Navigate', label: 'Workspace Dashboard', hint: 'Decks, folders & themes', kbd: 'G D', icon: LayoutDashboard, run: () => navigate('/dashboard') },
            { id: 'nav-generator', group: 'Navigate', label: 'Slide Generator Studio', hint: 'Author, parse & export decks', kbd: 'G G', icon: Sparkles, run: () => navigate('/generator') },
            { id: 'nav-templates', group: 'Navigate', label: 'Design Templates Gallery', hint: `${Object.keys(THEMES).length + savedThemes.length} themes`, kbd: 'G T', icon: SwatchBook, run: () => navigate('/templates') },
            { id: 'nav-thumbnails', group: 'Navigate', label: 'YouTube Thumbnail Studio', hint: 'Lecture cover SVG/JPG creator', kbd: 'G Y', icon: ImageIcon, run: () => navigate('/thumbnails') },
        ];

        const actionItems = [
            {
                id: 'act-new',
                group: 'Actions',
                label: 'New Blank Presentation',
                hint: 'Clear workspace and open Generator',
                kbd: 'New',
                icon: FilePlus2,
                run: () => { clearGeneratorState(); navigate('/generator'); },
            },
            {
                id: 'act-sample',
                group: 'Actions',
                label: 'Load Sample Quant Lesson',
                hint: 'Populate HCF & LCM demo question bank',
                kbd: 'Demo',
                icon: Sparkles,
                run: () => { clearGeneratorState(); loadExample(); navigate('/generator'); toast.success('Loaded sample lesson'); },
            },
        ];

        const deckItems = recentDecks.slice(0, 6).map((deck) => ({
            id: `deck-${deck.id}`,
            group: 'Recent Decks',
            label: deck.title || 'Untitled Deck',
            hint: `${deck.slidesCount || 0} slides · ${THEMES[deck.themeId]?.name || deck.themeId}`,
            kbd: 'Open',
            icon: FolderOpen,
            run: () => { loadDeck(deck); navigate('/generator'); },
        }));

        const allThemes = [
            ...savedThemes,
            ...Object.entries(THEMES).map(([id, theme]) => ({ ...theme, id })),
        ];
        const q = query.trim().toLowerCase();
        const themeItems = (q ? allThemes : allThemes.slice(0, 8)).map((theme) => ({
            id: `theme-${theme.id}`,
            group: 'Slide Themes',
            label: theme.name,
            hint: `${theme.teaching ? 'Teaching' : theme.design ? 'Signature' : 'Classic'} palette${theme.id === themeId ? ' · Active' : ''}`,
            swatch: [theme.bgColor, theme.cyan, theme.purple, theme.gold].filter(Boolean),
            icon: Palette,
            run: () => {
                setThemeId(theme.id);
                navigate('/generator');
                toast.success(`Theme switched to ${theme.name}`);
            },
        }));

        const all = [...navItems, ...actionItems, ...deckItems, ...themeItems];
        if (!q) return all.slice(0, 14);
        return all
            .filter((item) =>
                item.label.toLowerCase().includes(q)
                || item.hint.toLowerCase().includes(q)
                || item.group.toLowerCase().includes(q)
            )
            .slice(0, 24);
    }, [query, recentDecks, savedThemes, themeId, navigate, clearGeneratorState, loadExample, loadDeck, setThemeId]);

    useEffect(() => {
        if (activeIndex >= items.length) setActiveIndex(Math.max(0, items.length - 1));
    }, [items.length, activeIndex]);

    const closePalette = () => {
        onClose();
        requestAnimationFrame(() => returnFocusRef?.current?.focus?.());
    };

    const runItem = (item) => {
        if (!item) return;
        item.run();
        closePalette();
    };

    if (!open) return null;

    let lastGroup = '';

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-black/45 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) closePalette(); }}
        >
            <div
                className="ow-plate w-full max-w-xl rounded-2xl overflow-hidden text-[#f3f2ee]"
                data-ow-theme="dark"
                style={{
                    backgroundColor: '#111214',
                    backgroundImage: 'linear-gradient(180deg, #1a1b1e, #0f1012)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.09), inset 0 0 0 1px rgba(255,255,255,0.08), 0 32px 72px -20px rgba(0,0,0,0.85)',
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        closePalette();
                    } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
                    } else if (e.key === 'Enter' && items[activeIndex]) {
                        e.preventDefault();
                        runItem(items[activeIndex]);
                    }
                }}
            >
                <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
                    <Search size={16} className="text-[#a3a29c] shrink-0" aria-hidden="true" />
                    <input
                        ref={inputRef}
                        type="text"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls="command-palette-listbox"
                        aria-autocomplete="list"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
                        placeholder="Jump to workspace, recent deck, or slide theme…"
                        aria-label="Command search"
                        className="flex-1 bg-transparent border-none outline-none text-sm text-[#f3f2ee] placeholder:text-[#74736d]"
                    />
                    <kbd className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-[#a3a29c] border border-white/10">ESC</kbd>
                </div>

                <div id="command-palette-listbox" role="listbox" aria-label="Command results" className="max-h-[380px] overflow-y-auto p-2 space-y-0.5">
                    {items.length === 0 ? (
                        <div className="py-10 text-center text-sm text-[#a3a29c]">No matching routes, decks, or themes found.</div>
                    ) : (
                        items.map((item, idx) => {
                            const Icon = item.icon;
                            const showGroup = item.group !== lastGroup;
                            lastGroup = item.group;
                            const active = idx === activeIndex;
                            return (
                                <React.Fragment key={item.id}>
                                    {showGroup && (
                                        <div className="px-3 pt-2.5 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-[#74736d]">
                                            {item.group}
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={active}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => runItem(item)}
                                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${active ? 'bg-white/12 text-white' : 'text-[#d4d3ce] hover:bg-white/[0.06]'}`}
                                        style={active ? { backgroundColor: 'rgba(255,255,255,0.11)' } : undefined}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0 text-[#a3a29c]">
                                                <Icon size={14} aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium truncate">{item.label}</div>
                                                <div className="text-xs text-[#8f8e88] truncate">{item.hint}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {item.swatch && (
                                                <span className="inline-flex items-center gap-1" aria-hidden="true">
                                                    {item.swatch.slice(0, 3).map((hex, sIdx) => (
                                                        <span key={sIdx} className="w-2.5 h-2.5 rounded-full border border-white/25" style={{ backgroundColor: hex }} />
                                                    ))}
                                                </span>
                                            )}
                                            {item.kbd && (
                                                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[#a3a29c]">
                                                    {item.kbd}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                </React.Fragment>
                            );
                        })
                    )}
                </div>

                <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-[#74736d]">
                    <span className="inline-flex items-center gap-1.5"><Command size={12} /> + K anywhere</span>
                    <span className="inline-flex items-center gap-1"><CornerDownLeft size={12} /> to execute · ↑↓ to navigate</span>
                </div>
            </div>
        </div>
    );
}
