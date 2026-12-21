import PptxGenJS from 'pptxgenjs';
import html2canvas from 'html2canvas';
import { buildRevealHtml } from './exportRevealJS.js';
import { deckSequence, slideData, answerLabel } from './deckSequence.js';
import { isQuestionFigure } from './questionFigure.js';
import { fileStem } from './download.js';

const SLIDE_W = 10;
const SLIDE_H = 5.625;
const COMPLEX_TEX_RE = /\\(?:frac|dfrac|tfrac|sqrt|sum|int|prod|lim|binom|begin|matrix|pmatrix|bmatrix|overline|underline|vec)/;

export const hex6 = (val, fallback = '111827') => {
    const clean = String(val || '').replace('#', '').trim().toUpperCase();
    return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
};

export function hasRichMath(text) {
    if (!text) return false;
    return COMPLEX_TEX_RE.test(String(text));
}

export function texToReadable(input) {
    if (!input) return '';
    return String(input)
        .replace(/\\(?:text|mathrm|mathbf)\{([^}]*)\}/g, '$1')
        .replace(/\\times/g, '×')
        .replace(/\\div/g, '÷')
        .replace(/\\cdot/g, '·')
        .replace(/\\pm/g, '±')
        .replace(/\\leq/g, '≤')
        .replace(/\\geq/g, '≥')
        .replace(/\\neq/g, '≠')
        .replace(/\\approx/g, '≈')
        .replace(/\\to|\\rightarrow/g, '→')
        .replace(/\\pi/g, 'π')
        .replace(/\\theta/g, 'θ')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\infty/g, '∞')
        .replace(/\^2\b/g, '²')
        .replace(/\^3\b/g, '³')
        .replace(/\$/g, '')
        .trim();
}

export function extractMarkdownTables(text) {
    const lines = String(text || '').split('\n');
    const cells = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
    const parts = [];
    let paragraph = [];

    const flush = () => {
        if (paragraph.length) {
            parts.push({ type: 'text', value: paragraph.join('\n') });
            paragraph = [];
        }
    };

    for (let i = 0; i < lines.length; i++) {
        const isTable =
            lines[i].trim().startsWith('|') &&
            lines[i + 1]?.includes('|') &&
            cells(lines[i + 1]).every((c) => /^:?-{2,}:?$/.test(c));
        if (!isTable) {
            paragraph.push(lines[i]);
            continue;
        }
        flush();
        const headers = cells(lines[i]);
        const rows = [];
        i += 2;
        while (i < lines.length && lines[i].trim().startsWith('|')) {
            rows.push(cells(lines[i]).map((cell) => cell.replace(/\\\|/g, '|')));
            i++;
        }
        i--;
        parts.push({ type: 'table', headers, rows });
    }
    flush();
    return parts;
}

function addTableToSlide(pptx, page, table, { x, y, w, textColor, accentColor, ruleColor, fontSize = 11 }) {
    const colCount = Math.max(1, table.headers.length);
    const allRows = [
        table.headers.map((h) => ({
            text: texToReadable(h),
            options: { bold: true, color: accentColor, fill: { color: ruleColor, transparency: 78 } },
        })),
        ...table.rows.map((row) =>
            Array.from({ length: colCount }, (_, idx) => ({
                text: texToReadable(row[idx] ?? ''),
                options: { color: textColor },
            })),
        ),
    ];

    page.addTable(allRows, {
        x,
        y,
        w,
        fontSize,
        fontFace: 'Arial',
        border: { type: 'solid', pt: 0.75, color: ruleColor },
        margin: [4, 6, 4, 6],
        valign: 'middle',
    });
}

