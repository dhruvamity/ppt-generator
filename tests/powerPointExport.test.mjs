import assert from 'node:assert/strict';
import test from 'node:test';
import PptxGenJS from 'pptxgenjs';
import {
    addNativeSlideContent,
    extractMarkdownTables,
    hasRichMath,
    texToReadable,
} from '../src/utils/powerPointExport.js';
import { buildRevealHtml } from '../src/utils/exportRevealJS.js';
import { deckSequence } from '../src/utils/deckSequence.js';
import { THEMES } from '../src/utils/themeConfig.js';

function createMockPage() {
    const ops = { texts: [], shapes: [], tables: [], images: [], notes: [], background: null };
    return {
        ops,
        set background(val) {
            ops.background = val;
        },
        get background() {
            return ops.background;
        },
        addText(text, opts) {
            ops.texts.push({ text, opts });
        },
        addShape(type, opts) {
            ops.shapes.push({ type, opts });
        },
        addTable(rows, opts) {
            ops.tables.push({ rows, opts });
        },
        addImage(opts) {
            ops.images.push(opts);
        },
        addNotes(note) {
            ops.notes.push(note);
        },
    };
}

test('texToReadable and hasRichMath distinguish simple Unicode math from multi-row TeX', () => {
    assert.equal(texToReadable('$a \\times b \\geq c$'), 'a × b ≥ c');
    assert.equal(hasRichMath('Solve $x + 2 = 5$'), false);
    assert.equal(hasRichMath('Evaluate $\\frac{1}{2} + \\sqrt{9}$'), true);
});

test('extractMarkdownTables parses markdown pipe tables separately from prose', () => {
    const parts = extractMarkdownTables('Summary above.\n| X | Y |\n| --- | --- |\n| 1 | 4 |\nDone.');
    assert.equal(parts.length, 3);
    assert.equal(parts[0].type, 'text');
    assert.equal(parts[1].type, 'table');
    assert.deepEqual(parts[1].headers, ['X', 'Y']);
    assert.deepEqual(parts[1].rows, [['1', '4']]);
});

test('addNativeSlideContent creates editable shapes, option pills, tables, workspaces, notes, and watermarks', () => {
    const pptx = new PptxGenJS();
    const theme = THEMES['opennote-journal'];
    const config = {
        mainTitle1: 'Number',
        mainTitle2: 'Theory',
        pill1: 'QUANT',
        pill2: '2026',
        footer: 'Practice Session',
        watermark: 'Dhruv Academy',
        insertBlankSlides: true,
    };
    const slides = [
        {
            badge: 'Q.1',
            qText: 'What is $3 \\times 4$?',
            context: '| A | B |\n| --- | --- |\n| 3 | 4 |',
            options: [
                { label: 'a', text: '7' },
                { label: 'b', text: '12' },
            ],
            answer: 'b',
            notes: 'Multiply directly.',
        },
    ];
    const sequence = deckSequence(config, slides);
    assert.equal(sequence.length, 3);

    const pages = sequence.map((entry) => {
        const page = createMockPage();
        addNativeSlideContent(pptx, page, entry, config, theme, null, null);
        return page;
    });

    // Title slide: pills + title + footer + watermark
    assert.equal(pages[0].ops.background.color, 'FAF8F5');
    assert.ok(pages[0].ops.shapes.some((s) => s.type === pptx.ShapeType.roundRect));
    assert.ok(pages[0].ops.texts.some((t) => JSON.stringify(t.text).includes('Number')));
    assert.ok(pages[0].ops.texts.some((t) => t.text === 'Dhruv Academy'));

    // Question slide: native table + editable prompt + native option pills + notes + watermark
    assert.equal(pages[1].ops.tables.length, 1);
    assert.ok(pages[1].ops.texts.some((t) => t.text === 'What is 3 × 4?'));
    assert.ok(pages[1].ops.shapes.filter((s) => s.type === pptx.ShapeType.roundRect).length >= 3);
    assert.match(pages[1].ops.notes[0], /Answer: \(B\)/);
    assert.match(pages[1].ops.notes[0], /Multiply directly/);

    // Workspace slide: WORK SPACE badge + 8 ruled horizontal lines
    assert.ok(pages[2].ops.texts.some((t) => t.text === 'WORK SPACE'));
    assert.equal(pages[2].ops.shapes.filter((s) => s.type === pptx.ShapeType.line).length, 9);
});

test('buildRevealHtml embeds motion presets and Notion signature themes safely', () => {
    const html = buildRevealHtml(
        { mainTitle1: 'Opennote', mainTitle2: 'Suite', revealAnswers: true },
        [{ badge: 'Q.1', qText: 'Prime check?', options: [{ label: 'a', text: '7' }], answer: 'a' }],
        THEMES['linear-obsidian'],
        'modern-sidebar',
        {},
        { motionPreset: 'stem' },
    );
    assert.match(html, /data-motion="stem"/);
    assert.match(html, /prefers-reduced-motion: reduce/);
    assert.match(html, /id="presenter-bar"/);
});
