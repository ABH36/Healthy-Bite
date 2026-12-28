// US dollars per million tokens on the paid plan, from January 2027
const MODELS = {
    'gemini-3.8-flash': { input: 1.5, output: 7.5 },
    'gemini-3.6-flash': { input: 1.5, output: 7.5 },
    'gemini-3.5-flash-lite': { input: 0.3, output: 2.5 }
};
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const BACKUP_MODEL = 'gemini-3.6-flash'; // slower, for when Google's servers for the first one are full
const BUSY = [429, 500, 503];
const RETRY_MS = 1500;
const TIMEOUT_MS = 45000;
const MAX_TOKENS = 8000; // thinking included
const MAX_IMAGE_TOKENS = 2240;

// On the free plan Google may use the photos and let people look at them.
// That is fine for our own tests, not for the photos of users.
const isConfigured = () => Boolean(process.env.GEMINI_API_KEY)
    && (process.env.GEMINI_PAID_PLAN === 'yes' || !(process.env.NODE_ENV === 'production' || process.env.RENDER));

class GeminiError extends Error {
    constructor(status, code) { super(`Gemini answered ${status}`); this.status = status; this.code = code; }
}

// Google does not charge for a refused request, so at most one attempt costs money: the dearest one
const highestCost = (model, images, promptTokens) => Math.max(...[model, BACKUP_MODEL].map(name => (
    (images * MAX_IMAGE_TOKENS + promptTokens) * MODELS[name].input + MAX_TOKENS * MODELS[name].output)));

const askOnce = async ({ model, images, system, ask: question, schema }) => {
    const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
    const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{
                role: 'user',
                parts: [
                    // Small print needs the highest resolution
                    ...images.map(({ type, data }) => ({ inlineData: { mimeType: type, data }, mediaResolution: { level: 'MEDIA_RESOLUTION_ULTRA_HIGH' } })),
                    { text: question }
                ]
            }],
            generationConfig: { maxOutputTokens: MAX_TOKENS, thinkingConfig: { thinkingLevel: 'LOW' }, responseMimeType: 'application/json', responseJsonSchema: schema }
        })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new GeminiError(res.status, data?.error?.status);

    const { promptTokenCount = 0, candidatesTokenCount = 0, thoughtsTokenCount = 0 } = data?.usageMetadata || {};
    const candidate = data?.candidates?.[0];
    const reason = candidate?.finishReason || data?.promptFeedback?.blockReason || 'EMPTY';
    return {
        text: candidate?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join(''),
        stopped: reason === 'STOP' ? null : reason,
        microUsd: promptTokenCount * MODELS[model].input + (candidatesTokenCount + thoughtsTokenCount) * MODELS[model].output
    };
};

const ask = async (request) => {
    const attempts = [request.model, request.model, BACKUP_MODEL];
    for (const [i, model] of attempts.entries()) {
        try { return await askOnce({ ...request, model }); }
        catch (err) {
            // Only a clear "busy" is tried again. A request that timed out may already have been paid for.
            if (!BUSY.includes(err.status) || i === attempts.length - 1) throw err;
            await new Promise(resolve => setTimeout(resolve, RETRY_MS));
        }
    }
};

const wasRefused = (err) => err instanceof GeminiError;

module.exports = { MODELS, DEFAULT_MODEL, isConfigured, highestCost, ask, wasRefused };
