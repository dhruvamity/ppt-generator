import React, { useState, useEffect } from 'react';
import MathRenderer from './MathRenderer';

function isLightHex(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.56;
}

export default function EditableBlock({ value, onChange, className, style, renderTables = false, readOnly = false, theme }) {
    const [isEditing, setIsEditing] = useState(false);
    const [tempValue, setTempValue] = useState(value || '');

    useEffect(() => {
        setTempValue(value || '');
    }, [value]);

    const handleCommit = () => {
        setIsEditing(false);
        if (tempValue !== value) onChange(tempValue);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            setTempValue(value || '');
            setIsEditing(false);
        } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            handleCommit();
        }
    };

    const renderTextWithMath = (text) => {
        if (!text) return null;
        const parts = text.split('$');
        return parts.map((part, index) => {
            if (part === '') return <span key={index}></span>;
            if (index % 2 !== 0) {
                return (
                    <span key={index} style={{ display: 'inline-block', verticalAlign: 'middle', padding: '0 0.12em' }}>
                        <MathRenderer math={part.trimStart().startsWith('\\displaystyle') ? part : `\\displaystyle ${part}`} />
                    </span>
                );
            }
            return <span key={index} style={{ whiteSpace: 'pre-wrap' }}>{part}</span>;
        });
    };

    const renderContent = (text) => {
        if (!renderTables || !text) return renderTextWithMath(text);
        const lines = text.split('\n');
        const blocks = [];
        const cells = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim());
        let paragraph = [];
        const flushParagraph = () => {
            if (paragraph.length) blocks.push(<div key={`text-${blocks.length}`} style={{ marginBottom: '0.7em' }}>{renderTextWithMath(paragraph.join('\n'))}</div>);
            paragraph = [];
        };
        for (let i = 0; i < lines.length; i++) {
            const isTable = lines[i].trim().startsWith('|') && lines[i + 1]?.includes('|') && cells(lines[i + 1]).every(cell => /^:?-{2,}:?$/.test(cell));
            if (!isTable) {
                paragraph.push(lines[i]);
                continue;
            }
            flushParagraph();
            const headings = cells(lines[i]);
            const rows = [];
            i += 2;
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                rows.push(cells(lines[i]));
                i++;
            }
            i--;
            const cellStyle = { borderBottom: '0.06em solid currentColor', padding: '0.35em 0.45em', textAlign: 'left', overflowWrap: 'anywhere' };
            blocks.push(
                <table key={`table-${blocks.length}`} style={{ width: '100%', borderCollapse: 'collapse', margin: '0.7em 0', whiteSpace: 'normal', fontSize: '0.95em' }}>
                    <thead><tr>{headings.map((heading, j) => <th key={j} style={cellStyle}>{renderTextWithMath(heading)}</th>)}</tr></thead>
                    <tbody>{rows.map((row, j) => <tr key={j}>{headings.map((_, k) => <td key={k} style={/^[−-]?\d[\d.,]*%?$/.test(row[k]) ? { ...cellStyle, whiteSpace: 'nowrap', overflowWrap: 'normal' } : cellStyle}>{renderTextWithMath((row[k] || '').replace(/\\\|/g, '|'))}</td>)}</tr>)}</tbody>
                </table>
            );
        }
        flushParagraph();
        return blocks;
    };

    const lightSlide = isLightHex(theme?.bgColor);

    if (isEditing) {
        return (
            <textarea
                autoFocus
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleCommit}
                onKeyDown={handleKeyDown}
                aria-label="Edit block text"
                className={`w-full min-h-[4em] rounded-lg p-3 font-mono outline-none resize-y border-2 shadow-sm ${
                    lightSlide
                        ? 'bg-white/95 text-slate-900 border-primary'
                        : 'bg-neutral-950/90 text-white border-sky-400'
                }`}
                style={{ ...style, fontSize: '0.85em' }}
            />
        );
    }

    return (
        <div
            onClick={readOnly ? undefined : () => setIsEditing(true)}
            className={`${readOnly ? '' : `cursor-pointer hover:outline hover:outline-1 hover:outline-dashed ${lightSlide ? 'hover:outline-primary/60' : 'hover:outline-white/60'} rounded transition-all duration-150`} ${className || ''}`}
            title={readOnly ? undefined : 'Click to edit text (Esc cancels, Ctrl+Enter saves)'}
            style={{ lineHeight: 'inherit', ...style }}
        >
            {renderContent(value)}
        </div>
    );
}
