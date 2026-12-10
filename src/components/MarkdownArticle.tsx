import React from "react";
import { parseInline, parseMarkdown } from "@/lib/markdown";

function InlineText({ text }: { text: string }) {
  const parts = parseInline(text);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.type === "bold") {
          return (
            <strong key={idx} className="font-bold text-slate-900">
              {part.value}
            </strong>
          );
        }
        if (part.type === "code") {
          return (
            <code
              key={idx}
              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-indigo-700"
            >
              {part.value}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part.value}</React.Fragment>;
      })}
    </>
  );
}

export function MarkdownArticle({ content }: { content: string }) {
  const blocks = parseMarkdown(content);

  return (
    <div className="space-y-5 text-[15px] leading-8 text-slate-700">
      {blocks.map((block, idx) => {
        if (block.type === "h2") {
          return (
            <h2
              key={idx}
              id={block.id}
              className="scroll-mt-24 border-b border-slate-100 pt-4 pb-2 text-xl font-extrabold tracking-tight text-slate-900"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === "h3") {
          return (
            <h3
              key={idx}
              id={block.id}
              className="scroll-mt-24 pt-2 text-base font-bold text-slate-900"
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote
              key={idx}
              className="rounded-r-xl border-l-4 border-indigo-600 bg-indigo-50/60 px-4 py-3 text-sm leading-6 font-medium text-indigo-950"
            >
              <InlineText text={block.text} />
            </blockquote>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={idx} className="space-y-2 pl-5 list-disc marker:text-indigo-500">
              {block.items.map((item, i) => (
                <li key={i} className="text-sm leading-7">
                  <InlineText text={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "table") {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
            >
              <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                    {block.headers.map((h, i) => (
                      <th key={i} className="px-3.5 py-2.5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/70">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3.5 py-2.5 tabular-nums ${
                            cIdx === 0 ? "font-semibold text-slate-900" : "text-slate-600"
                          }`}
                        >
                          <InlineText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <p key={idx}>
            <InlineText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