export function addNativeSlideContent(pptx, page, entry, config, theme, slideClone, capturedMathPng) {
    const bg = hex6(theme.bgColor, '111827');
    const accent = hex6(theme.cyan || theme.blueOrb || theme.acidGreen, '2563EB');
    const ink = hex6(theme.textWhite, 'F8FAFC');
    const rule = hex6(theme.rule, accent);

    page.background = { color: bg };

    const isTitle = entry.kind === 'title' || entry.kind === 'section';
    const slideConfig = entry.kind === 'section' ? entry.config : config;
    const data = isTitle ? null : slideData(entry);
    const workspace = entry.kind === 'workspace';
    const watermark = String(config?.watermark || '').trim();

    // Accent rail on edge for visual signature
    page.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 0.08,
        h: SLIDE_H,
        fill: { color: accent },
        line: { color: accent, pt: 0 },
    });

    if (isTitle) {
        const pills = [slideConfig?.pill1, slideConfig?.pill2].filter(Boolean);
        let pillX = 0.75;
        for (const [i, pill] of pills.entries()) {
            const fill = i === 0 ? accent : bg;
            const textColor = i === 0 ? hex6(theme.textBlack, 'FFFFFF') : accent;
            const pw = Math.min(2.6, Math.max(1.2, pill.length * 0.11 + 0.4));
            page.addShape(pptx.ShapeType.roundRect, {
                x: pillX,
                y: 1.15,
                w: pw,
                h: 0.36,
                rectRadius: 0.18,
                fill: { color: fill },
                line: { color: accent, pt: 1.2 },
            });
            page.addText(String(pill).toUpperCase(), {
                x: pillX,
                y: 1.15,
                w: pw,
                h: 0.36,
                align: 'center',
                valign: 'middle',
                fontFace: 'Arial',
                fontSize: 10,
                bold: true,
                color: textColor,
            });
            pillX += pw + 0.18;
        }

        page.addText(
            [
                { text: `${slideConfig?.mainTitle1 || 'Presentation'}\n`, options: { color: ink } },
                { text: slideConfig?.mainTitle2 || '', options: { color: accent } },
            ],
            {
                x: 0.75,
                y: 1.75,
                w: 8.5,
                h: 1.9,
                fontFace: 'Arial',
                fontSize: 40,
                bold: true,
                valign: 'top',
            },
        );

        if (slideConfig?.footer) {
            page.addText(slideConfig.footer, {
                x: 0.75,
                y: 3.9,
                w: 8.5,
                h: 0.45,
                fontFace: 'Arial',
                fontSize: 13,
                color: ink,
                transparency: 25,
            });
        }
    } else {
        // Header badge + divider rule
        const badgeLabel = workspace ? 'WORK SPACE' : String(data?.badge || '');
        const badgeW = Math.min(2.2, Math.max(0.95, badgeLabel.length * 0.12 + 0.38));
        page.addShape(pptx.ShapeType.roundRect, {
            x: 0.6,
            y: 0.34,
            w: badgeW,
            h: 0.34,
            rectRadius: 0.12,
            fill: { color: accent },
            line: { color: accent, pt: 0 },
        });
        page.addText(badgeLabel, {
            x: 0.6,
            y: 0.34,
            w: badgeW,
            h: 0.34,
            align: 'center',
            valign: 'middle',
            fontFace: 'Arial',
            fontSize: 11,
            bold: true,
            color: hex6(theme.textBlack, '111827'),
        });
        page.addShape(pptx.ShapeType.line, {
            x: 0.6 + badgeW + 0.18,
            y: 0.51,
            w: SLIDE_W - (0.6 + badgeW + 0.78),
            h: 0,
            line: { color: rule, pt: 1 },
        });

        if (workspace) {
            // Native editable horizontal ruling lines for tablet/stylus annotations
            for (let i = 0; i < 8; i++) {
                page.addShape(pptx.ShapeType.line, {
                    x: 0.65,
                    y: 1.25 + i * 0.48,
                    w: 8.7,
                    h: 0,
                    line: { color: rule, pt: 0.75, transparency: 30 },
                });
            }
        } else if (capturedMathPng) {
            // Complex KaTeX slide body rendered cleanly with transparent background at exact slide coordinates
            page.addImage({
                data: capturedMathPng,
                x: 0,
                y: 0,
                w: SLIDE_W,
                h: SLIDE_H,
                altText: slideClone?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 1000) || badgeLabel,
            });
        } else if (entry.kind === 'key') {
            const entries = data?.entries || [];
            const cols = entries.length > 12 ? 4 : entries.length > 6 ? 3 : 2;
            const colW = 8.7 / cols;
            entries.forEach((item, i) => {
                const c = i % cols;
                const r = Math.floor(i / cols);
                page.addText(
                    [
                        { text: `${item.badge}   `, options: { bold: true, color: accent } },
                        { text: texToReadable(item.answer), options: { color: ink } },
                    ],
                    {
                        x: 0.65 + c * colW,
                        y: 0.95 + r * 0.46,
                        w: colW - 0.15,
                        h: 0.4,
                        fontFace: 'Arial',
                        fontSize: 13,
                    },
                );
            });
        } else if (entry.kind === 'solution') {
            const ans = data?.answerText ?? answerLabel(data);
            let cursorY = 0.92;
            if (ans) {
                page.addText(`Answer: ${texToReadable(ans)}`, {
                    x: 0.65,
                    y: cursorY,
                    w: 8.7,
                    h: 0.42,
                    fontFace: 'Arial',
                    fontSize: 15,
                    bold: true,
                    color: accent,
                });
                cursorY += 0.5;
            }
            for (const part of extractMarkdownTables(data?.solution || '')) {
                if (part.type === 'table') {
                    addTableToSlide(pptx, page, part, {
                        x: 0.65,
                        y: cursorY,
                        w: 8.7,
                        textColor: ink,
                        accentColor: accent,
                        ruleColor: rule,
                    });
                    cursorY += Math.min(2.6, (part.rows.length + 1) * 0.36 + 0.18);
                } else {
                    page.addText(texToReadable(part.value), {
                        x: 0.65,
                        y: cursorY,
                        w: 8.7,
                        h: Math.max(0.8, 5.0 - cursorY),
                        fontFace: 'Arial',
                        fontSize: 13,
                        color: ink,
                        valign: 'top',
                    });
                    cursorY += 1.4;
                }
            }
        } else if (['concept', 'formula', 'passage'].includes(entry.kind)) {
            let cursorY = 0.9;
            if (data?.title) {
                page.addText(data.title, {
                    x: 0.65,
                    y: cursorY,
                    w: 8.7,
                    h: 0.45,
                    fontFace: 'Arial',
                    fontSize: 18,
                    bold: true,
                    color: accent,
                });
                cursorY += 0.52;
            }
            for (const part of extractMarkdownTables(data?.qText || '')) {
                if (part.type === 'table') {
                    addTableToSlide(pptx, page, part, {
                        x: 0.65,
                        y: cursorY,
                        w: 8.7,
                        textColor: ink,
                        accentColor: accent,
                        ruleColor: rule,
                    });
                    cursorY += Math.min(2.6, (part.rows.length + 1) * 0.36 + 0.18);
                } else {
                    page.addText(texToReadable(part.value), {
                        x: 0.65,
                        y: cursorY,
                        w: 8.7,
                        h: 2.1,
                        fontFace: 'Arial',
                        fontSize: 14,
                        color: ink,
                        valign: 'top',
                    });
                    cursorY += 1.65;
                }
            }
            if (data?.formula) {
                page.addShape(pptx.ShapeType.rect, {
                    x: 0.65,
                    y: Math.min(4.2, cursorY),
                    w: 8.7,
                    h: 0.65,
                    fill: { color: rule, transparency: 78 },
                    line: { color: accent, pt: 1.5 },
                });
                page.addText(texToReadable(data.formula), {
                    x: 0.8,
                    y: Math.min(4.2, cursorY),
                    w: 8.4,
                    h: 0.65,
                    fontFace: 'Arial',
                    fontSize: 14,
                    color: ink,
                    valign: 'middle',
                });
            }
        } else {
            // Native editable Question Slide
            const hasFig = isQuestionFigure(data?.figure);
            const hasContext = Boolean(data?.context?.trim());
            const split = hasFig || hasContext;
            const qX = split ? 4.95 : 0.65;
            const qW = split ? 4.45 : 8.7;

            if (split) {
                let leftY = 0.92;
                if (hasFig) {
                    page.addImage({
                        data: data.figure,
                        x: 0.6,
                        y: leftY,
                        w: 4.05,
                        h: hasContext ? 1.85 : 3.9,
                        sizing: { type: 'contain', w: 4.05, h: hasContext ? 1.85 : 3.9 },
                    });
                    leftY += hasContext ? 1.98 : 0;
                }
                if (hasContext) {
                    for (const part of extractMarkdownTables(data.context)) {
                        if (part.type === 'table') {
                            addTableToSlide(pptx, page, part, {
                                x: 0.6,
                                y: leftY,
                                w: 4.05,
                                textColor: ink,
                                accentColor: accent,
                                ruleColor: rule,
                                fontSize: 10,
                            });
                            leftY += Math.min(2.4, (part.rows.length + 1) * 0.34 + 0.16);
                        } else {
                            page.addText(texToReadable(part.value), {
                                x: 0.6,
                                y: leftY,
                                w: 4.05,
                                h: Math.max(0.9, 5.0 - leftY),
                                fontFace: 'Arial',
                                fontSize: 12,
                                color: ink,
                                valign: 'top',
                            });
                            leftY += 1.2;
                        }
                    }
                }
                page.addShape(pptx.ShapeType.line, {
                    x: 4.78,
                    y: 0.92,
                    w: 0,
                    h: 4.1,
                    line: { color: accent, pt: 0.75, transparency: 40 },
                });
            }

            let y = 0.92;
            if (data?.contextReference) {
                page.addText(data.contextReference, {
                    x: qX,
                    y,
                    w: qW,
                    h: 0.32,
                    fontFace: 'Arial',
                    fontSize: 11,
                    bold: true,
                    color: accent,
                });
                y += 0.36;
            }
            const promptText = texToReadable(data?.qText || '');
            const promptH = Math.min(2.3, Math.max(0.75, Math.ceil(promptText.length / (split ? 42 : 76)) * 0.35 + 0.25));
            page.addText(promptText, {
                x: qX,
                y,
                w: qW,
                h: promptH,
                fontFace: 'Arial',
                fontSize: split ? 14 : 16,
                color: ink,
                valign: 'top',
            });
            y += promptH + 0.18;

            const options = Array.isArray(data?.options) ? data.options : [];
            if (options.length > 0) {
                const cols = split ? 1 : options.every((o) => String(o.text || '').length < 18) && options.length === 4 ? 2 : 2;
                const cellW = qW / cols;
                options.forEach((opt, i) => {
                    const col = i % cols;
                    const row = Math.floor(i / cols);
                    const ox = qX + col * cellW;
                    const oy = y + row * 0.56;
                    if (oy > 4.95) return;
                    const lbl = String(opt.label || String.fromCharCode(65 + i)).replace(/[().]/g, '').toUpperCase();
                    page.addShape(pptx.ShapeType.roundRect, {
                        x: ox,
                        y: oy,
                        w: cellW - 0.12,
                        h: 0.46,
                        rectRadius: 0.08,
                        fill: { color: rule, transparency: 82 },
                        line: { color: rule, pt: 0.75, transparency: 40 },
                    });
                    page.addText(
                        [
                            { text: `(${lbl})  `, options: { bold: true, color: accent } },
                            { text: texToReadable(opt.text), options: { color: ink } },
                        ],
                        {
                            x: ox + 0.08,
                            y: oy,
                            w: cellW - 0.26,
                            h: 0.46,
                            fontFace: 'Arial',
                            fontSize: 13,
                            valign: 'middle',
                        },
                    );
                });
            }
        }
    }

    if (watermark) {
        page.addText(watermark, {
            x: 0.65,
            y: 5.25,
            w: 8.7,
            h: 0.25,
            fontFace: 'Arial',
            fontSize: 9,
            bold: true,
            color: accent,
            transparency: 35,
            align: 'right',
        });
    }

    const noteParts = [];
    if (['question', 'concept', 'formula'].includes(entry?.kind)) {
        if (entry.slide?.answer) noteParts.push(`Answer: ${answerLabel(entry.slide) || entry.slide.answer}`);
        if (entry.slide?.notes) noteParts.push(entry.slide.notes);
    }
    if (noteParts.length) {
        page.addNotes(noteParts.join('\n\n'));
    }
}

