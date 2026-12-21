import React, { useCallback, useMemo, useState } from 'react';
import {
    Activity,
    Check,
    Clock,
    Folder,
    Grid,
    Layers,
    Palette,
    Plus,
    PlusCircle,
    Search,
    Star,
    Trash2,
    X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useStore, DEFAULT_THEME_ID } from '../store/useStore';
import { THEMES } from '../utils/themeConfig';
import ThemeBuilderModal from '../components/Dashboard/ThemeBuilderModal';
import DesignThumbnail from '../components/Generator/DesignThumbnail';
import UpgradeButton from '../components/Generator/UpgradeButton';
import { Plate, PlateHead, TrackBar, StatusChip } from '../components/ui/Plate';

const QUICK_TAGS = ['#Quiz', '#Lecture', '#Midterm', '#PYQ'];

export default function Dashboard() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAddingFolder, setIsAddingFolder] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const navigate = useNavigate();
    const { user } = useUser();

    const {
        recentDecks,
        savedThemes,
        folders,
        deckMeta,
        recentActivity,
        searchQuery,
        dashboardView,
        selectedFolder,
        selectedTag,
        setSearchQuery,
        setDashboardView,
        toggleDeckStar,
        setDeckFolder,
        toggleDeckTag,
        addFolder,
        removeFolder,
        removeSavedTheme,
        setThemeId,
        clearGeneratorState,
        loadDeck,
        removeRecentDeck,
    } = useStore();

    const greetingName = user?.firstName || user?.username || 'Educator';
    const themeFor = useCallback(
        (deck) =>
            THEMES[deck.themeId] || savedThemes.find((theme) => theme.id === deck.themeId) || THEMES[DEFAULT_THEME_ID],
        [savedThemes],
    );

    const handleNewPresentation = () => {
        clearGeneratorState();
        navigate('/generator');
    };

    const handleLoadDeck = (deck) => {
        loadDeck(deck);
        navigate('/generator');
    };

    const handleUseCustomTheme = (themeId) => {
        setThemeId(themeId);
        navigate('/generator');
    };

    const handleCreateFolder = (e) => {
        e.preventDefault();
        const trimmed = newFolderName.trim();
        if (!trimmed) return;
        addFolder(trimmed);
        setNewFolderName('');
        setIsAddingFolder(false);
    };

    const starredCount = useMemo(
        () => recentDecks.filter((deck) => deckMeta[deck.id]?.starred).length,
        [recentDecks, deckMeta],
    );

    const recentSevenDaysCount = useMemo(() => {
        const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
        return recentDecks.filter((deck) => new Date(deck.date).getTime() >= cutoff).length;
    }, [recentDecks]);

    const filteredDecks = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return recentDecks.filter((deck) => {
            const meta = deckMeta[deck.id] || {};
            if (dashboardView === 'starred' && !meta.starred) return false;
            if (dashboardView === 'recent') {
                const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
                if (new Date(deck.date).getTime() < cutoff) return false;
            }
            if (dashboardView === 'folder' && meta.folder !== selectedFolder) return false;
            if (dashboardView === 'tag' && !(meta.tags || []).includes(selectedTag)) return false;

            if (!q) return true;
            const themeName = themeFor(deck)?.name || '';
            const haystack = [
                deck.title,
                themeName,
                meta.folder,
                ...(meta.tags || []),
                deck.config?.pill1,
                deck.config?.footer,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return haystack.includes(q);
        });
    }, [recentDecks, deckMeta, dashboardView, selectedFolder, selectedTag, searchQuery, themeFor]);

    const hasActiveFilter = dashboardView !== 'all' || Boolean(searchQuery.trim());

    const activeHeading = (() => {
        if (dashboardView === 'starred') return 'Starred Decks';
        if (dashboardView === 'recent') return 'Updated Last 7 Days';
        if (dashboardView === 'folder' && selectedFolder) return `Folder: ${selectedFolder}`;
        if (dashboardView === 'tag' && selectedTag) return `Tag: ${selectedTag}`;
        return 'Recent Decks';
    })();

    const timelineItems = useMemo(() => {
        if (recentActivity.length > 0) return recentActivity.slice(0, 3);
        return recentDecks.slice(0, 3).map((deck) => ({
            id: deck.id,
            text: `Saved "${deck.title || 'Untitled Deck'}"`,
            detail: `${deck.slidesCount || 0} slides`,
            at: deck.date,
        }));
    }, [recentActivity, recentDecks]);

    return (
        <main className="flex-1 max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop pt-24 pb-16 flex flex-col md:flex-row gap-gutter">
            {/* Sidebar */}
            <aside className="w-64 hidden md:flex flex-col gap-6 shrink-0 border-r border-outline-variant pr-6 h-[calc(100vh-8rem)] sticky top-24 overflow-y-auto">
                <div className="flex flex-col gap-1">
                    <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider px-2 mb-2">
                        My Workspace
                    </h3>
                    <button
                        type="button"
                        onClick={() => setDashboardView('all')}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg font-label-md text-label-md transition-colors ${
                            dashboardView === 'all'
                                ? 'bg-surface-container-low text-primary font-semibold'
                                : 'text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                    >
                        <span className="flex items-center gap-2.5">
                            <Grid size={16} />
                            All Decks
                        </span>
                        <span className="font-mono text-xs text-outline tabular-nums-strict">{recentDecks.length}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDashboardView('starred')}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg font-label-md text-label-md transition-colors ${
                            dashboardView === 'starred'
                                ? 'bg-surface-container-low text-primary font-semibold'
                                : 'text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                    >
                        <span className="flex items-center gap-2.5">
                            <Star size={16} className={dashboardView === 'starred' ? 'fill-primary' : ''} />
                            Starred
                        </span>
                        <span className="font-mono text-xs text-outline tabular-nums-strict">{starredCount}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDashboardView('recent')}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg font-label-md text-label-md transition-colors ${
                            dashboardView === 'recent'
                                ? 'bg-surface-container-low text-primary font-semibold'
                                : 'text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                    >
                        <span className="flex items-center gap-2.5">
                            <Clock size={16} />
                            Recent
                        </span>
                        <span className="font-mono text-xs text-outline tabular-nums-strict">{recentSevenDaysCount}</span>
                    </button>
                </div>

                {/* Folders */}
                <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center mb-1.5 px-2">
                        <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider">Folders</h3>
                        <button
                            type="button"
                            aria-label="New folder"
                            onClick={() => setIsAddingFolder((open) => !open)}
                            className="text-outline hover:text-primary transition-colors p-0.5 rounded"
                        >
                            {isAddingFolder ? <X size={15} /> : <Plus size={15} />}
                        </button>
                    </div>

                    {isAddingFolder && (
                        <form onSubmit={handleCreateFolder} className="mb-2 flex items-center gap-1.5 px-1">
                            <input
                                type="text"
                                autoFocus
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                        setIsAddingFolder(false);
                                        setNewFolderName('');
                                    }
                                }}
                                placeholder="Folder name..."
                                aria-label="Folder name"
                                className="min-w-0 flex-1 bg-surface-container-lowest border border-outline-variant focus:border-primary rounded-lg px-2.5 py-1.5 text-xs text-on-surface outline-none"
                            />
                            <button
                                type="submit"
                                aria-label="Save folder"
                                className="p-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-colors"
                            >
                                <Check size={13} />
                            </button>
                        </form>
                    )}

                    {folders.map((folder, idx) => {
                        const isActive = dashboardView === 'folder' && selectedFolder === folder;
                        const count = recentDecks.filter((d) => deckMeta[d.id]?.folder === folder).length;
                        return (
                            <div
                                key={folder}
                                className={`group flex items-center justify-between rounded-lg transition-colors ${
                                    isActive
                                        ? 'bg-surface-container-low text-primary font-semibold'
                                        : 'text-on-surface-variant hover:bg-surface-container-low'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        setDashboardView(isActive ? 'all' : 'folder', isActive ? null : folder)
                                    }
                                    className="flex-1 flex items-center gap-2.5 px-3 py-2 text-left font-label-md text-label-md min-w-0"
                                >
                                    <Folder
                                        size={15}
                                        className={`shrink-0 ${
                                            idx % 2 === 0 ? 'text-primary' : 'text-secondary'
                                        }`}
                                    />
                                    <span className="truncate">{folder}</span>
                                </button>
                                <div className="flex items-center gap-1 pr-2">
                                    <span className="font-mono text-xs text-outline tabular-nums-strict">{count}</span>
                                    <button
                                        type="button"
                                        aria-label={`Delete folder ${folder}`}
                                        onClick={() => removeFolder(folder)}
                                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-outline hover:text-error transition-all"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Quick Tags */}
                <div className="flex flex-col gap-2 mt-auto pb-4">
                    <h3 className="font-mono text-[11px] text-outline uppercase tracking-wider px-2">Quick Tags</h3>
                    <div className="flex flex-wrap gap-1.5 px-1">
                        {QUICK_TAGS.map((tag) => {
                            const active = dashboardView === 'tag' && selectedTag === tag;
                            return (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => setDashboardView(active ? 'all' : 'tag', active ? null : tag)}
                                    className={`px-2.5 py-1 rounded-md font-mono text-xs transition-colors border ${
                                        active
                                            ? 'bg-primary text-on-primary border-primary'
                                            : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-outline'
                                    }`}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col gap-7 min-w-0">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <p className="font-mono text-xs uppercase tracking-wider text-outline mb-1">Studio Workspace</p>
                        <h1 className="font-headline-lg text-[30px] md:text-[32px] font-semibold tracking-tight text-on-surface mb-1">
                            Welcome back, {greetingName}.
                        </h1>
                        <p className="font-body-md text-sm text-on-surface-variant">
                            {hasActiveFilter
                                ? `Showing ${filteredDecks.length} of ${recentDecks.length} saved decks.`
                                : `You have ${recentDecks.length} presentations saved and ${savedThemes.length} custom theme${savedThemes.length === 1 ? '' : 's'}.`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleNewPresentation}
                        className="flex items-center gap-2 bg-primary text-on-primary font-label-md text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-primary-container transition-colors whitespace-nowrap shadow-sm"
                    >
                        <Plus size={18} />
                        Start New Project
                    </button>
                </div>

                {/* Mobile quick filter pills */}
                <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1">
                    {[
                        ['all', `All (${recentDecks.length})`],
                        ['starred', `Starred (${starredCount})`],
                        ['recent', `Recent (${recentSevenDaysCount})`],
                    ].map(([view, label]) => (
                        <button
                            key={view}
                            type="button"
                            onClick={() => setDashboardView(view)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                                dashboardView === view
                                    ? 'bg-primary text-on-primary border-primary'
                                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {/* Compact Telemetry Strip (Usage Meters + Activity Timeline) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Plate theme="light" hue="#2563eb" radius={16} padding="16px 18px" glow={0.1}>
                        <PlateHead
                            theme="light"
                            hue="#2563eb"
                            icon={Layers}
                            title="Workspace Telemetry"
                            right={<UpgradeButton compact />}
                        />
                        <div className="mt-3 flex flex-col gap-3">
                            <div>
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="text-on-surface-variant font-medium">Local Deck Slots</span>
                                    <span className="font-mono font-semibold text-on-surface tabular-nums-strict">
                                        {recentDecks.length} / 10
                                    </span>
                                </div>
                                <TrackBar theme="light" hue="#2563eb" value={(recentDecks.length / 10) * 100} height={6} />
                            </div>
                            <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
                                <span>
                                    Starred: <strong className="font-mono text-on-surface">{starredCount}</strong> · Themes:{' '}
                                    <strong className="font-mono text-on-surface">{savedThemes.length}</strong>
                                </span>
                                <StatusChip theme="light" hue="#006a61">
                                    Auto-saved locally
                                </StatusChip>
                            </div>
                        </div>
                    </Plate>

                    <Plate theme="light" hue="#006a61" radius={16} padding="16px 18px" glow={0.1}>
                        <PlateHead
                            theme="light"
                            hue="#006a61"
                            icon={Activity}
                            title="Recent Activity"
                            right={
                                <span className="font-mono text-[11px] text-outline uppercase">
                                    {timelineItems.length} events
                                </span>
                            }
                        />
                        <div className="mt-3 flex flex-col gap-2">
                            {timelineItems.length === 0 ? (
                                <p className="text-xs text-on-surface-variant py-2">
                                    Open the Generator to create or export your first slide deck.
                                </p>
                            ) : (
                                timelineItems.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                                        <span className="text-on-surface truncate font-medium">{item.text}</span>
                                        <span className="font-mono text-[11px] text-outline shrink-0 tabular-nums-strict">
                                            {item.detail || new Date(item.at).toLocaleDateString()}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </Plate>
                </div>

                {/* Decks Section */}
                <section className="flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <h2 className="font-headline-md text-xl font-semibold text-on-surface">{activeHeading}</h2>
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDashboardView('all');
                                        setSearchQuery('');
                                    }}
                                    className="font-mono text-xs text-primary hover:underline"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search
                                size={14}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Filter decks by title or tag..."
                                aria-label="Filter decks"
                                className="w-full h-9 pl-8 pr-3 rounded-lg bg-surface-container-lowest border border-outline-variant focus:border-primary text-xs text-on-surface placeholder:text-outline outline-none transition-colors"
                            />
                        </div>
                    </div>

                    {recentDecks.length === 0 ? (
                        <div className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-xl p-10 flex flex-col items-center justify-center text-on-surface-variant">
                            <Folder size={44} className="mb-3 opacity-45" />
                            <h3 className="font-headline-sm text-lg font-semibold text-on-surface mb-1">No Recent Decks</h3>
                            <p className="font-body-md text-sm mb-4 text-center max-w-sm">
                                You haven't generated any presentations yet. Start from pasted quiz text or load the sample set.
                            </p>
                            <button
                                type="button"
                                onClick={handleNewPresentation}
                                className="font-label-md text-sm font-semibold text-primary hover:underline"
                            >
                                Create your first slide deck
                            </button>
                        </div>
                    ) : filteredDecks.length === 0 ? (
                        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 flex flex-col items-center justify-center text-on-surface-variant">
                            <Search size={36} className="mb-3 opacity-40" />
                            <h3 className="font-headline-sm text-base font-semibold text-on-surface mb-1">No matching decks</h3>
                            <p className="text-sm mb-3 text-center">Try clearing your search or switching workspace filters.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setDashboardView('all');
                                    setSearchQuery('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/15"
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter">
                            {filteredDecks.map((deck) => {
                                const meta = deckMeta[deck.id] || {};
                                const theme = themeFor(deck);
                                return (
                                    <div
                                        key={deck.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleLoadDeck(deck)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                handleLoadDeck(deck);
                                            }
                                        }}
                                        className="group hairline-card overflow-hidden hover:border-primary hover:shadow-card transition-all duration-150 cursor-pointer flex flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                    >
                                        <div className="w-full relative overflow-hidden bg-surface-container-low">
                                            <DesignThumbnail
                                                theme={theme}
                                                layoutId={deck.layoutId}
                                                view="title"
                                                config={deck.config}
                                            />
                                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    aria-pressed={Boolean(meta.starred)}
                                                    aria-label={`${meta.starred ? 'Unstar' : 'Star'} ${deck.title || 'deck'}`}
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        toggleDeckStar(deck.id);
                                                    }}
                                                    className={`p-1.5 rounded-lg border backdrop-blur-sm transition-colors ${
                                                        meta.starred
                                                            ? 'bg-amber-400/90 text-slate-950 border-amber-500'
                                                            : 'bg-surface/90 text-on-surface-variant border-outline-variant hover:text-amber-600'
                                                    }`}
                                                >
                                                    <Star size={13} className={meta.starred ? 'fill-slate-950' : ''} />
                                                </button>
                                                <span className="bg-surface/90 backdrop-blur-sm px-2 py-1 rounded-lg font-mono text-[11px] font-semibold text-on-surface border border-outline-variant tabular-nums-strict">
                                                    {deck.slidesCount} Slides
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-4 flex flex-col gap-3 border-t border-outline-variant flex-1 justify-between">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex flex-col gap-1">
                                                    <h3 className="font-label-md font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                                                        {deck.title || 'Untitled Deck'}
                                                    </h3>
                                                    <div className="flex items-center gap-2 text-on-surface-variant font-label-sm text-xs">
                                                        <span
                                                            className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                                                            style={{ backgroundColor: `#${theme.cyan}` }}
                                                        />
                                                        <span className="truncate">{theme.name}</span>
                                                        <span className="text-outline">·</span>
                                                        <span className="font-mono text-[11px] shrink-0">
                                                            {new Date(deck.date).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    aria-label={`Remove ${deck.title || 'deck'} from recent decks`}
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        removeRecentDeck(deck.id);
                                                    }}
                                                    className="shrink-0 p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>

                                            {/* Inline folder & tag controls */}
                                            <div
                                                className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/60"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <select
                                                    aria-label={`Folder for ${deck.title || 'deck'}`}
                                                    value={meta.folder || ''}
                                                    onChange={(e) => setDeckFolder(deck.id, e.target.value)}
                                                    className="h-7 max-w-[130px] rounded-md border border-outline-variant bg-surface-container-low px-2 text-[11px] text-on-surface-variant outline-none focus:border-primary"
                                                >
                                                    <option value="">No folder</option>
                                                    {folders.map((folder) => (
                                                        <option key={folder} value={folder}>
                                                            {folder}
                                                        </option>
                                                    ))}
                                                </select>
                                                <div className="flex items-center gap-1">
                                                    {QUICK_TAGS.slice(0, 3).map((tag) => {
                                                        const active = (meta.tags || []).includes(tag);
                                                        return (
                                                            <button
                                                                key={tag}
                                                                type="button"
                                                                onClick={() => toggleDeckTag(deck.id, tag)}
                                                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] border transition-colors ${
                                                                    active
                                                                        ? 'bg-primary/10 text-primary border-primary/40 font-semibold'
                                                                        : 'bg-transparent text-outline border-outline-variant hover:text-on-surface'
                                                                }`}
                                                            >
                                                                {tag.replace('#', '')}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Custom Themes Section */}
                <section className="flex flex-col gap-4 mt-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Palette size={18} className="text-primary" />
                            <h2 className="font-headline-md text-xl font-semibold text-on-surface">My Custom Themes</h2>
                        </div>
                        <span className="font-mono text-xs text-outline">{savedThemes.length} saved</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="aspect-[16/9] bg-surface-container-low border border-dashed border-outline-variant rounded-xl flex flex-col items-center justify-center gap-2 text-on-surface-variant hover:text-primary hover:border-primary hover:bg-surface-container-lowest transition-all cursor-pointer"
                        >
                            <PlusCircle size={22} />
                            <span className="font-label-md text-sm font-semibold">New Theme</span>
                        </button>

                        {savedThemes.length === 0 ? (
                            <div className="sm:col-span-1 lg:col-span-3 rounded-xl flex items-center justify-between px-6 py-4 text-on-surface-variant font-body-sm text-sm border border-outline-variant bg-surface-container-lowest">
                                <span>
                                    Create a reusable custom palette for your institute or batch branding.
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(true)}
                                    className="font-label-md text-xs font-semibold text-primary hover:underline ml-4 shrink-0"
                                >
                                    Build Theme →
                                </button>
                            </div>
                        ) : (
                            savedThemes.map((theme) => (
                                <div
                                    key={theme.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handleUseCustomTheme(theme.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleUseCustomTheme(theme.id);
                                        }
                                    }}
                                    className="group hairline-card overflow-hidden hover:border-primary transition-colors cursor-pointer flex flex-col"
                                >
                                    <div className="relative">
                                        <DesignThumbnail
                                            theme={theme}
                                            view="title"
                                            config={{
                                                mainTitle1: theme.name,
                                                mainTitle2: 'EDITION',
                                                pill1: 'CUSTOM',
                                                pill2: 'BRAND',
                                                footer: 'DECKFUL STUDIO',
                                            }}
                                        />
                                    </div>
                                    <div className="px-3 py-2.5 flex items-center justify-between gap-2 border-t border-outline-variant">
                                        <div className="min-w-0">
                                            <span className="font-label-md text-xs font-semibold text-on-surface block truncate group-hover:text-primary">
                                                {theme.name}
                                            </span>
                                            <span className="font-mono text-[10px] text-outline uppercase">
                                                #{theme.bgColor} · #{theme.cyan}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Delete theme ${theme.name}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeSavedTheme(theme.id);
                                            }}
                                            className="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error/10 transition-colors shrink-0"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            <ThemeBuilderModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </main>
    );
}
