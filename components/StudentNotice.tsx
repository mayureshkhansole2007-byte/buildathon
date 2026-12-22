"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareText } from "lucide-react";

interface StudentNoticeProps {
  notice: string;
  noticeItems: { entryId: string; text: string; wordCount: number }[];
}

export function StudentNotice({ notice, noticeItems }: StudentNoticeProps) {
  const [copied, setCopied] = useState(false);

  if (!notice.trim()) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(notice);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const area = document.createElement("textarea");
      area.value = notice;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-200/80 bg-white/92 p-5 shadow-[0_10px_34px_rgba(146,110,20,0.07)] backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5 text-amber-600" />
          <h2 className="text-base font-bold text-[#27200f] sm:text-lg">
            Student Notice
          </h2>
          <span className="rounded-full bg-amber-100/80 px-2 py-0.5 text-[11px] font-medium text-[#6b5a2e]">
            Ready for WhatsApp / class group
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-[#fffbeb] px-3.5 py-1.5 text-xs font-semibold text-[#3d3219] shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-100 sm:text-sm"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy notice
            </>
          )}
        </button>
      </div>

      <div className="mt-3 space-y-2 rounded-xl border border-amber-200/80 bg-[#fefbe8]/75 p-4 text-sm leading-relaxed text-[#27200f]">
        {noticeItems.map((item) => (
          <div key={item.entryId} className="flex items-start justify-between gap-4">
            <p>{item.text}</p>
            <span className="shrink-0 text-[11px] font-medium text-slate-400">
              {item.wordCount}w
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
