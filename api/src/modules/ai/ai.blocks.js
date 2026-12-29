// Structured AI response blocks.
// The backend only accepts normalized, whitelisted block shapes. The AI model
// never returns markup, script, URLs or chart code that is rendered directly.

export const BLOCK_TYPES = Object.freeze([
    "text",
    "metrics",
    "table",
    "insightList",
    "chart",
    "noticeDraft",
    "searchResults",
    "report",
]);

export const CHART_TYPES = Object.freeze(["bar", "line", "donut"]);
export const REPORT_TYPES = Object.freeze([
    "student",
    "attendance",
    "payment",
    "academic",
    "school_overview",
]);
export const SEVERITIES = Object.freeze([
    "info",
    "success",
    "warning",
    "danger",
]);

const MAX_BLOCKS = 12;
const MAX_METRICS = 12;
const MAX_TABLE_COLUMNS = 10;
const MAX_TABLE_ROWS = 200;
const MAX_CHART_LABELS = 40;
const MAX_CHART_SERIES = 5;
const MAX_INSIGHTS = 12;
const MAX_REPORT_TABLES = 8;
const MAX_REPORT_CHARTS = 6;
const MAX_REPORT_METRICS = 12;
const MAX_SEARCH_GROUPS = 8;
const MAX_SEARCH_ITEMS = 15;
const MAX_TEXT = 6000;

const cleanText = (value, maxLength = 500) => {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLength);
};

const cleanNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
};

const cleanValue = (value) => {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : 0;
    }
    if (typeof value === "boolean") return value;
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "string") return value.slice(0, 500);
    return String(value).slice(0, 500);
};

const safeRoute = (value) => {
    const route = cleanText(value, 300);
    if (!route.startsWith("/") || route.startsWith("//")) return "";
    return route;
};

export const sanitizeMetrics = (input) => {
    if (!input || typeof input !== "object") return [];

    const items = Array.isArray(input.items) ? input.items : [];

    return items
        .filter((item) => item && typeof item === "object")
        .slice(0, MAX_METRICS)
        .map((item) => {
            const value =
                typeof item.value === "number"
                    ? cleanNumber(item.value)
                    : cleanText(String(item.value ?? ""), 120);

            return {
                label: cleanText(item.label, 120),
                value,
                hint: cleanText(item.hint, 200),
            };
        })
        .filter((item) => item.label);
};

export const sanitizeTable = (input) => {
    if (!input || typeof input !== "object") return null;

    const columns = (Array.isArray(input.columns) ? input.columns : [])
        .filter((column) => column && typeof column === "object")
        .slice(0, MAX_TABLE_COLUMNS)
        .map((column) => ({
            key: cleanText(column.key, 80),
            label: cleanText(column.label, 120),
        }))
        .filter((column) => column.key && column.label);

    if (columns.length === 0) return null;

    const rows = (Array.isArray(input.rows) ? input.rows : [])
        .filter((row) => row && typeof row === "object" && !Array.isArray(row))
        .slice(0, MAX_TABLE_ROWS)
        .map((row) => {
            const normalizedRow = {};

            for (const column of columns) {
                normalizedRow[column.key] = cleanValue(row[column.key]);
            }

            return normalizedRow;
        });

    return {
        type: "table",
        title: cleanText(input.title, 200),
        columns,
        rows,
        emptyMessage: cleanText(input.emptyMessage, 200),
    };
};

export const sanitizeChart = (input) => {
    if (!input || typeof input !== "object") return null;

    const chartType = CHART_TYPES.includes(input.chartType)
        ? input.chartType
        : null;

    if (!chartType) return null;

    const labels = (Array.isArray(input.labels) ? input.labels : [])
        .slice(0, MAX_CHART_LABELS)
        .map((label) => cleanText(String(label ?? ""), 120));

    const rawSeries = Array.isArray(input.series) ? input.series : [];
    const series = rawSeries
        .filter((entry) => entry && typeof entry === "object")
        .slice(0, MAX_CHART_SERIES)
        .map((entry) => {
            const values = Array.isArray(entry.values) ? entry.values : [];

            return {
                name: cleanText(entry.name, 120) || "Value",
                values: labels.map((_, index) =>
                    cleanNumber(values[index] ?? 0)
                ),
            };
        })
        .filter((entry) => entry.values.some((value) => value !== 0));

    return {
        type: "chart",
        chartType,
        title: cleanText(input.title, 200),
        description: cleanText(input.description, 300),
        labels,
        series,
        valuePrefix: cleanText(input.valuePrefix, 20),
        valueSuffix: cleanText(input.valueSuffix, 20),
    };
};

export const sanitizeInsightList = (input) => {
    if (!input || typeof input !== "object") return [];

    const items = (Array.isArray(input.items) ? input.items : [])
        .filter((item) => item && typeof item === "object")
        .slice(0, MAX_INSIGHTS)
        .map((item) => ({
            title: cleanText(item.title, 200),
            description: cleanText(item.description, 800),
            severity: SEVERITIES.includes(item.severity)
                ? item.severity
                : "info",
            link: safeRoute(item.link),
            metric: cleanText(String(item.metric ?? ""), 80),
        }))
        .filter((item) => item.title && item.description);

    return items;
};

