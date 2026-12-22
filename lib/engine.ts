import {
  ALL_SLOT_IDS,
  INITIAL_TIMETABLE,
  ROOM_FREE_PERIODS,
  ROOM_META,
  ROOMS,
  TEACHER_FREE_PERIODS,
  TEACHERS,
  cloneTimetable,
  formatRoom,
  formatSlot,
} from "./data";
import {
  AffectedItem,
  ChangeProposal,
  Clash,
  DisruptionPlan,
  ResourceType,
  RoomName,
  SlotId,
  TeacherName,
  TimetableEntry,
  UnavailabilityRecord,
} from "./types";

interface CandidateAssignment {
  slot: SlotId;
  teacher: TeacherName;
  room: RoomName;
  isMove: boolean;
  keptTeacher: boolean;
  keptRoom: boolean;
}

export function mergeUnavailability(
  existing: UnavailabilityRecord[],
  incoming: UnavailabilityRecord[]
): UnavailabilityRecord[] {
  const map = new Map<string, { type: ResourceType; name: TeacherName | RoomName; slots: Set<SlotId> }>();

  for (const rec of [...existing, ...incoming]) {
    const key = `${rec.type}:${rec.name}`;
    let bucket = map.get(key);
    if (!bucket) {
      bucket = { type: rec.type, name: rec.name, slots: new Set<SlotId>() };
      map.set(key, bucket);
    }
    for (const s of rec.slots) {
      bucket.slots.add(s);
    }
  }

  return Array.from(map.values()).map((bucket) => ({
    type: bucket.type,
    name: bucket.name,
    slots: ALL_SLOT_IDS.filter((s) => bucket.slots.has(s)),
  }));
}

export function isUnavailable(
  type: ResourceType,
  name: TeacherName | RoomName,
  slot: SlotId,
  records: UnavailabilityRecord[]
): boolean {
  return records.some(
    (r) => r.type === type && r.name === name && r.slots.includes(slot)
  );
}

/**
 * Independent deterministic clash checker.
 * Ignores unresolved entries because they do not occupy any teacher, room, or class.
 */
export function findClashes(timetable: TimetableEntry[]): Clash[] {
  const clashes: Clash[] = [];
  const active = timetable.filter((e) => e.status === "active");

  for (const slot of ALL_SLOT_IDS) {
    const inSlot = active.filter((e) => e.slot === slot);

    const byTeacher = new Map<TeacherName, TimetableEntry[]>();
    const byClass = new Map<string, TimetableEntry[]>();
    const byRoom = new Map<RoomName, TimetableEntry[]>();

    for (const entry of inSlot) {
      byTeacher.set(entry.teacher, [...(byTeacher.get(entry.teacher) ?? []), entry]);
      byClass.set(entry.className, [...(byClass.get(entry.className) ?? []), entry]);
      byRoom.set(entry.room, [...(byRoom.get(entry.room) ?? []), entry]);
    }

    for (const [teacher, entries] of byTeacher.entries()) {
      if (entries.length > 1) {
        clashes.push({
          kind: "teacher",
          slot,
          resource: teacher,
          entryIds: entries.map((e) => e.id),
          message: `${teacher} has ${entries.length} classes at ${formatSlot(slot)}.`,
        });
      }
    }

    for (const [className, entries] of byClass.entries()) {
      if (entries.length > 1) {
        clashes.push({
          kind: "class",
          slot,
          resource: className,
          entryIds: entries.map((e) => e.id),
          message: `${className} has ${entries.length} lectures at ${formatSlot(slot)}.`,
        });
      }
    }

    for (const [room, entries] of byRoom.entries()) {
      if (entries.length > 1) {
        clashes.push({
          kind: "room",
          slot,
          resource: room,
          entryIds: entries.map((e) => e.id),
          message: `${formatRoom(room)} has ${entries.length} classes at ${formatSlot(slot)}.`,
        });
      }
    }
  }

  return clashes;
}

function getOriginalEntry(
  entryId: string,
  originalTimetable: TimetableEntry[]
): TimetableEntry | undefined {
  return originalTimetable.find((o) => o.id === entryId);
}

