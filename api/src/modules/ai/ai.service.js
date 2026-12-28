
import {
    getTotalStudentCount,
    getStudentCountByClass,
} from "../students/student.model.js";

const OPENROUTER_URL =
    "https://openrouter.ai/api/v1/chat/completions";

const NOTICE_CATEGORIES = [
    "GENERAL",
    "ACADEMIC",
    "EXAM",
    "EVENT",
];

const NOTICE_PRIORITIES = [
    "NORMAL",
    "IMPORTANT",
];

const SYSTEM_PROMPT = `
You are the AI assistant of School Diary.

Help school administrators with clear, accurate and practical answers.

Rules:

1. Use get_total_student_count for total registered student questions.
2. Use get_student_count_by_class for class-wise student count questions.
3. Use database tools for actual school statistics.
4. Never guess or invent database information.
5. Only report information returned by authorized database tools.
6. Never claim to modify, create, publish or delete school data.
7. Always respond in the language used by the administrator.
8. When asked to create or prepare a notice, you MUST call prepare_notice_draft.
9. Generate a complete and professional notice draft.
10. Use only these categories: GENERAL, ACADEMIC, EXAM, EVENT.
11. Use only these priorities: NORMAL, IMPORTANT.

IMPORTANT DATE RULES:

12. expiryDate means ONLY the date when the notice expires.
13. Event dates, holiday dates, exam dates and program dates are NOT expiry dates.
14. If the administrator does not explicitly request a notice expiry date, ALWAYS set expiryDate to null.
15. Never use an event date as expiryDate.
16. If expiryDate is provided, use YYYY-MM-DD format.
17. Bengali dates such as ১৪ এপ্রিল must be included in the notice description when relevant.
18. Do not confuse a holiday date with a notice expiry date.
19. Never assume the current year if the administrator has not provided it and it cannot be reliably determined.
20. Never publish or save a notice.
21. Never leave title or description empty.
22. Understand Bengali commands and Bengali dates correctly.
`;

const AI_TOOLS = [
    {
        type: "function",
        function: {
            name: "get_total_student_count",
            description:
                "Get the actual total number of registered students.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
                additionalProperties: false,
            },
        },
    },
    {
        type: "function",
        function: {
            name: "get_student_count_by_class",
            description:
                "Get the number of registered students in each class.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
                additionalProperties: false,
            },
        },
    },
    {
        type: "function",
        function: {
            name: "prepare_notice_draft",
            description:
                "Prepare a complete school notice draft when the administrator asks to create or write a notice. This tool never saves or publishes the notice. Event dates must be included in the description, never in expiryDate unless the administrator explicitly requests an expiry date.",
            parameters: {
                type: "object",
                properties: {
                    title: {
                        type: "string",
                        description:
                            "A clear and professional notice title.",
                    },
                    description: {
                        type: "string",
                        description:
                            "The complete notice content. Include all event dates, holiday dates and relevant instructions.",
                    },
                    category: {
                        type: "string",
                        enum: NOTICE_CATEGORIES,
                    },
                    priority: {
                        type: "string",
                        enum: NOTICE_PRIORITIES,
                    },
                    expiryDate: {
                        type: ["string", "null"],
                        description:
                            "Only the notice expiry date in YYYY-MM-DD format. Must be null if the administrator did not explicitly request an expiry date. Never put an event date here.",
                    },
                },
                required: [
                    "title",
                    "description",
                    "category",
                    "priority",
                    "expiryDate",
                ],
                additionalProperties: false,
            },
        },
    },
];

// OpenRouter API Request
const callOpenRouter = async (
    apiKey,
    messages,
    tools = false
) => {
    let response;

    try {
        response = await fetch(OPENROUTER_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "X-Title": "School Diary AI Assistant",
            },
            body: JSON.stringify({
                model: "openrouter/free",
                messages,
                ...(tools && {
                    tools: AI_TOOLS,
                    tool_choice: "auto",
                }),
            }),
            signal: AbortSignal.timeout(90000),
        });
    } catch (error) {
        if (
            error.name === "TimeoutError" ||
            error.name === "AbortError"
        ) {
            throw new Error(
                "AI response timeout. Please try again."
            );
        }

        throw error;
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            "Invalid response received from AI provider."
        );
    }

    if (!response.ok) {
        console.error("OpenRouter API error:", result);

        throw new Error(
            result?.error?.message ||
            "Failed to generate AI response."
        );
    }

    return result;
};

// Parse Notice Tool Arguments
const parseNoticeArguments = (toolCall) => {
    const argumentsValue =
        toolCall?.function?.arguments;

    if (!argumentsValue) {
        throw new Error(
            "AI did not provide Notice draft information."
        );
    }

    try {
        if (typeof argumentsValue === "string") {
            return JSON.parse(argumentsValue);
        }

        if (
            typeof argumentsValue === "object" &&
            !Array.isArray(argumentsValue)
        ) {
            return argumentsValue;
        }

        throw new Error("Invalid arguments format.");
    } catch {
        throw new Error(
            "AI generated invalid Notice data. Please try again."
        );
    }
};

