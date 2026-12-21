import React from 'react';
import { getKit, inkColor, mixColor } from './plateKit.js';

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .85 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/**
 * Tactile container card derived from the Notion ow-plate pattern with inset hairline rim and optional glow.
 */
export function Plate({
    theme = 'light',
    hue = '#2563eb',
    glow = 0.16,
    radius = 20,
    padding = '18px 18px 20px',
    className = '',
    style = {},
    children,
    ...rest
}) {
    const k = getKit(theme);
    return (
        <div
            data-ow-theme={theme}
            className={`ow-plate relative isolate overflow-hidden ${className}`}
            style={{
                borderRadius: radius,
                padding,
                color: k.fg,
                backgroundColor: k.lo,
                backgroundImage: `linear-gradient(180deg, ${k.hi}, ${k.lo})`,
                boxShadow: `${k.rim}, ${k.drop}`,
                ...style,
            }}
            {...rest}
        >
            <div
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: -1,
                    pointerEvents: 'none',
                    opacity: glow,
                    transition: 'opacity 0.5s cubic-bezier(0.2, 0.7, 0.2, 1)',
                    backgroundImage: `radial-gradient(130% 78% at 50% 120%, ${hue} 0%, ${mixColor(hue, 32)} 46%, transparent 74%)`,
                }}
            />
            {k.grain > 0 && (
                <div
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: -1,
                        pointerEvents: 'none',
                        opacity: k.grain,
                        backgroundImage: GRAIN,
                        backgroundSize: '160px',
                    }}
                />
            )}
            {children}
        </div>
    );
}

/**
 * Standardized card header with accent-tinted leading icon and optional right control slot.
 */
export function PlateHead({ theme = 'light', hue = '#2563eb', icon: IconComponent, title, right, className = '' }) {
    const k = getKit(theme);
    return (
        <div className={`flex items-center justify-between gap-2 min-h-[26px] ${className}`}>
            <div className="flex items-center gap-2 min-w-0">
                {IconComponent && <IconComponent size={16} style={{ color: inkColor(hue, theme), flexShrink: 0 }} aria-hidden="true" />}
                <span className="font-semibold text-sm tracking-tight truncate" style={{ color: k.fg }}>{title}</span>
            </div>
            {right != null && <div className="flex items-center gap-2 shrink-0" style={{ color: k.fg2 }}>{right}</div>}
        </div>
    );
}

/**
 * Ruler-tick progress bar accepting both normalized (0..1) and percentage (0..100) values.
 */
export function TrackBar({ theme = 'light', hue = '#2563eb', value = 0, marker, height = 8 }) {
    const k = getKit(theme);
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const normValue = value > 1 ? value / 100 : value;
    const normMarker = marker != null ? (marker > 1 ? marker / 100 : marker) : null;
    return (
        <div
            style={{
                position: 'relative',
                height,
                borderRadius: 999,
                backgroundImage: `repeating-linear-gradient(90deg, ${k.tick} 0 2px, transparent 2px 6px)`,
            }}
        >
            <div
                style={{
                    position: 'absolute',
                    inset: '0 auto 0 0',
                    width: `${clamp(normValue) * 100}%`,
                    borderRadius: 999,
                    backgroundImage: `linear-gradient(90deg, ${mixColor(hue, 55, k.lo)}, ${hue})`,
                    boxShadow: `0 0 14px -3px ${mixColor(hue, 75)}`,
                    transition: 'width 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
                }}
            />
            {normMarker != null && (
                <div
                    style={{
                        position: 'absolute',
                        top: -4,
                        bottom: -4,
                        width: 2,
                        borderRadius: 2,
                        backgroundColor: k.fg,
                        left: `calc(${clamp(normMarker) * 100}% - 1px)`,
                    }}
                />
            )}
        </div>
    );
}

/**
 * Compact status badge pill.
 */
export function StatusChip({ theme = 'light', hue = '#2563eb', children, pulse = false }) {
    const k = getKit(theme);
    return (
        <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
            style={{
                backgroundColor: k.well,
                boxShadow: `inset 0 0 0 1px ${k.hair}`,
                color: inkColor(hue, theme),
            }}
        >
            <span
                className={`w-1.5 h-1.5 rounded-full ${pulse ? 'animate-pulse' : ''}`}
                style={{ backgroundColor: hue }}
                aria-hidden="true"
            />
            {children}
        </span>
    );
}