function wasModifiedFromOriginal(
  entry: TimetableEntry,
  original: TimetableEntry | undefined
): boolean {
  if (!original) return false;
  return (
    entry.status === "active" &&
    (entry.slot !== original.slot ||
      entry.teacher !== original.teacher ||
      entry.room !== original.room)
  );
}

function getTeacherCounts(entries: TimetableEntry[]): Record<TeacherName, number> {
  const counts: Record<TeacherName, number> = {
    Patil: 0,
    Kulkarni: 0,
    Joshi: 0,
    Deshmukh: 0,
  };
  for (const e of entries) {
    if (e.status === "active") {
      counts[e.teacher] += 1;
    }
  }
  return counts;
}

function canUseTeacherInSlot(
  entry: TimetableEntry,
  teacher: TeacherName,
  slot: SlotId,
  records: UnavailabilityRecord[]
): boolean {
  if (isUnavailable("teacher", teacher, slot, records)) return false;
  const isListedFree = TEACHER_FREE_PERIODS[teacher].includes(slot);
  const isOwnInOwnSlot = teacher === entry.teacher && slot === entry.slot && entry.status === "active";
  return isListedFree || isOwnInOwnSlot;
}

function canUseRoomInSlot(
  entry: TimetableEntry,
  room: RoomName,
  slot: SlotId,
  records: UnavailabilityRecord[]
): boolean {
  if (ROOM_META[room].isLab !== entry.needsLab) return false;
  if (isUnavailable("room", room, slot, records)) return false;
  const isListedFree = ROOM_FREE_PERIODS[room].includes(slot);
  const isOwnInOwnSlot = room === entry.room && slot === entry.slot && entry.status === "active";
  return isListedFree || isOwnInOwnSlot;
}

function buildCandidatesForEntry(
  entry: TimetableEntry,
  records: UnavailabilityRecord[],
  baselineCounts: Record<TeacherName, number>
): (CandidateAssignment | null)[] {
  const candidates: CandidateAssignment[] = [];

  for (const slot of ALL_SLOT_IDS) {
    const isMove = slot !== entry.slot;
    const validTeachers = TEACHERS.filter((t) =>
      canUseTeacherInSlot(entry, t, slot, records)
    );
    const validRooms = ROOMS.filter((r) =>
      canUseRoomInSlot(entry, r, slot, records)
    );

    for (const teacher of validTeachers) {
      for (const room of validRooms) {
        candidates.push({
          slot,
          teacher,
          room,
          isMove,
          keptTeacher: teacher === entry.teacher,
          keptRoom: room === entry.room,
        });
      }
    }
  }

  candidates.sort((a, b) => {
    // 1. Prefer same slot over moving to another slot
    if (a.isMove !== b.isMove) return a.isMove ? 1 : -1;
    // 2. Prefer keeping current teacher (especially when moving slots)
    if (a.keptTeacher !== b.keptTeacher) return a.keptTeacher ? -1 : 1;
    // 3. Tie-break between teachers: fewest classes today, then alphabetical
    const countDiff = baselineCounts[a.teacher] - baselineCounts[b.teacher];
    if (countDiff !== 0) return countDiff;
    const teacherAlpha = a.teacher.localeCompare(b.teacher);
    if (teacherAlpha !== 0) return teacherAlpha;
    // 4. Prefer keeping current room, then alphabetical room
    if (a.keptRoom !== b.keptRoom) return a.keptRoom ? -1 : 1;
    return a.room.localeCompare(b.room);
  });

  // Always allow UNRESOLVED so joint backtracking can maximize total fixed classes
  return [...candidates, null];
}