// Check Whether Admin Explicitly Requested Expiry Date
const hasExplicitExpiryRequest = (message) => {
    const expiryPatterns = [
        /\b(expiry|expire|expiration|expires)\b/i,
        /\b(valid\s+until|valid\s+till)\b/i,
        /মেয়াদ/,
        /মেয়াদ/,
        /মেয়াদ\s+শেষ/,
        /মেয়াদ\s+শেষ/,
        /নোটিশের\s+শেষ\s+তারিখ/,
        /নোটিশ\s+শেষ\s+হবে/,
        /কার্যকারিতা\s+শেষ/,
    ];

    return expiryPatterns.some((pattern) =>
        pattern.test(message)
    );
};

// Validate Notice Draft
const validateNoticeDraft = (
    toolCall,
    userMessage
) => {
    const draft = parseNoticeArguments(toolCall);

    const {
        title,
        description,
        category,
        priority,
        expiryDate,
    } = draft;

    if (
        typeof title !== "string" ||
        !title.trim()
    ) {
        throw new Error(
            "AI generated an invalid Notice title."
        );
    }

    if (
        typeof description !== "string" ||
        !description.trim()
    ) {
        throw new Error(
            "AI generated an invalid Notice description."
        );
    }

    if (!NOTICE_CATEGORIES.includes(category)) {
        throw new Error(
            "AI generated an invalid Notice category."
        );
    }

    if (!NOTICE_PRIORITIES.includes(priority)) {
        throw new Error(
            "AI generated an invalid Notice priority."
        );
    }

    // Only accept expiry date if explicitly requested
    const safeExpiryDate =
        hasExplicitExpiryRequest(userMessage)
            ? expiryDate
            : null;

    // Expiry date is optional
    let normalizedExpiryDate = null;

    if (
        safeExpiryDate !== null &&
        safeExpiryDate !== undefined &&
        String(safeExpiryDate).trim() !== ""
    ) {
        const dateValue =
            String(safeExpiryDate).trim();

        const datePart = dateValue.slice(0, 10);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
            throw new Error(
                "AI generated an invalid Notice expiry date."
            );
        }

        const parsedDate = new Date(
            `${datePart}T00:00:00.000Z`
        );

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== datePart
        ) {
            throw new Error(
                "AI generated an invalid Notice expiry date."
            );
        }

        normalizedExpiryDate = datePart;
    }

    return {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        expiryDate: normalizedExpiryDate,
    };
};

// Execute Authorized Read-Only Tools
const executeTool = async (toolCall) => {
    const toolName = toolCall.function?.name;

    switch (toolName) {
        case "get_total_student_count": {
            const totalStudents =
                await getTotalStudentCount();

            return {
                success: true,
                totalStudents,
            };
        }

        case "get_student_count_by_class": {
            const classCounts =
                await getStudentCountByClass();

            return {
                success: true,
                classCounts,
            };
        }

        default:
            return {
                success: false,
                message: "This tool is not authorized.",
            };
    }
};

// Generate AI Response
export const generateAIResponse = async (message) => {
    if (
        process.env.AI_AGENTS_ENABLED !== "true"
    ) {
        throw new Error(
            "AI assistant is currently disabled."
        );
    }

    if (
        process.env.AI_PROVIDER !== "openrouter"
    ) {
        throw new Error("Unsupported AI provider.");
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        throw new Error(
            "OpenRouter API key is not configured."
        );
    }

    const messages = [
        {
            role: "system",
            content: SYSTEM_PROMPT,
        },
        {
            role: "user",
            content: message,
        },
    ];

    const result = await callOpenRouter(
        apiKey,
        messages,
        true
    );

    const assistantMessage =
        result.choices?.[0]?.message;

    if (!assistantMessage) {
        throw new Error(
            "AI returned an empty response."
        );
    }

    const toolCalls =
        assistantMessage.tool_calls || [];

    // No tool call
    if (toolCalls.length === 0) {
        if (!assistantMessage.content) {
            throw new Error(
                "AI returned an empty response."
            );
        }

        return {
            type: "text",
            reply: assistantMessage.content,
        };
    }

    // Prepare Notice Draft
    const noticeToolCall = toolCalls.find(
        (toolCall) =>
            toolCall.function?.name ===
            "prepare_notice_draft"
    );

    if (noticeToolCall) {
        const noticeDraft = validateNoticeDraft(
            noticeToolCall,
            message
        );

        return {
            type: "notice_draft",
            reply:
                "আপনার Notice-এর একটি draft তৈরি করেছি। Publish করার আগে preview দেখে নিন।",
            noticeDraft,
        };
    }

    // Execute Read-Only Student Tools
    messages.push(assistantMessage);

    for (const toolCall of toolCalls) {
        const toolResult =
            await executeTool(toolCall);

        messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolResult),
        });
    }

    // Get Final AI Response
    const finalResult = await callOpenRouter(
        apiKey,
        messages
    );

    const finalMessage =
        finalResult.choices?.[0]?.message?.content;

    if (!finalMessage) {
        throw new Error(
            "AI returned an empty response."
        );
    }

    return {
        type: "text",
        reply: finalMessage,
    };
};