export const sanitizeReport = (input) => {
    if (!input || typeof input !== "object") return null;

    const metricsRaw = { items: input.metrics };
    const metrics = sanitizeMetrics(metricsRaw);

    const tables = (Array.isArray(input.tables) ? input.tables : [])
        .slice(0, MAX_REPORT_TABLES)
        .map(sanitizeTable)
        .filter(Boolean);

    const charts = (Array.isArray(input.charts) ? input.charts : [])
        .slice(0, MAX_REPORT_CHARTS)
        .map(sanitizeChart)
        .filter(Boolean);

    const insights = sanitizeInsightList({ items: input.insights });

    const filters =
        input.filters && typeof input.filters === "object"
            ? Object.fromEntries(
                  Object.entries(input.filters)
                      .slice(0, 10)
                      .map(([key, value]) => [
                          cleanText(key, 60),
                          cleanValue(value),
                      ])
                      .filter(([key]) => key)
              )
            : {};

    return {
        title: cleanText(input.title, 200) || "School Report",
        reportType: REPORT_TYPES.includes(input.reportType)
            ? input.reportType
            : "school_overview",
        generatedAt:
            cleanText(String(input.generatedAt ?? ""), 60) ||
            new Date().toISOString(),
        filters,
        summary: cleanText(input.summary, 4000),
        metrics: metrics.slice(0, MAX_REPORT_METRICS),
        tables,
        charts,
        insights,
    };
};

const sanitizeNoticeDraftBlock = (input) => {
    if (!input || typeof input !== "object") return null;

    return {
        type: "noticeDraft",
        title: cleanText(input.title, 200),
        description: cleanText(input.description, 4000),
        category: cleanText(input.category, 40),
        priority: cleanText(input.priority, 40),
        expiryDate: cleanText(String(input.expiryDate ?? ""), 20) || null,
    };
};

export const sanitizeSearchResults = (input) => {
    if (!input || typeof input !== "object") return null;

    const groups = (Array.isArray(input.groups) ? input.groups : [])
        .filter((group) => group && typeof group === "object")
        .slice(0, MAX_SEARCH_GROUPS)
        .map((group) => ({
            entity: cleanText(group.entity, 40) || "results",
            label: cleanText(group.label, 120) || "Results",
            items: (Array.isArray(group.items) ? group.items : [])
                .filter((item) => item && typeof item === "object")
                .slice(0, MAX_SEARCH_ITEMS)
                .map((item) => ({
                    id: cleanText(String(item.id ?? ""), 120),
                    label: cleanText(item.label, 200),
                    subtitle: cleanText(item.subtitle, 300),
                    route: safeRoute(item.route),
                }))
                .filter((item) => item.label),
        }))
        .filter((group) => group.items.length > 0);

    return {
        type: "searchResults",
        query: cleanText(input.query, 200),
        groups,
    };
};

// Validate and normalize every block before it is persisted or returned.
export const sanitizeBlocks = (rawBlocks) => {
    if (!Array.isArray(rawBlocks)) return [];

    const normalized = [];

    for (const block of rawBlocks.slice(0, MAX_BLOCKS * 4)) {
        if (!block || typeof block !== "object") continue;

        if (!BLOCK_TYPES.includes(block.type)) continue;

        let safeBlock = null;

        switch (block.type) {
            case "text": {
                const content = cleanText(block.content, MAX_TEXT);
                if (content) {
                    safeBlock = { type: "text", content };
                }
                break;
            }

            case "metrics": {
                const items = sanitizeMetrics(block);
                if (items.length > 0) {
                    safeBlock = {
                        type: "metrics",
                        title: cleanText(block.title, 200),
                        items,
                    };
                }
                break;
            }

            case "table":
                safeBlock = sanitizeTable(block);
                break;

            case "insightList": {
                const items = sanitizeInsightList(block);
                if (items.length > 0) {
                    safeBlock = {
                        type: "insightList",
                        title: cleanText(block.title, 200),
                        items,
                    };
                }
                break;
            }

            case "chart":
                safeBlock = sanitizeChart(block);
                break;

            case "noticeDraft":
                safeBlock = sanitizeNoticeDraftBlock(block);
                break;

            case "searchResults":
                safeBlock = sanitizeSearchResults(block);
                break;

            case "report": {
                const report = sanitizeReport(block.report ?? block);
                if (report) {
                    safeBlock = { type: "report", report };
                }
                break;
            }

            default:
                safeBlock = null;
        }

        if (safeBlock) normalized.push(safeBlock);
    }

    if (normalized.length <= MAX_BLOCKS) return normalized;

    // Always preserve the report block when over the limit; keep the first
    // remaining blocks in their original order.
    const reportIndex = normalized.findIndex((block) => block.type === "report");
    const selected = new Set();

    if (reportIndex !== -1) selected.add(reportIndex);

    for (let index = 0; index < normalized.length; index += 1) {
        if (selected.size >= MAX_BLOCKS) break;
        selected.add(index);
    }

    return normalized.filter((_, index) => selected.has(index));
};

// ----- Builders used by backend tools -----

export const buildMetricsBlock = (title, items) => ({
    type: "metrics",
    title,
    items,
});

export const buildTableBlock = (title, columns, rows, emptyMessage = "") => ({
    type: "table",
    title,
    columns,
    rows,
    emptyMessage,
});

export const buildChartBlock = ({
    chartType,
    title,
    description = "",
    labels,
    series,
    valuePrefix = "",
    valueSuffix = "",
}) => ({
    type: "chart",
    chartType,
    title,
    description,
    labels,
    series,
    valuePrefix,
    valueSuffix,
});

export const buildInsightListBlock = (title, items) => ({
    type: "insightList",
    title,
    items,
});

export const buildSearchResultsBlock = (query, groups) => ({
    type: "searchResults",
    query,
    groups,
});

export const buildReportBlock = (report) => ({
    type: "report",
    report,
});

export const extractReportFromBlocks = (blocks = []) => {
    const reportBlock = blocks.find(
        (block) => block.type === "report" && block.report
    );

    return reportBlock?.report || null;
};