function conflictsWithPlaced(
  entry: TimetableEntry,
  cand: CandidateAssignment,
  placed: { entry: TimetableEntry; assignment: CandidateAssignment | null }[],
  fixed: TimetableEntry[]
): boolean {
  for (const f of fixed) {
    if (f.status !== "active" || f.slot !== cand.slot) continue;
    if (f.teacher === cand.teacher) return true;
    if (f.className === entry.className) return true;
    if (f.room === cand.room) return true;
  }

  for (const p of placed) {
    if (!p.assignment || p.assignment.slot !== cand.slot) continue;
    if (p.assignment.teacher === cand.teacher) return true;
    if (p.entry.className === entry.className) return true;
    if (p.assignment.room === cand.room) return true;
  }

  return false;
}

interface SolutionScore {
  fixedCount: number;
  movedCount: number;
  keptTeacherCount: number;
  keptRoomCount: number;
  loadSumSquares: number;
  alphaKey: string;
}

function computeScore(
  placed: { entry: TimetableEntry; assignment: CandidateAssignment | null }[],
  fixed: TimetableEntry[]
): SolutionScore {
  let fixedCount = 0;
  let movedCount = 0;
  let keptTeacherCount = 0;
  let keptRoomCount = 0;
  const counts: Record<TeacherName, number> = getTeacherCounts(fixed);
  const alphaParts: string[] = [];

  for (const p of placed) {
    if (!p.assignment) {
      alphaParts.push(`zzz`);
      continue;
    }
    fixedCount += 1;
    if (p.assignment.isMove) movedCount += 1;
    if (p.assignment.keptTeacher) keptTeacherCount += 1;
    if (p.assignment.keptRoom) keptRoomCount += 1;
    counts[p.assignment.teacher] += 1;
    alphaParts.push(
      `${p.assignment.slot}:${p.assignment.teacher}:${p.assignment.room}`
    );
  }

  const loadSumSquares = TEACHERS.reduce(
    (sum, t) => sum + counts[t] * counts[t],
    0
  );

  return {
    fixedCount,
    movedCount,
    keptTeacherCount,
    keptRoomCount,
    loadSumSquares,
    alphaKey: alphaParts.join("|"),
  };
}

function isBetterScore(a: SolutionScore, b: SolutionScore): boolean {
  // 1. Maximise number of fixed classes
  if (a.fixedCount !== b.fixedCount) return a.fixedCount > b.fixedCount;
  // 2. Minimise number of moved classes
  if (a.movedCount !== b.movedCount) return a.movedCount < b.movedCount;
  // 3. Prefer keeping original/current teacher
  if (a.keptTeacherCount !== b.keptTeacherCount) {
    return a.keptTeacherCount > b.keptTeacherCount;
  }
  // 4. Prefer keeping original/current room
  if (a.keptRoomCount !== b.keptRoomCount) {
    return a.keptRoomCount > b.keptRoomCount;
  }
  // 5. Teacher tie-break: balance workload (fewest classes today first)
  if (a.loadSumSquares !== b.loadSumSquares) {
    return a.loadSumSquares < b.loadSumSquares;
  }
  // 6. Deterministic alphabetical tie-break
  return a.alphaKey.localeCompare(b.alphaKey) < 0;
}

function buildChangeReason(
  entry: TimetableEntry,
  cand: CandidateAssignment,
  records: UnavailabilityRecord[]
): string {
  const parts: string[] = [];
  const teacherChanged = cand.teacher !== entry.teacher;
  const roomChanged = cand.room !== entry.room;

  if (cand.isMove) {
    const whyMoved: string[] = [];
    if (isUnavailable("room", entry.room, entry.slot, records)) {
      whyMoved.push(
        entry.needsLab
          ? `${formatRoom(entry.room)} is unavailable at ${formatSlot(entry.slot)} and no other lab is free then`
          : `${formatRoom(entry.room)} is unavailable at ${formatSlot(entry.slot)}`
      );
    } else if (isUnavailable("teacher", entry.teacher, entry.slot, records)) {
      whyMoved.push(`${entry.teacher} is unavailable at ${formatSlot(entry.slot)}`);
    } else {
      whyMoved.push(`no clash-free option was available at ${formatSlot(entry.slot)}`);
    }
    parts.push(
      `Moved from ${formatSlot(entry.slot)} to ${formatSlot(cand.slot)} because ${whyMoved.join(" and ")}.`
    );
  }

  if (teacherChanged) {
    parts.push(
      `${cand.teacher} is listed free ${formatSlot(cand.slot)} and has no other class then.`
    );
  } else if (cand.isMove) {
    parts.push(
      `${cand.teacher} is listed free ${formatSlot(cand.slot)} and stays on the class.`
    );
  } else {
    parts.push(`${cand.teacher} remains available in ${formatSlot(cand.slot)}.`);
  }

  if (roomChanged) {
    const roomType = entry.needsLab ? "lab" : "classroom";
    parts.push(
      `${formatRoom(cand.room)} (${roomType}) is listed free ${formatSlot(cand.slot)} and is unoccupied.`
    );
  } else if (!cand.isMove) {
    parts.push(`${formatRoom(cand.room)} remains available.`);
  }

  return parts.join(" ");
}

