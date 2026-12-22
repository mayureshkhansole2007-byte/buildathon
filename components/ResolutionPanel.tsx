"use client";

import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatRoom, formatSlot } from "@/lib/data";
import { DisruptionPlan } from "@/lib/types";

interface ResolutionPanelProps {
  plan: DisruptionPlan;
  onApply: () => void;
  onDismiss: () => void;
}

export function ResolutionPanel({
  plan,
  onApply,
  onDismiss,
}: ResolutionPanelProps) {
  const hasClashes = plan.clashes.length > 0;
  const unresolvedCount = plan.changes.filter(
    (c) => c.action === "unresolved"
  ).length;

  return (
    <section className="space-y-4">
      {/* Affected classes */}
      <div className="rounded-2xl border border-amber-200/80 bg-white/92 p-5 shadow-[0_10px_34px_rgba(146,110,20,0.07)] backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#27200f] sm:text-lg">
            Affected classes ({plan.affected.length})
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" />
            Dismiss
          </button>
        </div>

        {!plan.hasImpact ? (
          <p className="mt-3 text-sm text-slate-600">
            No scheduled classes are affected by this disruption. The current
            timetable stays valid with 0 clashes.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {plan.brokenPreviousFixes.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  {plan.brokenPreviousFixes.map((msg) => (
                    <p key={msg} className="font-semibold">
                      {msg}.
                    </p>
                  ))}
                  <p className="text-xs text-amber-800">
                    Re-solving from the updated timetable while keeping unaffected
                    fixes valid.
                  </p>
                </div>
              </div>
            )}

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {plan.affected.map((item) => (
                <li
                  key={item.entryId}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {item.className} — {item.subject}
                    </span>
                    <span className="ml-2 text-slate-500">
                      {formatSlot(item.slot)} · {item.teacher} ·{" "}
                      {formatRoom(item.room)}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-red-700">
                    {item.reasons.join("; ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Suggested changes */}
      {plan.hasImpact && (
        <div className="rounded-2xl border border-amber-200/80 bg-white/92 p-5 shadow-[0_10px_34px_rgba(146,110,20,0.07)] backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#27200f] sm:text-lg">
              Suggested changes
            </h2>
            {hasClashes ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                <AlertOctagon className="h-3.5 w-3.5" />
                {plan.clashes.length} clash{plan.clashes.length > 1 ? "es" : ""}{" "}
                detected — blocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                0 clashes verified
              </span>
            )}
          </div>

          <div className="mt-3 space-y-3">
            {plan.changes.map((change) => {
              const isUnresolved = change.action === "unresolved";
              const isMoved = change.action === "moved";

              return (
                <div
                  key={change.entryId}
                  className={`rounded-xl border p-4 ${
                    isUnresolved
                      ? "border-red-300 bg-red-50/80"
                      : isMoved
                        ? "border-amber-300 bg-amber-50/60"
                        : "border-emerald-300 bg-emerald-50/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>
                        {change.className} {change.subject}
                      </span>
                      {isUnresolved ? (
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          UNRESOLVED
                        </span>
                      ) : isMoved ? (
                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Moved slot
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Replaced
                        </span>
                      )}
                    </div>

                    {!isUnresolved && change.toSlot && change.toTeacher && change.toRoom && (
                      <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-700 sm:text-sm">
                        <span className="text-slate-500 line-through">
                          {formatSlot(change.fromSlot)}, {change.fromTeacher},{" "}
                          {formatRoom(change.fromRoom)}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-900">
                          {formatSlot(change.toSlot)}, {change.toTeacher},{" "}
                          {formatRoom(change.toRoom)}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                    {change.reason}
                  </p>
                </div>
              );
            })}
          </div>

          {hasClashes && (
            <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">
              {plan.clashes.map((c) => (
                <p key={`${c.kind}-${c.slot}-${c.resource}`}>{c.message}</p>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500 sm:text-sm">
              {unresolvedCount > 0
                ? `${unresolvedCount} class could not be fixed automatically. Other valid fixes will still be applied.`
                : "Applying updates the live grid above and drafts a ready-to-send student notice."}
            </p>
            <button
              type="button"
              disabled={hasClashes}
              onClick={onApply}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Apply changes
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
