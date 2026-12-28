
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const generateAIResponse = async (message) => {
    if (process.env.AI_AGENTS_ENABLED !== "true") {
        throw new Error("AI assistant is currently disabled.");
    }

    if (process.env.AI_PROVIDER !== "openrouter") {
        throw new Error("Unsupported AI provider.");
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        throw new Error("OpenRouter API key is not configured.");
    }

    const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "X-Title": "School Diary AI Assistant",
        },
        body: JSON.stringify({
            model: "openrouter/free",
            messages: [
                {
                    role: "system",
                    content:
                        "You are the AI assistant of School Diary. Help school administrators with clear, accurate and practical answers. Do not claim to access or modify school data unless an authorized tool explicitly provides that capability.",
                },
                {
                    role: "user",
                    content: message,
                },
            ],
        }),
        signal: AbortSignal.timeout(30000),
    });

    const result = await response.json();

    if (!response.ok) {
        console.error("OpenRouter API error:", result);
        throw new Error("Failed to generate AI response.");
    }

    const aiMessage = result.choices?.[0]?.message?.content;

    if (!aiMessage) {
        throw new Error("AI returned an empty response.");
    }

    return aiMessage;
};