function slideNeedsMathRaster(entry) {
    if (!entry || entry.kind === 'title' || entry.kind === 'section' || entry.kind === 'workspace') return false;
    const d = slideData(entry);
    if (!d) return false;
    if (entry.kind === 'key') return (d.entries || []).some((e) => hasRichMath(e.answer));
    return (
        hasRichMath(d.qText) ||
        hasRichMath(d.context) ||
        hasRichMath(d.solution) ||
        hasRichMath(d.formula) ||
        (Array.isArray(d.options) && d.options.some((o) => hasRichMath(o.text)))
    );
}

export async function exportPowerPoint(config, slides, theme, layout, assets, onProgress = () => {}, { mode = 'editable' } = {}) {
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'DECKFUL', width: SLIDE_W, height: SLIDE_H });
    pptx.layout = 'DECKFUL';
    pptx.title = [config.mainTitle1, config.mainTitle2].filter(Boolean).join(' ');

    const sequence = deckSequence(config, slides);
    const frame = document.createElement('iframe');
    frame.title = 'PowerPoint slide rendering';
    frame.style.cssText = 'position:fixed;left:-1300px;top:0;width:1280px;height:720px;border:0;pointer-events:none';
    let deadline;
    const ready = new Promise((_, reject) => {
        deadline = setTimeout(() => reject(new Error('The presentation renderer did not start. Try again.')), 20_000);
    });

    try {
        await Promise.race([
            ready,
            new Promise((resolve, reject) => {
                frame.onload = resolve;
                frame.onerror = () => reject(new Error('Could not load the presentation.'));
                frame.srcdoc = buildRevealHtml(config, slides, theme, layout, assets, { embedded: true });
                document.body.appendChild(frame);
            }),
        ]);
        if (!frame.contentWindow.slidesReady) throw new Error('Could not render the presentation.');
        await Promise.race([ready, frame.contentWindow.slidesReady]);
        clearTimeout(deadline);

        const doc = frame.contentDocument;
        const warning = doc.getElementById('slide-overflow-warning');
        if (!warning.hidden) throw new Error(warning.textContent.replace('PDF', 'PowerPoint'));
        const items = [...doc.querySelectorAll('.slides .slide-container')];
        const stage = doc.createElement('div');
        stage.className = 'reveal';
        stage.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;z-index:10000';
        doc.body.appendChild(stage);

        for (const [index, item] of items.entries()) {
            onProgress(index + 1, items.length);
            const clone = item.cloneNode(true);
            clone.querySelectorAll('.answer-opt').forEach((node) => node.classList.remove('visible'));
            clone.querySelectorAll('.answer-line').forEach((node) => node.remove());
            stage.replaceChildren(clone);

            const page = pptx.addSlide();
            const entry = sequence[index];

            if (mode === 'snapshot') {
                const canvas = await html2canvas(clone, {
                    width: 1280,
                    height: 720,
                    windowWidth: 1280,
                    windowHeight: 720,
                    scale: 1.5,
                    backgroundColor: null,
                    logging: false,
                });
                page.addImage({
                    data: canvas.toDataURL('image/png'),
                    x: 0,
                    y: 0,
                    w: SLIDE_W,
                    h: SLIDE_H,
                    altText: clone.textContent.trim().replace(/\s+/g, ' ').slice(0, 1000),
                });
                if (['question', 'concept', 'formula'].includes(entry?.kind) && entry.slide.notes) {
                    page.addNotes(entry.slide.notes);
                }
                canvas.width = canvas.height = 0;
            } else {
                let capturedMathPng = null;
                if (slideNeedsMathRaster(entry)) {
                    const fitNode = clone.querySelector('.q-fit');
                    if (fitNode) {
                        const keep = new Set();
                        let cur = fitNode;
                        while (cur && cur !== clone) {
                            keep.add(cur);
                            cur = cur.parentElement;
                        }
                        clone.querySelectorAll('*').forEach((el) => {
                            if (!keep.has(el) && !fitNode.contains(el)) {
                                el.style.opacity = '0';
                            }
                        });
                        clone.style.backgroundColor = 'transparent';
                        const canvas = await html2canvas(clone, {
                            width: 1280,
                            height: 720,
                            windowWidth: 1280,
                            windowHeight: 720,
                            scale: 1.5,
                            backgroundColor: null,
                            logging: false,
                        });
                        capturedMathPng = canvas.toDataURL('image/png');
                        canvas.width = canvas.height = 0;
                    }
                }
                addNativeSlideContent(pptx, page, entry, config, theme, clone, capturedMathPng);
            }
        }
        await pptx.writeFile({ fileName: fileStem(pptx.title) + '.pptx', compression: true });
    } finally {
        clearTimeout(deadline);
        frame.remove();
    }
}
