import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useStore } from '../../src/store/useStore.js';

const fetchMock = vi.fn();
const slides = [
    { qText: 'What is 2 + 2?', options: [{ label: 'a', text: '4' }] },
];

beforeEach(() => {
    useStore.setState({ isParsing: false, aiQuestions: null, rawTextBeforeAI: null });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: slides }) });
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
});

it('sends the locally detected question count and retains the source context', async () => {
    const source = 'Shared context: Use the data above.\nQ.1: What is 2 + 2?\n(A) 4';
    useStore.setState({ rawText: source });
    await useStore.getState().generateFromAI('test-session');

    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/generate$/);
    expect(request.headers.Authorization).toBe('Bearer test-session');
    expect(JSON.parse(request.body)).toEqual({ rawText: source, expectedQuestionCount: 1 });
    expect(useStore.getState().activeSlides[0].context).toBe('Use the data above.');
});

it('uses the formatter response when the input has no recognized question markers', async () => {
    const source = 'What is 2 + 2? (a) 4';
    useStore.setState({ rawText: source });
    await useStore.getState().generateFromAI('test-session');

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ rawText: source });
    expect(useStore.getState().rawText).toBe('Q.1: What is 2 + 2?\n(a) 4');
});
