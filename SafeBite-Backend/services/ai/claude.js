const Anthropic = require('@anthropic-ai/sdk');

// US dollars per million tokens, which is the same as millionths of a dollar per token
const MODELS = {
    'claude-opus-5-6': { input: 4, output: 20, fallback: { input: 5, output: 25 } },
    'claude-haiku-5-5': { input: 0.1, output: 0.5 }
};
const DEFAULT_MODEL = 'claude-opus-5-6';
const MAX_TOKENS = 8000;
const MAX_IMAGE_TOKENS = 4784;

const isConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client;
const getClient = () => {
    // No automatic retry: a request that timed out may already have been paid for
    client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 90000, maxRetries: 0 });
    return client;
};

const highestCost = (model, images, promptTokens) => {
    const { fallback, ...own } = MODELS[model];
    const one = (price) => (images * MAX_IMAGE_TOKENS + promptTokens) * price.input + MAX_TOKENS * price.output;
    // A declined answer can be billed, and then the second model's answer as well
    return one(own) + (fallback ? one(fallback) : 0);
};

const costOf = (model, response) => {
    const { fallback, ...own } = MODELS[model];
    const cost = (usage, price) => ((usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0)) * price.input
        + (usage.output_tokens || 0) * price.output;
    const steps = response.usage.iterations;
    if (!steps?.length) return cost(response.usage, response.model === model || !fallback ? own : fallback);
    return steps.reduce((sum, step) => sum + cost(step, step.type === 'fallback_message' && fallback ? fallback : own), 0);
};

const ask = async ({ model, images, system, ask: question, schema }) => {
    const response = await getClient().beta.messages.create({
        model,
        max_tokens: MAX_TOKENS,
        system,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
        ...(MODELS[model].fallback && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
        messages: [{
            role: 'user',
            content: [
                ...images.map(({ type, data }) => ({ type: 'image', source: { type: 'base64', media_type: type, data } })),
                { type: 'text', text: question }
            ]
        }]
    });
    return {
        text: response.content.filter(block => block.type === 'text').at(-1)?.text,
        stopped: response.stop_reason === 'end_turn' ? null : response.stop_reason,
        microUsd: costOf(model, response)
    };
};

const wasRefused = (err) => err instanceof Anthropic.APIError && Boolean(err.status);

module.exports = { MODELS, DEFAULT_MODEL, isConfigured, highestCost, ask, wasRefused };