function buildUnresolvedReason(
  entry: TimetableEntry,
  records: UnavailabilityRecord[],
  finalActive: TimetableEntry[]
): string {
  const teacherDown = isUnavailable("teacher", entry.teacher, entry.slot, records);
  const roomDown = isUnavailable("room", entry.room, entry.slot, records);
  const blockers: string[] = [];

  if (teacherDown || entry.status === "unresolved") {
    const freeListed = TEACHERS.filter((t) =>
      TEACHER_FREE_PERIODS[t].includes(entry.slot)
    );
    const details = freeListed.map((t) => {
      if (isUnavailable("teacher", t, entry.slot, records)) {
        return `${t} unavailable`;
      }
      const busy = finalActive.find(
        (a) => a.slot === entry.slot && a.teacher === t
      );
      if (busy) {
        return `${t} teaching ${busy.className} ${busy.subject}`;
      }
      return `${t} blocked by clash`;
    });
    blockers.push(
      details.length > 0
        ? `no free teacher at ${formatSlot(entry.slot)} (${details.join(", ")})`
        : `no teacher is listed free at ${formatSlot(entry.slot)}`
    );
  }

  if (roomDown || entry.status === "unresolved") {
    const neededType = entry.needsLab ? "lab" : "classroom";
    const matchingRooms = ROOMS.filter(
      (r) => ROOM_META[r].isLab === entry.needsLab
    );
    const availMatching = matchingRooms.filter(
      (r) =>
        ROOM_FREE_PERIODS[r].includes(entry.slot) &&
        !isUnavailable("room", r, entry.slot, records)
    );
    if (roomDown && availMatching.length === 0) {
      blockers.push(`no free ${neededType} available at ${formatSlot(entry.slot)}`);
    }
  }

  return `Could not resolve ${entry.className} ${entry.subject} (${formatSlot(
    entry.slot
  )}): ${blockers.join("; ")}, and moving it to another slot today creates a clash or has no free teacher/${
    entry.needsLab ? "lab" : "room"
  }.`;
}

