"use client";

import { useRef } from "react";
import { FileBarChart2, Printer } from "lucide-react";
import ChartBlock from "./Charts";
import {
  DataTableBlock,
  InsightListBlock,
  MetricsBlock,
} from "./Blocks";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ReportCard({ report }) {
  const reportRef = useRef(null);

  if (!report || typeof report !== "object") return null;

  const filters = Object.entries(report.filters || {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== ""
  );

  const handlePrint = () => {
    if (typeof window === "undefined") return;

    const node = reportRef.current;
    if (!node) return;

    document
      .querySelectorAll(".printable-report.print-target")
      .forEach((element) => element.classList.remove("print-target"));

    node.classList.add("print-target");

    const cleanup = () => {
      node.classList.remove("print-target");
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
  };

  return (
    <article
      ref={reportRef}
      className="printable-report rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#151833] to-[#101225] p-4 sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-300">
              <FileBarChart2 size={18} />
            </span>
            <div className="min-w-0">
              <h3 className="break-words text-base font-bold text-white sm:text-lg">
                {report.title}
              </h3>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-violet-300">
                Report · {String(report.reportType || "").replace(/_/g, " ")}
              </p>
            </div>
          </div>

          <p className="mt-2 text-[10px] text-slate-500">
            Generated {formatDate(report.generatedAt)}
          </p>

          {filters.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {filters.map(([key, value]) => (
                <span
                  key={key}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300"
                >
                  <span className="text-slate-500">{key}:</span> {String(value)}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="no-print flex shrink-0 items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
        >
          <Printer size={14} />
          Print / Save PDF
        </button>
      </header>

      <div className="space-y-4 pt-4">
        {report.summary && (
          <p className="whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3 text-xs leading-6 text-slate-300">
            {report.summary}
          </p>
        )}

        {Array.isArray(report.metrics) && report.metrics.length > 0 && (
          <MetricsBlock
            block={{ title: "Key Metrics", items: report.metrics }}
          />
        )}

        {Array.isArray(report.charts) &&
          report.charts.map((chart, index) => (
            <ChartBlock key={`${chart.title || "chart"}-${index}`} chart={chart} />
          ))}

        {Array.isArray(report.tables) &&
          report.tables.map((table, index) => (
            <DataTableBlock
              key={`${table.title || "table"}-${index}`}
              block={table}
            />
          ))}

        {Array.isArray(report.insights) && report.insights.length > 0 && (
          <InsightListBlock
            block={{ title: "Data-driven Insights", items: report.insights }}
          />
        )}
      </div>
    </article>
  );
}
