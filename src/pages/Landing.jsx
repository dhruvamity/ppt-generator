import React, { useState } from 'react';
import { SignInButton } from '@clerk/clerk-react';
import './Landing.css';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    FileSpreadsheet,
    FileText,
    Image as ImageIcon,
    Layers3,
    Plus,
    Presentation,
    Sparkles,
    Timer,
    WandSparkles,
} from 'lucide-react';

const EXAMPLES = [
    {
        label: 'Question',
        source: 'Q.1: In a group of 60 students, 35 study Maths, 30 Physics, 25 Chemistry. 15 study M&P, 12 P&C, 10 M&C, 5 all three. Exactly one subject?\n\n(A) 26  (B) 31  (C) 36  (D) 41',
        question: 'In a group of 60 students, 35 study Maths, 30 Physics, and 25 Chemistry. 15 study M&P, 12 P&C, 10 M&C, and 5 all three. How many study exactly one?',
        answers: ['26', '31', '36', '41'],
        eyebrow: 'Q.1 · SET THEORY',
    },
    {
        label: 'Shared passage',
        source: 'Annual income / expenditure (₹ lakh):\n2021: 80 / 64 · 2022: 100 / 80\n2023: 120 / 90 · 2024: 150 / 120\n\nQ.24: In which year was profit as a % of expenditure highest?',
        context: 'Shared Passage · Annual Income & Expenditure (₹ lakh) · Q.24–Q.26',
        question: 'In which year was profit as a percentage of expenditure highest?',
        answers: ['2022', '2023', '2024', '2025'],
        eyebrow: 'Q.24 · DATA TABLE',
    },
    {
        label: 'With notation',
        source: 'Q.4: Evaluate $(1 + i)^2$ where $i^2 = -1$.\n(a) $2$  (b) $-2$  (c) $2i$  (d) $1 + 2i$',
        question: 'Evaluate (1 + i)² where i² = −1:',
        answers: ['2', '−2', '2i', '1 + 2i'],
        eyebrow: 'Q.4 · KATEX MATH',
    },
];

const SLIDE_PREVIEW_STYLES = [
    { id: 'neon', label: 'Obsidian', className: 'lp-slide-neon', rule: '#60a5fa', contextBg: 'rgba(255,255,255,0.06)', ansBg: 'rgba(255,255,255,0.05)', ansBorder: 'rgba(255,255,255,0.16)', badgeBg: 'rgba(255,255,255,0.12)' },
    { id: 'paper', label: 'Opennote', className: 'lp-slide-paper', rule: '#512906', contextBg: '#f3efe5', ansBg: '#f9f7f2', ansBorder: '#ddd6c7', badgeBg: '#ffc934' },
    { id: 'pine', label: 'Evergrid', className: 'lp-slide-pine', rule: '#d1ea67', contextBg: 'rgba(255,255,255,0.08)', ansBg: 'rgba(255,255,255,0.06)', ansBorder: 'rgba(209,234,103,0.3)', badgeBg: 'rgba(209,234,103,0.22)' },
];

const THEME_SHOWCASE = [
    { name: 'Cyberpunk Neon', bg: '#0b1021', fg: '#f8fafc', accent: '#38bdf8', pill: 'DEFAULT · BOLD' },
    { name: 'Opennote Journal', bg: '#fffdf8', fg: '#0a0a0a', accent: '#512906', pill: 'PAPER · EDITORIAL' },
    { name: 'Chronicle Proof', bg: '#ffffff', fg: '#050505', accent: '#000000', pill: 'MINIMAL · STUDIO' },
    { name: 'Evergrid Pine', bg: '#173529', fg: '#f5f4ec', accent: '#d1ea67', pill: 'STEM · CALM' },
    { name: 'Linear Obsidian', bg: '#08090a', fg: '#e5e5e6', accent: '#e4f222', pill: 'PRECISION · DARK' },
    { name: 'Blackboard Classic', bg: '#1a2d24', fg: '#f5f5ef', accent: '#fbbf24', pill: 'CLASSROOM' },
];

const FAQS = [
    {
        question: 'What content can Deckful turn into slides?',
        answer: 'Paste question banks, MCQs, Markdown notes, comprehension passages, or CSV/lesson handouts. Deckful preserves math formulas ($LaTeX$ / KaTeX), data tables, and multi-question passage links automatically.',
    },
    {
        question: 'Can I edit individual text blocks and export editable PowerPoint files?',
        answer: 'Yes. Every slide block can be clicked and edited inline with real contrast adaptation, speaker notes sync, and hybrid export to native editable .pptx slides alongside offline-ready Reveal.js HTML and printable handouts.',
    },
    {
        question: 'What Presenter and Thumbnail tools are included?',
        answer: 'Exported Reveal.js decks include a live Presenter HUD with freehand ink/highlighter, laser pointer, countdown timer, and quick student poll. You also get a 16-template SVG/JPG YouTube Thumbnail Studio with <2 MB optimization.',
    },
    {
        question: 'Is Deckful free to start?',
        answer: 'Yes — sign in with your account to author decks, customize themes, inspect templates, and export slides immediately.',
    },
];

