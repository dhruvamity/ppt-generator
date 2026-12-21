import { useEffect, useRef, useState } from 'react';

const KIT = {
    dark: {
        hi: '#1a1a1c',
        lo: '#0e0e0f',
        fg: '#f3f2ee',
        fg2: '#a3a29c',
        fg3: '#74736d',
        hair: 'rgba(255,255,255,0.08)',
        tick: 'rgba(255,255,255,0.16)',
        well: 'rgba(255,255,255,0.06)',
        sel: 'rgba(255,255,255,0.12)',
        rim: 'inset 0 1px 0 rgba(255,255,255,0.09), inset 0 0 0 1px rgba(255,255,255,0.05)',
        drop: '0 24px 48px -28px rgba(0,0,0,0.85)',
        grain: 0.045,
        up: '#2fd67b',
        warn: '#ffb224',
        down: '#ff6a3d',
    },
    light: {
        hi: '#ffffff',
        lo: '#f6f5f4',
        fg: '#121316',
        fg2: '#575b66',
        fg3: '#858891',
        hair: 'rgba(20,18,10,0.08)',
        tick: 'rgba(20,18,10,0.16)',
        well: 'rgba(20,18,10,0.045)',
        sel: '#ffffff',
        rim: 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 0 0 1px rgba(20,18,10,0.08)',
        drop: '0 18px 40px -28px rgba(20,24,40,0.18)',
        grain: 0,
        up: '#13a35c',
        warn: '#d97706',
        down: '#e04a1c',
    },
};

export const mixColor = (color, pct, base = 'transparent') => `color-mix(in oklab, ${color} ${pct}%, ${base})`;
export const inkColor = (color, theme = 'light') => (theme === 'dark' ? color : mixColor(color, 76, '#000'));
export const getKit = (theme = 'light') => KIT[theme] || KIT.light;

export function useTweenValue(target, ms = 450) {
    const [val, setVal] = useState(target);
    const curRef = useRef(target);

    useEffect(() => {
        if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            curRef.current = target;
            setVal(target);
            return undefined;
        }
        const start = curRef.current;
        if (start === target) return undefined;
        const t0 = performance.now();
        let raf = 0;
        const step = (now) => {
            const p = Math.min(1, (now - t0) / ms);
            const eased = 1 - Math.pow(1 - p, 3);
            curRef.current = start + (target - start) * eased;
            setVal(curRef.current);
            if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [target, ms]);

    return val;
}