function buildStudentNoticeItem(change: ChangeProposal): string {
  if (change.action === "unresolved") {
    return `Notice for ${change.className}: ${change.subject} at ${formatSlot(
      change.fromSlot
    )} cannot be held as scheduled due to unavailability. Further update will follow.`;
  }

  const targetSlot = change.toSlot ?? change.fromSlot;
  const targetTeacher = change.toTeacher ?? change.fromTeacher;
  const targetRoom = change.toRoom ?? change.fromRoom;

  if (change.action === "moved") {
    const updates: string[] = [
      `moved from ${formatSlot(change.fromSlot)} to ${formatSlot(targetSlot)}`,
    ];
    if (targetRoom !== change.fromRoom) {
      updates.push(`room changed to ${formatRoom(targetRoom)}`);
    } else {
      updates.push(`in ${formatRoom(targetRoom)}`);
    }
    if (targetTeacher !== change.fromTeacher) {
      updates.push(`teacher: ${targetTeacher}`);
    } else {
      updates.push(`with ${targetTeacher}`);
    }
    return `Notice for ${change.className}: ${change.subject} is ${updates.join(", ")}.`;
  }

  const parts: string[] = [];
  if (targetTeacher !== change.fromTeacher) {
    parts.push(`taken by ${targetTeacher} (instead of ${change.fromTeacher})`);
  }
  if (targetRoom !== change.fromRoom) {
    parts.push(`in ${formatRoom(targetRoom)} (instead of ${formatRoom(change.fromRoom)})`);
  }
  if (parts.length === 0) {
    parts.push(`with ${targetTeacher} in ${formatRoom(targetRoom)}`);
  }

  return `Notice for ${change.className}: ${change.subject} at ${formatSlot(
    targetSlot
  )} will be ${parts.join(", ")}.`;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Pure TypeScript scheduling & minimal-perturbation repair engine.
 * Never mutates inputs. Always verifies output with findClashes().
 */
export function planDisruption(
  currentTimetable: TimetableEntry[],
  existingUnavailability: UnavailabilityRecord[],
  newUnavailability: UnavailabilityRecord[],
  originalTimetable: TimetableEntry[] = INITIAL_TIMETABLE
): DisruptionPlan {
  const updatedUnavailability = mergeUnavailability(
    existingUnavailability,
    newUnavailability
  );

  const affectedEntries: TimetableEntry[] = [];
  const fixedEntries: TimetableEntry[] = [];
  const affectedItems: AffectedItem[] = [];
  const brokenPreviousFixes: string[] = [];

  for (const entry of currentTimetable) {
    const teacherDown = isUnavailable(
      "teacher",
      entry.teacher,
      entry.slot,
      updatedUnavailability
    );
    const roomDown = isUnavailable(
      "room",
      entry.room,
      entry.slot,
      updatedUnavailability
    );
    const retryUnresolved = entry.status === "unresolved";

    if (teacherDown || roomDown || retryUnresolved) {
      const reasons: string[] = [];
      if (teacherDown) {
        reasons.push(
          `${entry.teacher} is unavailable at ${formatSlot(entry.slot)}`
        );
      }
      if (roomDown) {
        reasons.push(
          `${formatRoom(entry.room)} is unavailable at ${formatSlot(entry.slot)}`
        );
      }
      if (retryUnresolved && !teacherDown && !roomDown) {
        reasons.push("Previously unresolved; re-checked with latest state");
      }

      const orig = getOriginalEntry(entry.id, originalTimetable);
      const brokePreviousFix = wasModifiedFromOriginal(entry, orig);
      let previousFixMessage: string | undefined;
      if (brokePreviousFix) {
        previousFixMessage = `The earlier fix for ${entry.className} ${entry.subject} no longer works`;
        brokenPreviousFixes.push(previousFixMessage);
      }

      affectedEntries.push(entry);
      affectedItems.push({
        entryId: entry.id,
        className: entry.className,
        subject: entry.subject,
        slot: entry.slot,
        teacher: entry.teacher,
        room: entry.room,
        reasons,
        brokePreviousFix,
        previousFixMessage,
      });
    } else {
      fixedEntries.push(entry);
    }
  }

  if (affectedEntries.length === 0) {
    const clashes = findClashes(currentTimetable);
    return {
      hasImpact: false,
      affected: [],
      changes: [],
      brokenPreviousFixes: [],
      proposedTimetable: cloneTimetable(currentTimetable),
      updatedUnavailability,
      clashes,
      notice: "",
      noticeItems: [],
    };
  }

  // Baseline load counts exclude affected entries so we measure true extra load accurately
  const baselineCounts = getTeacherCounts(fixedEntries);
  const candidateLists = affectedEntries.map((entry) =>
    buildCandidatesForEntry(entry, updatedUnavailability, baselineCounts)
  );

  let bestSolution: (CandidateAssignment | null)[] = affectedEntries.map(
    () => null
  );
  let bestScore: SolutionScore = computeScore(
    affectedEntries.map((entry) => ({ entry, assignment: null })),
    fixedEntries
  );

  const currentPlaced: {
    entry: TimetableEntry;
    assignment: CandidateAssignment | null;
  }[] = [];

  function backtrack(index: number) {
    // Branch-and-bound pruning: can't beat best fixedCount even if all remaining are fixed
    const remaining = affectedEntries.length - index;
    const placedFixed = currentPlaced.filter((p) => p.assignment !== null).length;
    if (placedFixed + remaining < bestScore.fixedCount) return;

    if (index === affectedEntries.length) {
      const score = computeScore(currentPlaced, fixedEntries);
      if (isBetterScore(score, bestScore)) {
        bestScore = score;
        bestSolution = currentPlaced.map((p) => p.assignment);
      }
      return;
    }

    const entry = affectedEntries[index];
    const options = candidateLists[index];

    for (const option of options) {
      if (option && conflictsWithPlaced(entry, option, currentPlaced, fixedEntries)) {
        continue;
      }
      currentPlaced.push({ entry, assignment: option });
      backtrack(index + 1);
      currentPlaced.pop();
    }
  }

  backtrack(0);

  // Build proposed timetable preserving original array ordering
  const resolvedMap = new Map<string, CandidateAssignment | null>();
  affectedEntries.forEach((entry, idx) => {
    resolvedMap.set(entry.id, bestSolution[idx]);
  });

  const preliminaryProposed: TimetableEntry[] = currentTimetable.map((entry) => {
    if (!resolvedMap.has(entry.id)) {
      return { ...entry };
    }
    const chosen = resolvedMap.get(entry.id);
    if (!chosen) {
      return {
        ...entry,
        status: "unresolved",
      };
    }
    return {
      ...entry,
      slot: chosen.slot,
      teacher: chosen.teacher,
      room: chosen.room,
      status: "active",
      movedFromSlot: chosen.isMove
        ? entry.movedFromSlot ?? entry.slot
        : entry.movedFromSlot,
    };
  });

  const finalActive = preliminaryProposed.filter((e) => e.status === "active");
  const changes: ChangeProposal[] = [];

  const proposedTimetable = preliminaryProposed.map((entry) => {
    if (!resolvedMap.has(entry.id)) return entry;

    const prev = currentTimetable.find((e) => e.id === entry.id)!;
    const chosen = resolvedMap.get(entry.id);
    const orig = getOriginalEntry(entry.id, originalTimetable);
    const brokePreviousFix = wasModifiedFromOriginal(prev, orig);

    if (!chosen) {
      const reason = buildUnresolvedReason(prev, updatedUnavailability, finalActive);
      const proposal: ChangeProposal = {
        entryId: prev.id,
        className: prev.className,
        subject: prev.subject,
        needsLab: prev.needsLab,
        action: "unresolved",
        fromSlot: prev.slot,
        fromTeacher: prev.teacher,
        fromRoom: prev.room,
        brokePreviousFix,
        reason,
      };
      changes.push(proposal);
      return { ...entry, reason };
    }

    const reason = buildChangeReason(prev, chosen, updatedUnavailability);
    const proposal: ChangeProposal = {
      entryId: prev.id,
      className: prev.className,
      subject: prev.subject,
      needsLab: prev.needsLab,
      action: chosen.isMove ? "moved" : "replaced",
      fromSlot: prev.slot,
      fromTeacher: prev.teacher,
      fromRoom: prev.room,
      toSlot: chosen.slot,
      toTeacher: chosen.teacher,
      toRoom: chosen.room,
      brokePreviousFix,
      reason,
    };
    changes.push(proposal);
    return { ...entry, reason };
  });

  const clashes = findClashes(proposedTimetable);

  const noticeItems = changes.map((c) => {
    const text = buildStudentNoticeItem(c);
    return {
      entryId: c.entryId,
      text,
      wordCount: countWords(text),
    };
  });

  const notice = noticeItems.map((n) => n.text).join("\n");

  return {
    hasImpact: true,
    affected: affectedItems,
    changes,
    brokenPreviousFixes,
    proposedTimetable,
    updatedUnavailability,
    clashes,
    notice,
    noticeItems,
  };
}
