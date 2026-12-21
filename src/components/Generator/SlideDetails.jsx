import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FileText, Image as ImageIcon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { readQuestionFigure } from '../../utils/questionFigure.js';

export default function SlideDetails({ slide, index }) {
    const update = useStore((state) => state.updateSlideDetails);
    const [loading, setLoading] = useState(false);

    async function attach(file) {
        if (!file || loading) return;
        setLoading(true);
        try {
            const figure = await readQuestionFigure(file);
            // A slow decode must not attach the figure to a reordered or deleted question.
            const slides = useStore.getState().activeSlides;
            const position = slides.indexOf(slide);
            if (position < 0) throw new Error('The question changed. Attach the figure again.');
            update(position, { figure });
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    }

    const hasNotes = Boolean(String(slide.notes || '').trim());
    const hasFigure = Boolean(slide.figure);

    return (
        <details className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm">
            <summary className="cursor-pointer flex items-center justify-between gap-2 text-xs font-medium text-on-surface select-none">
                <span className="flex items-center gap-2">
                    <FileText size={14} className="text-outline" />
                    {slide.kind ? 'Lesson slide details' : 'Figure and speaker notes'}
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[10px]">
                    {hasFigure && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                            <ImageIcon size={10} /> Figure
                        </span>
                    )}
                    {hasNotes && (
                        <span className="px-1.5 py-0.5 rounded bg-secondary/10 text-secondary">
                            Notes ✓
                        </span>
                    )}
                </span>
            </summary>
            <div className="mt-3 grid gap-3 pt-2 border-t border-outline-variant/60">
                {slide.kind ? (
                    <>
                        <label className="text-xs font-medium text-on-surface-variant">
                            Slide heading
                            <input
                                className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-low/50 p-2 text-sm text-on-surface focus:border-primary outline-none"
                                value={slide.title}
                                onChange={(event) => update(index, { title: event.target.value })}
                            />
                        </label>
                        <label className="text-xs font-medium text-on-surface-variant">
                            Formula box
                            <input
                                className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-low/50 p-2 text-sm font-mono text-on-surface focus:border-primary outline-none"
                                placeholder="Wrap LaTeX in $…$"
                                value={slide.formula || ''}
                                onChange={(event) => update(index, { formula: event.target.value })}
                            />
                        </label>
                    </>
                ) : (
                    <>
                        <label className="text-xs font-medium text-on-surface-variant">
                            Attach figure
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="mt-1 block w-full text-xs text-on-surface"
                                disabled={loading}
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = '';
                                    attach(file);
                                }}
                            />
                        </label>
                        <div
                            tabIndex={0}
                            className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-2.5 text-xs text-on-surface-variant focus:border-primary outline-none"
                            onPaste={(event) => {
                                const file = [...event.clipboardData.files].find((item) =>
                                    item.type.startsWith('image/'),
                                );
                                if (file) {
                                    event.preventDefault();
                                    attach(file);
                                }
                            }}
                        >
                            Focus here to paste an image from the clipboard.
                        </div>
                        {slide.figure && (
                            <div className="flex items-center justify-between gap-2">
                                <img
                                    src={slide.figure}
                                    alt="Attached slide figure"
                                    className="h-12 w-20 object-contain rounded border border-outline-variant bg-white"
                                />
                                <button
                                    type="button"
                                    className="text-xs font-medium text-error hover:underline"
                                    onClick={() => update(index, { figure: undefined })}
                                >
                                    Remove figure
                                </button>
                            </div>
                        )}
                    </>
                )}
                <label className="text-xs font-medium text-on-surface-variant">
                    Speaker notes
                    <textarea
                        className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-low/50 p-2.5 text-sm text-on-surface focus:border-primary outline-none"
                        rows={3}
                        value={slide.notes || ''}
                        onChange={(event) => update(index, { notes: event.target.value })}
                    />
                </label>
            </div>
        </details>
    );
}
