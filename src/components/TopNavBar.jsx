import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Command, Menu, Search, Sparkles, X } from 'lucide-react';
import { useAuth, useSession, UserButton, SignInButton } from '@clerk/clerk-react';
import { useStore } from '../store/useStore.js';
import CommandPalette from './ui/CommandPalette.jsx';

const LINKS = [
    ['/dashboard', 'Dashboard'],
    ['/generator', 'Generator'],
    ['/templates', 'Templates'],
    ['/thumbnails', 'Thumbnails'],
];

export default function TopNavBar() {
    const location = useLocation();
    const navigate = useNavigate();
    const { isLoaded, isSignedIn } = useAuth();
    const { isLoaded: isSessionLoaded, session } = useSession();
    const authLoaded = isLoaded && isSessionLoaded;
    const isPending = session?.status === 'pending';

    const searchQuery = useStore((state) => state.searchQuery);
    const setSearchQuery = useStore((state) => state.setSearchQuery);

    const [open, setOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const triggerRef = useRef(null);

    useEffect(() => {
        setOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!authLoaded || !isSignedIn) return undefined;
        const onKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPaletteOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [authLoaded, isSignedIn]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (location.pathname !== '/dashboard' && location.pathname !== '/templates') {
            navigate('/dashboard');
        }
    };

    return (
        <>
            <nav
                aria-label="Primary navigation"
                className="fixed top-0 left-0 w-full z-50 h-16 px-margin-mobile md:px-margin-desktop bg-surface/85 backdrop-blur-md border-b border-outline-variant flex items-center"
            >
                <div className="flex items-center gap-gutter w-full max-w-container-max mx-auto">
                    <Link
                        to="/"
                        className="font-headline-md text-[22px] font-bold tracking-tight text-on-surface flex items-center gap-2.5 shrink-0"
                    >
                        <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
                            <Sparkles size={16} aria-hidden="true" />
                        </span>
                        <span>Deckful</span>
                    </Link>

                    {authLoaded && isSignedIn && (
                        <>
                            <div className="hidden md:flex items-center gap-1 ml-4 h-16">
                                {LINKS.map(([to, name]) => {
                                    const active = location.pathname === to;
                                    return (
                                        <Link
                                            key={to}
                                            to={to}
                                            className={`relative h-full px-3 flex items-center text-sm font-medium transition-colors ${
                                                active
                                                    ? 'text-primary font-semibold'
                                                    : 'text-on-surface-variant hover:text-on-surface'
                                            }`}
                                        >
                                            <span>{name}</span>
                                            <span
                                                aria-hidden="true"
                                                className={`absolute left-3 right-3 bottom-0 h-0.5 rounded-full transition-all duration-200 ${
                                                    active ? 'bg-primary opacity-100' : 'bg-transparent opacity-0'
                                                }`}
                                            />
                                        </Link>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2.5 ml-auto">
                                <form
                                    onSubmit={handleSearchSubmit}
                                    className="hidden lg:flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-full pl-3.5 pr-1.5 py-1 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all"
                                >
                                    <Search size={14} className="text-outline shrink-0" aria-hidden="true" />
                                    <input
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        aria-label="Search decks or themes"
                                        className="bg-transparent border-none outline-none font-body-md text-xs text-on-surface placeholder:text-outline w-40"
                                        placeholder="Filter decks & themes…"
                                        type="search"
                                    />
                                    <button
                                        ref={triggerRef}
                                        type="button"
                                        onClick={() => setPaletteOpen(true)}
                                        aria-label="Open command palette"
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-mono text-on-surface-variant hover:text-on-surface hover:border-outline transition-colors"
                                    >
                                        <Command size={11} aria-hidden="true" />K
                                    </button>
                                </form>

                                <button
                                    type="button"
                                    onClick={() => setPaletteOpen(true)}
                                    aria-label="Open quick command palette"
                                    className="lg:hidden p-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-primary"
                                >
                                    <Search size={16} />
                                </button>

                                <Link
                                    to="/generator"
                                    className="hidden sm:inline-flex items-center gap-1.5 font-label-md text-[13px] bg-primary text-on-primary hover:bg-primary-container px-4 py-2 rounded-lg transition-colors shadow-sm"
                                >
                                    Create Slide
                                </Link>

                                <div className="ml-1 flex items-center">
                                    <UserButton afterSignOutUrl="/" />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setOpen((value) => !value)}
                                    aria-expanded={open}
                                    aria-controls="mobile-nav"
                                    aria-label={open ? 'Close menu' : 'Open menu'}
                                    className="md:hidden p-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-primary"
                                >
                                    {open ? <X size={18} /> : <Menu size={18} />}
                                </button>
                            </div>

                            {open && (
                                <div
                                    id="mobile-nav"
                                    className="md:hidden absolute left-0 right-0 top-16 bg-surface-container-lowest border-b border-outline-variant shadow-lg flex flex-col p-3 gap-1"
                                >
                                    {LINKS.map(([to, name]) => (
                                        <Link
                                            key={to}
                                            to={to}
                                            className={`px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                                                location.pathname === to
                                                    ? 'text-primary bg-surface-container-low font-semibold'
                                                    : 'text-on-surface-variant hover:bg-surface-container-low'
                                            }`}
                                        >
                                            {name}
                                        </Link>
                                    ))}
                                    <Link
                                        to="/generator"
                                        className="mt-2 text-center font-label-md text-sm bg-primary text-on-primary px-4 py-2.5 rounded-xl"
                                    >
                                        Create Slide
                                    </Link>
                                </div>
                            )}
                        </>
                    )}

                    {authLoaded && !isSignedIn && !isPending && (
                        <div className="ml-auto flex items-center gap-3">
                            <a href="#how-it-works" className="hidden sm:inline text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors">
                                Workflow
                            </a>
                            <a href="#features" className="hidden sm:inline text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors">
                                Features
                            </a>
                            <a href="#themes-showcase" className="hidden sm:inline text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors">
                                Themes
                            </a>
                            <SignInButton mode="modal">
                                <button
                                    type="button"
                                    className="font-label-md text-[13px] bg-on-surface text-surface-container-lowest hover:opacity-90 px-4 py-2 rounded-full transition-opacity cursor-pointer"
                                >
                                    Sign In
                                </button>
                            </SignInButton>
                        </div>
                    )}
                </div>
            </nav>

            {authLoaded && isSignedIn && (
                <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} returnFocusRef={triggerRef} />
            )}
        </>
    );
}