export default function Landing() {
    const [activeExample, setActiveExample] = useState(0);
    const [previewStyleIdx, setPreviewStyleIdx] = useState(0);
    const [promptDraft, setPromptDraft] = useState('');
    const [openFaq, setOpenFaq] = useState(0);

    const example = EXAMPLES[activeExample];
    const previewStyle = SLIDE_PREVIEW_STYLES[previewStyleIdx];

    const changeExample = (offset) => {
        setActiveExample((current) => (current + offset + EXAMPLES.length) % EXAMPLES.length);
    };

    const loadPromptSample = (idx) => {
        setActiveExample(idx);
        setPromptDraft(EXAMPLES[idx].source);
    };

    return (
        <div className="landing-page">
            <main>
                {/* Hero & Interactive Prompt Workbench */}
                <section className="lp-hero">
                    <div className="lp-wrap lp-hero-grid">
                        <div className="lp-copy">
                            <div className="lp-kicker">
                                <span className="lp-kicker-dot" aria-hidden="true" />
                                Question banks & lessons, structured in seconds
                            </div>
                            <h1 className="lp-title">
                                From raw notes to <em>classroom-ready</em> slides.
                            </h1>
                            <p className="lp-lede">
                                Paste messy MCQs, LaTeX math, or shared passages. Deckful builds structured slides, blank workspace pages, lecture thumbnails, and editable <code className="font-mono text-sm">.pptx</code> decks.
                            </p>

                            {/* Horizon-style corner bracket composer */}
                            <div className="lp-composer">
                                <span className="lp-corner lp-corner-tl" aria-hidden="true" />
                                <span className="lp-corner lp-corner-tr" aria-hidden="true" />
                                <span className="lp-corner lp-corner-bl" aria-hidden="true" />
                                <span className="lp-corner lp-corner-br" aria-hidden="true" />
                                <textarea
                                    rows={2}
                                    value={promptDraft}
                                    onChange={(e) => setPromptDraft(e.target.value)}
                                    aria-label="Try pasting a sample question or topic"
                                    placeholder="Try pasting a question set or click a sample pill below…"
                                    className="w-full resize-none bg-transparent border-none outline-none text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/70 font-mono leading-relaxed"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/[0.06]">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {EXAMPLES.map((item, idx) => (
                                            <button
                                                key={item.label}
                                                type="button"
                                                onClick={() => loadPromptSample(idx)}
                                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#f6f5f4] hover:bg-[#eae8e3] text-[#3a3d45] border border-black/[0.06] transition-colors"
                                            >
                                                + {item.label}
                                            </button>
                                        ))}
                                    </div>
                                    <SignInButton mode="modal">
                                        <button className="lp-btn lp-btn-primary" type="button">
                                            Create your first deck <ArrowRight size={15} aria-hidden="true" />
                                        </button>
                                    </SignInButton>
                                </div>
                            </div>

                            <div className="lp-metrics-row" aria-label="Key capabilities">
                                <span className="lp-metric-chip"><strong>55+</strong> Slide designs</span>
                                <span className="lp-metric-chip"><strong>KaTeX</strong> Native math</span>
                                <span className="lp-metric-chip"><strong>PPTX + HTML</strong> Editable exports</span>
                                <span className="lp-metric-chip"><Check size={13} className="text-[#13a35c]" /> Free to start</span>
                            </div>
                        </div>

                        {/* Interactive Dual Pane Slide Preview */}
                        <div className="lp-demo" aria-label="Interactive slide formatting preview">
                            <div className="lp-windowbar">
                                <div className="lp-dots" aria-hidden="true">
                                    <i className="lp-dot" /><i className="lp-dot" /><i className="lp-dot" />
                                </div>
                                <span className="lp-windowlabel">RAW SOURCE → STRUCTURED SLIDE</span>
                                <div className="lp-theme-dots" role="group" aria-label="Preview slide style">
                                    {SLIDE_PREVIEW_STYLES.map((style, idx) => (
                                        <button
                                            key={style.id}
                                            type="button"
                                            aria-pressed={previewStyleIdx === idx}
                                            onClick={() => setPreviewStyleIdx(idx)}
                                            className="lp-theme-btn"
                                        >
                                            {style.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="lp-demo-grid">
                                <div className="lp-source">
                                    <div className="lp-source-head">
                                        <span className="inline-flex items-center gap-1.5"><FileText size={13} aria-hidden="true" /> Pasted Input</span>
                                        <span className="lp-enhanced-pill"><Sparkles size={10} /> Parsed</span>
                                    </div>
                                    <div className="lp-source-text" aria-live="polite">{example.source}</div>
                                </div>

                                <div className={`lp-slide ${previewStyle.className}`} aria-live="polite">
                                    <div className="lp-slide-top">
                                        <span>{example.eyebrow}</span>
                                        <i className="lp-slide-rule" style={{ background: previewStyle.rule }} />
                                    </div>
                                    {example.context && (
                                        <div className="lp-context" style={{ background: previewStyle.contextBg }}>
                                            {example.context}<br />
                                            2021: 80 / 64 · 2022: 100 / 80 · 2023: 120 / 90 · 2024: 150 / 120
                                        </div>
                                    )}
                                    <h2 className="lp-question">{example.question}</h2>
                                    <div className="lp-answers">
                                        {example.answers.map((answer, index) => (
                                            <div
                                                className="lp-answer"
                                                key={`${answer}-${index}`}
                                                style={{ background: previewStyle.ansBg, border: `1px solid ${previewStyle.ansBorder}` }}
                                            >
                                                <span className="lp-answer-letter" style={{ background: previewStyle.badgeBg }}>
                                                    {String.fromCharCode(65 + index)}
                                                </span>
                                                <span>{answer}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="lp-demo-controls">
                                <div className="lp-tabs" role="group" aria-label="Choose a question preview">
                                    {EXAMPLES.map((item, index) => (
                                        <button
                                            className="lp-tab"
                                            type="button"
                                            key={item.label}
                                            aria-pressed={activeExample === index}
                                            onClick={() => setActiveExample(index)}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        className="w-7 h-7 rounded-full border border-black/10 bg-[#f6f5f4] flex items-center justify-center hover:border-[#004ac6] text-[#3a3d45]"
                                        type="button"
                                        aria-label="Previous example"
                                        onClick={() => changeExample(-1)}
                                    >
                                        <ArrowLeft size={14} />
                                    </button>
                                    <button
                                        className="w-7 h-7 rounded-full border border-black/10 bg-[#f6f5f4] flex items-center justify-center hover:border-[#004ac6] text-[#3a3d45]"
                                        type="button"
                                        aria-label="Next example"
                                        onClick={() => changeExample(1)}
                                    >
                                        <ArrowRight size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 3-Step Workflow */}
                <section className="lp-section" id="how-it-works">
                    <div className="lp-wrap">
                        <div className="lp-section-head">
                            <div className="lp-eyebrow">Workflow · Zero Busywork</div>
                            <h2 className="lp-h2">Spend less time fixing text boxes.</h2>
                            <p className="lp-section-copy">Drop raw text, Markdown tables, or question sets. Deckful sequences title cards, sections, shared passages, blank workspaces, and solutions automatically.</p>
                        </div>
                        <div className="lp-steps">
                            <article className="lp-step">
                                <div className="lp-step-num">01</div>
                                <h3>Paste or drop source material</h3>
                                <p>Drop `.txt`, `.md`, or `.csv` files, or paste raw MCQs with formulas. Local parsing works instantaneously; AI formatting cleans unlabeled dumps.</p>
                            </article>
                            <article className="lp-step">
                                <div className="lp-step-num">02</div>
                                <h3>Review, reorder &amp; customize</h3>
                                <p>Click any text block to edit inline, mark correct answers, attach figures and speaker notes, or switch from calm paper to bold signature themes.</p>
                            </article>
                            <article className="lp-step">
                                <div className="lp-step-num">03</div>
                                <h3>Present live or export anywhere</h3>
                                <p>Export native editable `.pptx` presentations, self-contained offline Reveal.js decks with live ink/timers, printable student handouts, or lecture thumbnails.</p>
                            </article>
                        </div>
                    </div>
                </section>

                {/* Bento Capability Grid */}
                <section className="lp-section lp-section-white" id="features">
                    <div className="lp-wrap">
                        <div className="lp-section-head">
                            <div className="lp-eyebrow">Designed for Real Classrooms</div>
                            <h2 className="lp-h2">Every surface built to teach.</h2>
                            <p className="lp-section-copy">No generic corporate templates—every view respects dense equations, worked solutions, and live board writing.</p>
                        </div>
                        <div className="lp-bento">
                            <article className="lp-feature col-span-12 md:col-span-7">
                                <div className="lp-feature-icon"><Presentation size={18} /></div>
                                <h3>Hybrid Editable PowerPoint &amp; Offline HTML Decks</h3>
                                <p>Generate native editable PowerPoint slides (selectable text runs, option badges, styled tables, and sharp KaTeX math) or download offline Reveal.js HTML decks with progressive STEM fragment reveals.</p>
                            </article>
                            <article className="lp-feature col-span-12 md:col-span-5">
                                <div className="lp-feature-icon"><Timer size={18} /></div>
                                <h3>Live Presenter HUD &amp; Ink</h3>
                                <p>Built-in pen, highlighter, laser pointer, live multiple-choice class poll, and classroom countdown timer right inside exported presentations.</p>
                            </article>
                            <article className="lp-feature col-span-12 md:col-span-4">
                                <div className="lp-feature-icon"><FileSpreadsheet size={18} /></div>
                                <h3>Shared Passages &amp; Tables</h3>
                                <p>Keep common passages, data tables, and reading context paginated cleanly across dependent questions.</p>
                            </article>
                            <article className="lp-feature col-span-12 md:col-span-4">
                                <div className="lp-feature-icon"><ImageIcon size={18} /></div>
                                <h3>YouTube Thumbnail Studio</h3>
                                <p>Create series lecture covers with 16 SVG layouts, safe duration zones, color grading, rotation dial, and &lt;2 MB JPG batch ZIP export.</p>
                            </article>
                            <article className="lp-feature col-span-12 md:col-span-4">
                                <div className="lp-feature-icon"><WandSparkles size={18} /></div>
                                <h3>Worked Solutions &amp; Key</h3>
                                <p>Auto-generate blank scratch-pad workspace slides, click-to-reveal answer options, and paginated answer keys.</p>
                            </article>
                        </div>
                    </div>
                </section>

                {/* Signature Themes Preview Strip */}
                <section className="lp-section" id="themes-showcase">
                    <div className="lp-wrap">
                        <div className="lp-section-head">
                            <div className="lp-eyebrow">Curated Typography &amp; Color Quarantines</div>
                            <h2 className="lp-h2">55+ Themes. Instant Polarity.</h2>
                            <p className="lp-section-copy">Switch effortlessly between warm paper notebooks, monochrome editorial sheets, chalkboard green, and luminous darkroom themes.</p>
                        </div>
                        <div className="lp-theme-strip">
                            {THEME_SHOWCASE.map((item) => (
                                <div
                                    key={item.name}
                                    className="lp-mini-deck flex flex-col justify-between gap-5"
                                    style={{ background: item.bg, color: item.fg }}
                                >
                                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono opacity-80">
                                        <span>{item.pill}</span>
                                        <span className="w-3 h-3 rounded-full" style={{ background: item.accent }} />
                                    </div>
                                    <div>
                                        <div className="h-1 w-8 rounded-full mb-2" style={{ background: item.accent }} />
                                        <div className="text-sm font-semibold">{item.name}</div>
                                        <div className="text-[11px] opacity-70 mt-0.5">Q.1 · Worked Solutions · Key</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                <section className="lp-section lp-section-white" id="faq">
                    <div className="lp-wrap">
                        <div className="lp-section-head">
                            <div className="lp-eyebrow">Common Questions</div>
                            <h2 className="lp-h2">Clear answers before you start.</h2>
                        </div>
                        <div className="lp-faq">
                            {FAQS.map((faq, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div key={faq.question} className="lp-faq-item" data-open={isOpen}>
                                        <button
                                            type="button"
                                            className="lp-faq-trigger"
                                            aria-expanded={isOpen}
                                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                                        >
                                            <span>{faq.question}</span>
                                            <Plus size={18} aria-hidden="true" />
                                        </button>
                                        <div className="lp-faq-body" aria-hidden={!isOpen}>
                                            <div className="lp-faq-inner">{faq.answer}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Final Dark Plate CTA */}
                <section className="lp-wrap" style={{ paddingTop: 54, paddingBottom: 42 }}>
                    <div className="lp-cta">
                        <div className="max-w-xl mx-auto">
                            <div className="lp-eyebrow" style={{ color: '#93c5fd' }}>Ready for your next class</div>
                            <h2 className="lp-h2">Bring the questions. We build the deck.</h2>
                            <p>Sign in to organize lessons, customize visual themes, export editable PowerPoint files, and teach live.</p>
                            <SignInButton mode="modal">
                                <button
                                    className="lp-btn"
                                    style={{ background: '#ffffff', color: '#121316' }}
                                    type="button"
                                >
                                    Launch Deckful Studio <ArrowRight size={15} />
                                </button>
                            </SignInButton>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="lp-footer">
                <div className="lp-wrap lp-footer-inner">
                    <div className="lp-brand">
                        <Layers3 size={16} className="text-[#004ac6]" aria-hidden="true" />
                        <span>Deckful</span>
                    </div>
                    <span>Built for educators · Made With Love From Dhruv sir</span>
                </div>
            </footer>
        </div>
    );
}
