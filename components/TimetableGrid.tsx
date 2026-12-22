"use client";

import { AlertTriangle, ArrowRight, FlaskConical, MoveRight } from "lucide-react";
import { CLASSES, SLOTS, formatRoom, formatSlot } from "@/lib/data";
import { TimetableEntry, UnavailabilityRecord } from "@/lib/types";

interface TimetableGridProps {
  timetable: TimetableEntry[];
  originalTimetable: TimetableEntry[];
  unavailability: UnavailabilityRecord[];
  previewLabel?: string;
}

export function TimetableGrid({
  timetable,
  originalTimetable,
  unavailability,
  previewLabel,
}: TimetableGridProps) {
  const originalById = new Map(originalTimetable.map((e) => [e.id, e]));

  return (
    <section className="rounded-2xl border border-amber-200/80 bg-white/92 shadow-[0_10px_34px_rgba(146,110,20,0.07)] backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-[#27200f] sm:text-lg">
            Today&apos;s Timetable
          </h2>
          {previewLabel && (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-300/70">
              {previewLabel}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#6b5a2e]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Updated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Moved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            Unresolved
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse">
          <thead>
            <tr className="border-b border-amber-200/70 bg-[#fefbe8]/90 text-left">
              <th className="w-24 whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#7c6832] sm:w-28 sm:px-5">
                Time
              </th>
              {CLASSES.map((className) => (
                <th
                  key={className}
                  className="w-[44%] px-4 py-3 text-sm font-bold text-[#27200f] sm:px-5"
                >
                  {className}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {SLOTS.map((slot) => (
              <tr key={slot.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-4 sm:px-5">
                  <div className="whitespace-nowrap text-sm font-bold text-[#27200f] sm:text-base">
                    {slot.label}
                  </div>
                  <div className="text-xs font-semibold text-[#9a8446]">
                    {slot.id}
                  </div>
                </td>
                {CLASSES.map((className) => {
                  const entries = timetable.filter(
                    (e) => e.slot === slot.id && e.className === className
                  );

                  return (
                    <td key={className} className="px-3 py-3 sm:px-4">
                      {entries.length === 0 ? (
                        <div className="flex min-h-[78px] items-center justify-center rounded-xl border border-dashed border-amber-200/90 bg-[#fefce8]/55 text-xs font-medium text-[#9a8446]">
                          Free slot
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {entries.map((entry) => {
                            const orig = originalById.get(entry.id);
                            const isUnresolved = entry.status === "unresolved";
                            const slotChanged =
                              orig && entry.slot !== orig.slot;
                            const teacherChanged =
                              orig && entry.teacher !== orig.teacher;
                            const roomChanged =
                              orig && entry.room !== orig.room;
                            const isChanged =
                              !isUnresolved &&
                              (slotChanged || teacherChanged || roomChanged);

                            const cardClass = isUnresolved
                              ? "border-red-300 bg-red-50/90"
                              : slotChanged
                                ? "border-amber-400 bg-amber-50/90"
                                : isChanged
                                  ? "border-emerald-300 bg-emerald-50/80"
                                  : "border-amber-200/75 bg-[#fffef5] hover:border-amber-300 hover:shadow-sm";

                            return (
                              <div
                                key={entry.id}
                                className={`rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${cardClass}`}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`text-sm font-semibold sm:text-base ${
                                        isUnresolved
                                          ? "text-red-800 line-through decoration-red-500 decoration-2"
                                          : "text-slate-900"
                                      }`}
                                    >
                                      {entry.subject}
                                    </span>
                                    {entry.needsLab && (
                                      <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200">
                                        <FlaskConical className="h-3 w-3" />
                                        Lab
                                      </span>
                                    )}
                                  </div>

                                  {isUnresolved ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                                      <AlertTriangle className="h-3 w-3" />
                                      Unresolved
                                    </span>
                                  ) : slotChanged && entry.movedFromSlot ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                                      <MoveRight className="h-3 w-3" />
                                      Moved from{" "}
                                      {formatSlot(entry.movedFromSlot)}
                                    </span>
                                  ) : isChanged ? (
                                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                                      Updated
                                    </span>
                                  ) : null}
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-slate-500">
                                      Faculty:
                                    </span>
                                    {isUnresolved ? (
                                      <span className="font-medium text-red-700 line-through">
                                        {entry.teacher}
                                      </span>
                                    ) : teacherChanged && orig ? (
                                      <span className="inline-flex items-center gap-1">
                                        <span className="text-slate-400 line-through">
                                          {orig.teacher}
                                        </span>
                                        <ArrowRight className="h-3 w-3 text-slate-400" />
                                        <span className="font-semibold text-emerald-800">
                                          {entry.teacher}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="font-medium text-slate-800">
                                        {entry.teacher}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-slate-500">
                                      Room:
                                    </span>
                                    {isUnresolved ? (
                                      <span className="font-medium text-red-700 line-through">
                                        {formatRoom(entry.room)}
                                      </span>
                                    ) : roomChanged && orig ? (
                                      <span className="inline-flex items-center gap-1">
                                        <span className="text-slate-400 line-through">
                                          {formatRoom(orig.room)}
                                        </span>
                                        <ArrowRight className="h-3 w-3 text-slate-400" />
                                        <span className="font-semibold text-amber-900">
                                          {formatRoom(entry.room)}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="font-medium text-slate-800">
                                        {formatRoom(entry.room)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {isUnresolved && (
                                  <p className="mt-2 text-xs font-medium text-red-700">
                                    Cannot be held as scheduled — no valid
                                    replacement available.
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {unavailability.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-amber-100 bg-[#fefbe8]/80 px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#7c6832]">
            Active disruptions:
          </span>
          {unavailability.map((rec) => (
            <span
              key={`${rec.type}-${rec.name}`}
              className="inline-flex items-center rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-medium text-[#3d3219]"
            >
              {rec.type === "room" ? formatRoom(rec.name as "301" | "302" | "303" | "Lab 1" | "Lab 2") : rec.name}{" "}
              unavailable ({rec.slots.map((s) => formatSlot(s)).join(", ")})
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
