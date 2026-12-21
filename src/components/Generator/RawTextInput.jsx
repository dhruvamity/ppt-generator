import React, { useEffect, useState } from 'react';
import { useStore, parseLocalText } from '../../store/useStore';
import {
    CheckCircle,
    Eraser,
    FileText,
    FileUp,
    FlaskConical,
    Loader2,
    Sparkles,
    Undo2,
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { StatusChip } from '../ui/Plate';

const SAMPLE_SNIPPETS = [
    {
        id: 'stem-physics',
        label: 'Physics ($E=mc^2$)',
        text: `# Kinematics & Energy Drill\n## Conceptual Review\n1. A particle of mass $2\\text{ kg}$ moves with velocity $v = 6\\text{ m/s}$. What is its kinetic energy $K = \\frac{1}{2}mv^2$?\n(a) 18 J\n(b) 36 J\n(c) 72 J\n(d) 12 J\nAnswer: (b)\nSolution: Using $K = \\frac{1}{2}mv^2 = \\frac{1}{2}(2)(6^2) = 36\\text{ J}$.`,
    },
    {
        id: 'data-table',
        label: 'Data Table DI',
        text: `# Quantitative Data Interpretation\nPassage: Quarterly revenue (in ₹ Cr) across regions.\n| Region | Q1 | Q2 | Q3 |\n| --- | --- | --- | --- |\n| North | 42 | 58 | 71 |\n| South | 65 | 49 | 88 |\nQ1. Which region showed monotonic growth across Q1 to Q3?\n(a) North only\n(b) South only\n(c) Both\n(d) Neither\nAnswer: (a)\nSolution: North rises $42 \\to 58 \\to 71$, while South dips in Q2 ($65 \\to 49$).`,
    },
];

const PIPELINE_STAGES = ['Queued', 'Parsing Math', 'Structuring Slides', 'Synced'];

export default function RawTextInput() {
    const {
        rawText,
        setRawText,
        isParsing,
        setAiQuestions,
        setActiveSlides,
        activeSlides,
        aiQuestions,
        loadExample,
        undoAiFormat,
        rawTextBeforeAI,
        logActivity,
    } = useStore();
    const { getToken } = useAuth();
    const [isDragging, setIsDragging] = useState(false);

    // Auto-sync text changes to preview (skip when AI formatted data is active)
    useEffect(() => {
        if (aiQuestions) return; // AI data is authoritative, don't overwrite
        const timer = setTimeout(() => {
            if (!rawText.trim()) {
                setActiveSlides([]);
                return;
            }
            setRawText(rawText);
            const parsed = parseLocalText(rawText);
            setActiveSlides(parsed);
        }, 500);
        return () => clearTimeout(timer);
    }, [rawText, setRawText, setActiveSlides, aiQuestions]);

    const handleAutoFormat = async () => {
        if (!rawText.trim()) return;
        const token = await getToken();
        useStore.getState().generateFromAI(token);
        logActivity('ai', 'Running AI slide formatter', `${rawText.length} chars`);
    };

    const handleTextChange = (e) => {
        if (aiQuestions) {
            setAiQuestions(null);
        }
        setRawText(e.target.value);
    };

    const importTextFile = async (file) => {
        if (!file) return;
        try {
            const text = await file.text();
            if (!text.trim()) {
                toast.error('Selected file is empty.');
                return;
            }
            if (aiQuestions) setAiQuestions(null);
            setRawText(text);
            logActivity('import', `Imported "${file.name}"`, `${text.length} chars`);
            toast.success(`Loaded ${file.name}`);
        } catch {
            toast.error('Could not read file contents.');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) importTextFile(file);
    };

    const lineCount = rawText ? rawText.split(/\r?\n/).filter((l) => l.trim()).length : 0;

    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`hairline-card p-6 flex flex-col gap-4 transition-colors ${
                isDragging ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : ''
            }`}
        >
            <div className="flex justify-between items-center flex-wrap gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <FileText size={17} />
                    </span>
                    <div>
                        <h2 className="font-headline-md text-lg font-semibold text-on-surface">
                            Source Outline & Questions
                        </h2>
                        <p className="text-xs text-on-surface-variant">
                            Paste MCQs, drop a <code className="font-mono">.txt/.md</code> file, or try a quick sample.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {rawTextBeforeAI != null && (
                        <button
                            type="button"
                            onClick={undoAiFormat}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label-md text-xs font-medium border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                        >
                            <Undo2 size={14} /> Undo AI formatting
                        </button>
                    )}

                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label-md text-xs font-medium border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer transition-colors">
                        <FileUp size={14} />
                        <span>Import .txt/.md</span>
                        <input
                            type="file"
                            accept=".txt,.md,.csv,text/plain,text/markdown"
                            className="sr-only"
                            onChange={(e) => {
                                importTextFile(e.target.files?.[0]);
                                e.target.value = '';
                            }}
                        />
                    </label>

                    {!rawText.trim() && (
                        <button
                            type="button"
                            onClick={loadExample}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label-md text-xs font-medium border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                        >
                            <FlaskConical size={14} /> Load example
                        </button>
                    )}

                    {rawText.trim() && (
                        <button
                            type="button"
                            aria-label="Clear source text"
                            onClick={() => {
                                if (aiQuestions) setAiQuestions(null);
                                setRawText('');
                            }}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-label-md text-xs text-on-surface-variant hover:text-error border border-outline-variant transition-colors"
                        >
                            <Eraser size={13} /> Clear
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleAutoFormat}
                        disabled={isParsing || !rawText.trim()}
                        className="flex items-center gap-2 bg-primary text-on-primary hover:bg-primary-container px-4 py-1.5 rounded-lg font-label-md text-xs font-semibold transition-all disabled:opacity-50 shadow-sm"
                    >
                        {isParsing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        {isParsing ? 'Formatting...' : 'Auto-Format with AI'}
                    </button>
                </div>
            </div>

            {/* Quick preset chips when empty */}
            {!rawText.trim() && (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-outline">Try starter:</span>
                    {SAMPLE_SNIPPETS.map((sample) => (
                        <button
                            key={sample.id}
                            type="button"
                            onClick={() => {
                                if (aiQuestions) setAiQuestions(null);
                                setRawText(sample.text);
                            }}
                            className="px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary text-xs font-medium text-on-surface transition-colors"
                        >
                            {sample.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Deploy Pipeline bar while AI formatting */}
            {isParsing && (
                <div
                    role="status"
                    aria-live="polite"
                    className="rounded-xl bg-inverse-surface text-inverse-on-surface px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap"
                >
                    <div className="flex items-center gap-2">
                        <StatusChip theme="dark" hue="#38bdf8" pulse>
                            AI Pipeline Running
                        </StatusChip>
                        <span className="text-xs text-white/75">Structuring LaTeX math, tables & options...</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                        {PIPELINE_STAGES.map((stage, i) => (
                            <span
                                key={stage}
                                className={`px-2 py-0.5 rounded ${
                                    i < 2 ? 'bg-sky-500/20 text-sky-300' : 'bg-white/10 text-white/60'
                                }`}
                            >
                                {stage}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div className="relative">
                <textarea
                    value={rawText}
                    onChange={handleTextChange}
                    aria-label="Source questions and lesson text"
                    className="w-full h-72 bg-surface-container-low/50 border border-outline-variant rounded-xl p-4 text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest font-mono text-[13px] leading-relaxed resize-y transition-colors"
                    placeholder="Paste your questions here — one per line, options as (a) (b) (c) (d). Drag a .txt/.md file here or click Load example."
                    spellCheck="false"
                />

                {aiQuestions && !isParsing && (
                    <div className="absolute bottom-3 right-3 bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded-md flex items-center gap-1.5 text-xs font-semibold shadow-sm border border-secondary/20">
                        <CheckCircle size={13} /> AI Formatting Active
                    </div>
                )}
            </div>

            <div className="text-xs text-on-surface-variant flex flex-wrap justify-between gap-2 px-1">
                <span>Local engine updates live on every pause. Use AI formatting for unstructured pastes.</span>
                <span className="font-mono text-[11px] text-outline tabular-nums-strict">
                    {activeSlides.length} items · {lineCount} lines · {rawText.length} chars
                </span>
            </div>
        </div>
    );
}
