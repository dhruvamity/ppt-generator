import React, { useRef, useState } from 'react';
import { getKit, mixColor } from './plateKit.js';

/**
 * Accessible pill radiogroup for switching view modes or export formats.
 */
export function SegmentedControl({ theme = 'light', options, value, onChange, label, size = 'sm', className = '' }) {
    const k = getKit(theme);
    const h = size === 'md' ? 'h-8 px-3 text-xs' : 'h-7 px-2.5 text-xs';
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={`inline-flex items-center p-0.5 rounded-full gap-0.5 ${className}`}
            style={{ backgroundColor: k.well, boxShadow: `inset 0 0 0 1px ${k.hair}` }}
        >
            {options.map((opt) => {
                const optValue = typeof opt === 'string' ? opt : opt.value;
                const optLabel = typeof opt === 'string' ? opt : opt.label;
                const Icon = typeof opt === 'object' ? opt.icon : null;
                const active = optValue === value;
                return (
                    <button
                        key={optValue}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(optValue)}
                        className={`${h} inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors whitespace-nowrap`}
                        style={{
                            color: active ? k.fg : k.fg2,
                            backgroundColor: active ? k.sel : 'transparent',
                            boxShadow: active
                                ? (theme === 'dark' ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : '0 1px 2px rgba(20,18,10,0.08)')
                                : 'none',
                        }}
                    >
                        {Icon && <Icon size={13} aria-hidden="true" />}
                        <span>{optLabel}</span>
                    </button>
                );
            })}
        </div>
    );
}

/**
 * Ruler-tick slider with pointer capture, double-click reset, and keyboard arrow stepping.
 */
export function RulerSlider({
    theme = 'light',
    hue = '#2563eb',
    label,
    value,
    min = 0,
    max = 100,
    step = 1,
    defaultValue,
    valueText,
    railGradient,
    thumbColor,
    centerMarker = false,
    onChange,
    onDragChange,
    disabled = false,
}) {
    const ref = useRef(null);
    const dragging = useRef(false);
    const [focusVisible, setFocusVisible] = useState(false);
    const k = getKit(theme);
    const span = max - min || 1;
    const pct = Math.max(0, Math.min(1, (value - min) / span));

    const snap = (raw) => {
        const clamped = Math.max(min, Math.min(max, raw));
        const stepped = min + Math.round((clamped - min) / step) * step;
        return Number(Math.max(min, Math.min(max, stepped)).toFixed(4));
    };

    const setFromClientX = (clientX) => {
        if (disabled || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const pad = 10;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left - pad) / Math.max(1, rect.width - pad * 2)));
        onChange(snap(min + ratio * span));
    };

    const endDrag = () => {
        if (!dragging.current) return;
        dragging.current = false;
        onDragChange?.(false);
    };

    const handleKeyDown = (e) => {
        if (disabled) return;
        const jump = e.shiftKey ? step * 5 : step;
        const map = {
            ArrowRight: value + jump,
            ArrowUp: value + jump,
            ArrowLeft: value - jump,
            ArrowDown: value - jump,
            PageUp: value + step * 5,
            PageDown: value - step * 5,
            Home: min,
            End: max,
        };
        if (!(e.key in map)) return;
        e.preventDefault();
        onChange(snap(map[e.key]));
    };

    return (
        <div
            ref={ref}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={valueText || String(value)}
            aria-disabled={disabled || undefined}
            onFocus={() => setFocusVisible(true)}
            onBlur={() => setFocusVisible(false)}
            onKeyDown={handleKeyDown}
            onDoubleClick={() => { if (!disabled && defaultValue !== undefined) onChange(defaultValue); }}
            onPointerDown={(e) => {
                if (disabled) return;
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
                dragging.current = true;
                onDragChange?.(true);
                setFromClientX(e.clientX);
            }}
            onPointerMove={(e) => { if (dragging.current) setFromClientX(e.clientX); }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="relative flex-1 h-7 rounded-full select-none outline-none"
            style={{
                touchAction: 'none',
                opacity: disabled ? 0.45 : 1,
                boxShadow: focusVisible ? `0 0 0 2px ${mixColor(hue, 75)}` : 'none',
            }}
        >
            <div
                className="absolute inset-x-0 top-[9px] h-[10px] rounded-full overflow-hidden"
                style={{
                    backgroundImage: railGradient || `repeating-linear-gradient(90deg, ${k.tick} 0 2px, transparent 2px 6px)`,
                    boxShadow: railGradient ? `inset 0 0 0 1px ${k.hair}` : 'none',
                }}
            >
                {!railGradient && (
                    <div
                        style={{
                            position: 'absolute',
                            inset: '0 auto 0 0',
                            width: `${pct * 100}%`,
                            borderRadius: 999,
                            backgroundImage: `linear-gradient(90deg, ${mixColor(hue, 55, k.lo)}, ${hue})`,
                        }}
                    />
                )}
            </div>
            {centerMarker && (
                <span
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        left: '50%',
                        top: 5,
                        bottom: 5,
                        width: 2,
                        marginLeft: -1,
                        borderRadius: 2,
                        backgroundColor: k.fg3,
                    }}
                />
            )}
            <span
                data-ow-thumb=""
                style={{
                    position: 'absolute',
                    top: 4,
                    left: `calc(10px + (100% - 20px) * ${pct})`,
                    width: 20,
                    height: 20,
                    marginLeft: -10,
                    borderRadius: 999,
                    backgroundColor: thumbColor || '#ffffff',
                    border: thumbColor ? '3px solid #ffffff' : 'none',
                    boxShadow: `0 2px 7px rgba(0,0,0,${theme === 'dark' ? 0.5 : 0.22}), 0 0 0 1px ${k.hair}`,
                }}
            />
        </div>
    );
}

/**
 * Tactile switch toggle derived from Pill Toggles widget.
 */
export function SwitchPill({ theme = 'light', hue = '#2563eb', checked, onChange, label, description, id }) {
    const k = getKit(theme);
    return (
        <div className="flex items-center justify-between gap-3 py-1">
            <label htmlFor={id} className="cursor-pointer min-w-0">
                <span className="block text-sm font-medium" style={{ color: k.fg }}>{label}</span>
                {description && <span className="block text-xs mt-0.5" style={{ color: k.fg2 }}>{description}</span>}
            </label>
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className="relative shrink-0 w-11 h-6 rounded-full transition-colors p-0.5"
                style={{
                    backgroundColor: checked ? hue : k.well,
                    boxShadow: `inset 0 0 0 1px ${k.hair}`,
                }}
            >
                <span
                    data-ow-thumb=""
                    className="block w-5 h-5 rounded-full bg-white shadow transition-transform duration-200"
                    style={{ transform: checked ? 'translateX(20px)' : 'translateX(0px)' }}
                />
            </button>
        </div>
    );
}
