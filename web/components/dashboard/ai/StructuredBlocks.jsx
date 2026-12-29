"use client";

import ChartBlock from "./Charts";
import { DataTableBlock, InsightListBlock, MetricsBlock } from "./Blocks";
import ReportCard from "./ReportCard";
import SmartSearchResults from "./SmartSearchResults";

export default function StructuredBlocks({ blocks }) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;

  const rendered = blocks.map((block, index) => {
    if (!block || typeof block !== "object") return null;

    const key = `${block.type || "block"}-${index}`;

    switch (block.type) {
      case "text":
        return block.content ? (
          <p
            key={key}
            className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200"
          >
            {block.content}
          </p>
        ) : null;

      case "metrics":
        return <MetricsBlock key={key} block={block} />;

      case "table":
        return <DataTableBlock key={key} block={block} />;

      case "insightList":
        return <InsightListBlock key={key} block={block} />;

      case "chart":
        return <ChartBlock key={key} chart={block} />;

      case "searchResults":
        return <SmartSearchResults key={key} block={block} />;

      case "report":
        return block.report ? (
          <ReportCard key={key} report={block.report} />
        ) : null;

      // Notice drafts are rendered by the dedicated NoticeDraftCard so the
      // publish workflow and persisted state stay in one place.
      case "noticeDraft":
      default:
        return null;
    }
  });

  if (!rendered.some(Boolean)) return null;

  return <div className="mt-3 space-y-3">{rendered}</div>;
}
