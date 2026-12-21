import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@clerk/clerk-react', () => ({
    useUser: () => ({ user: { firstName: 'Dhruv', username: 'dhruv' }, isLoaded: true }),
    useAuth: () => ({ getToken: async () => 'test-token', isLoaded: true, isSignedIn: true }),
    useSession: () => ({ isLoaded: true, session: { status: 'active' } }),
}));

import Dashboard from '../../src/pages/Dashboard.jsx';
import CommandPalette from '../../src/components/ui/CommandPalette.jsx';
import EditableBlock from '../../src/components/Generator/EditableBlock.jsx';
import ThumbnailStudio from '../../src/pages/ThumbnailStudio.jsx';
import { useStore, DEFAULT_THEME_ID } from '../../src/store/useStore.js';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

beforeEach(() => {
    mockNavigate.mockReset();
    useStore.setState({
        themeId: DEFAULT_THEME_ID,
        layoutId: 'modern-sidebar',
        searchQuery: '',
        dashboardView: 'all',
        selectedFolder: null,
        selectedTag: null,
        folders: ['Maths Practice', 'CAT Quant'],
        savedThemes: [],
        deckMeta: {},
        recentActivity: [],
        thumbnailPhoto: null,
        recentDecks: [
            {
                id: 'deck-1',
                title: 'Quadratic Equations',
                themeId: 'opennote-journal',
                layoutId: 'modern-sidebar',
                slidesCount: 6,
                date: new Date().toISOString(),
                rawText: 'Q.1: Solve $x^2 = 9$',
                config: { mainTitle1: 'Quadratic', mainTitle2: 'Equations' },
            },
            {
                id: 'deck-2',
                title: 'Profit & Loss',
                themeId: 'linear-obsidian',
                layoutId: 'modern-sidebar',
                slidesCount: 4,
                date: new Date().toISOString(),
                rawText: 'Q.1: Find CP',
                config: { mainTitle1: 'Profit', mainTitle2: 'Loss' },
            },
        ],
    });
});

afterEach(() => {
    cleanup();
});

describe('upgraded studio views and instruments', () => {
    it('greets signed-in user dynamically, supports inline folders, starring, and filtering on Dashboard', () => {
        render(
            <MemoryRouter>
                <Dashboard />
            </MemoryRouter>,
        );

        expect(screen.getByText('Welcome back, Dhruv.')).toBeTruthy();
        expect(screen.queryByText(/Professor Smith/i)).toBeNull();

        // Star the first deck and switch to Starred filter
        fireEvent.click(screen.getByRole('button', { name: 'Star Quadratic Equations' }));
        fireEvent.click(screen.getAllByRole('button', { name: /Starred/i })[0]);
        expect(screen.getByText('Quadratic Equations')).toBeTruthy();
        expect(screen.queryByText('Profit & Loss')).toBeNull();

        // Return to All Decks and search
        fireEvent.click(screen.getByRole('button', { name: /All Decks/i }));
        fireEvent.change(screen.getByLabelText('Filter decks'), { target: { value: 'Profit' } });
        expect(screen.getByText('Profit & Loss')).toBeTruthy();
        expect(screen.queryByText('Quadratic Equations')).toBeNull();

        // Inline folder creation
        fireEvent.click(screen.getByRole('button', { name: 'New folder' }));
        fireEvent.change(screen.getByLabelText('Folder name'), { target: { value: 'Algebra' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save folder' }));
        expect(useStore.getState().folders).toContain('Algebra');
    });

    it('filters themes and routes inside CommandPalette and closes on Escape', () => {
        const onClose = vi.fn();
        render(
            <MemoryRouter>
                <CommandPalette open={true} onClose={onClose} />
            </MemoryRouter>,
        );

        const input = screen.getByRole('combobox');
        fireEvent.change(input, { target: { value: 'Opennote Journal' } });
        fireEvent.click(screen.getByText('Opennote Journal'));
        expect(useStore.getState().themeId).toBe('opennote-journal');
        expect(mockNavigate).toHaveBeenCalledWith('/generator');
        expect(onClose).toHaveBeenCalled();
    });

    it('adapts EditableBlock contrast for light and dark slides and commits on Ctrl+Enter', () => {
        const onChange = vi.fn();
        render(<EditableBlock value="Solve x" theme={{ bgColor: 'FFFFFF' }} onChange={onChange} />);
        fireEvent.click(screen.getByText('Solve x'));
        const textarea = screen.getByLabelText('Edit block text');
        expect(textarea.className).toContain('bg-white/95');
        fireEvent.change(textarea, { target: { value: 'Solve y' } });
        fireEvent.keyDown(textarea, { key: 'Enter', ctrlKey: true });
        expect(onChange).toHaveBeenCalledWith('Solve y');
    });

    it('controls ThumbnailStudio grade sliders and quality selector cleanly', () => {
        render(
            <MemoryRouter>
                <ThumbnailStudio />
            </MemoryRouter>,
        );

        const brightness = screen.getByRole('slider', { name: 'Brightness' });
        fireEvent.keyDown(brightness, { key: 'ArrowRight', shiftKey: true });
        expect(useStore.getState().thumbnail.photo.brightness).toBe(105);
        fireEvent.doubleClick(brightness);
        expect(useStore.getState().thumbnail.photo.brightness).toBe(100);

        fireEvent.click(screen.getByRole('radio', { name: '85%' }));
        expect(screen.getByRole('radio', { name: '85%' }).getAttribute('aria-checked')).toBe('true');
    });
});
