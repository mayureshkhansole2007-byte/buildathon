import { ALL_SLOT_IDS, ROOMS, TEACHERS } from "./data";
import {
  ParseResult,
  ResourceType,
  RoomName,
  SlotId,
  TeacherName,
  UnavailabilityRecord,
} from "./types";

const TEACHER_LOOKUP = new Map<string, TeacherName>(
  TEACHERS.map((t) => [t.toLowerCase(), t])
);

const ROOM_LOOKUP = new Map<string, RoomName>([
  ["301", "301"],
  ["room 301", "301"],
  ["rm 301", "301"],
  ["302", "302"],
  ["room 302", "302"],
  ["rm 302", "302"],
  ["303", "303"],
  ["room 303", "303"],
  ["rm 303", "303"],
  ["lab 1", "Lab 1"],
  ["lab1", "Lab 1"],
  ["lab 2", "Lab 2"],
  ["lab2", "Lab 2"],
]);

const VALID_SLOTS = new Set<SlotId>(ALL_SLOT_IDS);

export interface RawParsedPayload {
  status?: unknown;
  unavailable?: unknown;
  question?: unknown;
}

/**
 * Strictly validates structured JSON (from Gemini or regex fallback).
 * Rejects any teacher, room, or slot not present in the schedule data.
 */
export function validateParsedPayload(
  payload: unknown,
  source: "gemini" | "openai" | "regex"
): ParseResult {
  if (!payload || typeof payload !== "object") {
    return {
      status: "clarify",
      unavailable: [],
      question:
        "I couldn't understand that message. Please specify which teacher or room is unavailable and for which time (e.g., 'Patil sir is on leave after 11').",
      source,
    };
  }

  const raw = payload as RawParsedPayload;
  if (raw.status === "clarify") {
    const q =
      typeof raw.question === "string" && raw.question.trim().length > 0
        ? raw.question.trim()
        : "Who or which room is unavailable, and from what time?";
    return {
      status: "clarify",
      unavailable: [],
      question: q,
      source,
    };
  }

  if (raw.status !== "ok" || !Array.isArray(raw.unavailable) || raw.unavailable.length === 0) {
    return {
      status: "clarify",
      unavailable: [],
      question:
        "Who or which room is unavailable, and during which time slot?",
      source,
    };
  }

  const validated: UnavailabilityRecord[] = [];
  for (const item of raw.unavailable) {
    if (!item || typeof item !== "object") {
      return {
        status: "clarify",
        unavailable: [],
        question:
          "Please clarify which teacher or room is unavailable and for which time slot.",
        source,
      };
    }

    const rec = item as { type?: unknown; name?: unknown; slots?: unknown };
    const type = rec.type;
    const rawName = typeof rec.name === "string" ? rec.name.trim() : "";
    const rawSlots = Array.isArray(rec.slots) ? rec.slots : [];

    if (type !== "teacher" && type !== "room") {
      return {
        status: "clarify",
        unavailable: [],
        question: `Could not identify whether "${rawName || "that resource"}" is a teacher or a room.`,
        source,
      };
    }

    const normalizedName =
      type === "teacher"
        ? TEACHER_LOOKUP.get(rawName.toLowerCase())
        : ROOM_LOOKUP.get(rawName.toLowerCase());

    if (!normalizedName) {
      const knownList =
        type === "teacher" ? TEACHERS.join(", ") : ROOMS.join(", ");
      return {
        status: "clarify",
        unavailable: [],
        question: `I don't recognize ${type} "${rawName}". Known ${type}s are: ${knownList}.`,
        source,
      };
    }

    const slots: SlotId[] = [];
    for (const s of rawSlots) {
      if (typeof s !== "string" || !VALID_SLOTS.has(s as SlotId)) {
        return {
          status: "clarify",
          unavailable: [],
          question:
            "Please specify a valid time today: 10–11 (P1), 11–12 (P2), 12–1 (P3), after 11, till 12, or today.",
          source,
        };
      }
      if (!slots.includes(s as SlotId)) slots.push(s as SlotId);
    }

    if (slots.length === 0) {
      return {
        status: "clarify",
        unavailable: [],
        question: `For which time slot is ${normalizedName} unavailable? (10–11, 11–12, 12–1, or today)`,
        source,
      };
    }

    validated.push({
      type: type as ResourceType,
      name: normalizedName,
      slots: ALL_SLOT_IDS.filter((s) => slots.includes(s)),
    });
  }

  return {
    status: "ok",
    unavailable: validated,
    question: "",
    source,
  };
}

function extractSlotsFromText(lower: string): { slots: SlotId[] | null; vagueTime: boolean } {
  // Vague time expressions MUST trigger clarification instead of guessing
  if (
    /\b(late|delayed|running late|few minutes|some time|sometime|shortly|briefly|maybe|might be)\b/.test(
      lower
    ) &&
    !/\b(10|11|12|1|p1|p2|p3|today|all day|full day|whole day)\b/.test(lower)
  ) {
    return { slots: null, vagueTime: true };
  }

  // "after 11", "post 11", "from 11", "past eleven", "11 onwards" -> P2, P3
  if (/\b(after|post|from|past)\s*(11|eleven)(:00)?\b|\b(11|eleven)(:00)?\s*(am)?\s*onwards\b/.test(lower)) {
    return { slots: ["P2", "P3"], vagueTime: false };
  }
  // "after 10", "post 10", "from 10", "past ten" -> P1, P2, P3
  if (/\b(after|post|from|past)\s*(10|ten)(:00)?\b|\b(10|ten)(:00)?\s*(am)?\s*onwards\b/.test(lower)) {
    return { slots: ["P1", "P2", "P3"], vagueTime: false };
  }
  // "after 12", "post 12", "from 12", "past twelve" -> P3
  if (/\b(after|post|from|past)\s*(12|twelve)(:00)?\b|\b(12|twelve)(:00)?\s*(pm)?\s*onwards\b/.test(lower)) {
    return { slots: ["P3"], vagueTime: false };
  }

  // "till 12", "until 12", "before 12", "up to 12" -> P1, P2
  if (/\b(till|until|before|up\s*to|upto)\s*12(:00)?\b/.test(lower)) {
    return { slots: ["P1", "P2"], vagueTime: false };
  }
  // "till 11", "until 11", "before 11", "up to 11" -> P1
  if (/\b(till|until|before|up\s*to|upto)\s*11(:00)?\b/.test(lower)) {
    return { slots: ["P1"], vagueTime: false };
  }
  // "till 1", "until 1" -> P1, P2, P3
  if (/\b(till|until|up\s*to|upto)\s*1(:00)?\b/.test(lower)) {
    return { slots: ["P1", "P2", "P3"], vagueTime: false };
  }

  // Explicit slot ranges (check multiple possible slots mentioned)
  const explicit = new Set<SlotId>();
  if (/\b(p1|10\s*[-–to]+\s*11)\b/.test(lower)) explicit.add("P1");
  if (/\b(p2|11\s*[-–to]+\s*12)\b/.test(lower)) explicit.add("P2");
  if (/\b(p3|12\s*[-–to]+\s*1|12\s*[-–to]+\s*13)\b/.test(lower)) explicit.add("P3");
  if (explicit.size > 0) {
    return { slots: ALL_SLOT_IDS.filter((s) => explicit.has(s)), vagueTime: false };
  }

  // Explicit full day / absence without time -> all slots
  if (
    /\b(today|all day|full day|whole day|entire day|absent|on leave|leave|not available|unavailable|down|closed|broken|out of order|cancelled|canceled|maintenance|pcs? (are )?down|computers? (are )?down)\b/.test(
      lower
    )
  ) {
    return { slots: ["P1", "P2", "P3"], vagueTime: false };
  }

  return { slots: null, vagueTime: false };
}

/**
 * Deterministic regex fallback parser. Works 100% offline with no API key.
 * Handles multiple teachers/rooms, common Indian college phrasing, and ambiguity.
 */
export function parseWithRegex(message: string): ParseResult {
  const cleaned = message.trim();
  if (!cleaned) {
    return {
      status: "clarify",
      unavailable: [],
      question:
        "Please describe what went wrong (for example: 'Patil sir is on leave after 11').",
      source: "regex",
    };
  }

  const lower = cleaned.toLowerCase();

  // Detect known teachers
  const foundTeachers: TeacherName[] = [];
  for (const t of TEACHERS) {
    const regex = new RegExp(`\\b${t.toLowerCase()}\\b`, "i");
    if (regex.test(lower)) {
      foundTeachers.push(t);
    }
  }

  // Detect known rooms & labs
  const foundRooms: RoomName[] = [];
  if (/\blab\s*1\b/i.test(lower)) foundRooms.push("Lab 1");
  if (/\blab\s*2\b/i.test(lower)) foundRooms.push("Lab 2");
  if (/\b(?:room\s*)?301\b/i.test(lower)) foundRooms.push("301");
  if (/\b(?:room\s*)?302\b/i.test(lower)) foundRooms.push("302");
  if (/\b(?:room\s*)?303\b/i.test(lower)) foundRooms.push("303");

  // Detect vague references ("sir is on leave", "teacher is absent", "a lab is down")
  if (foundTeachers.length === 0 && foundRooms.length === 0) {
    const unknownTeacherMatch = cleaned.match(
      /\b([A-Z][a-z]+)\s+(?:sir|ma'am|madam|mam|prof|professor)\b/
    );
    if (unknownTeacherMatch) {
      return {
        status: "clarify",
        unavailable: [],
        question: `I don't recognize "${unknownTeacherMatch[1]}". Known faculty are: ${TEACHERS.join(", ")}. Who is unavailable?`,
        source: "regex",
      };
    }

    if (/\b(sir|ma'am|madam|mam|teacher|faculty|prof|professor)\b/.test(lower)) {
      return {
        status: "clarify",
        unavailable: [],
        question: `Which teacher is unavailable? Known faculty are: ${TEACHERS.join(", ")}.`,
        source: "regex",
      };
    }

    if (/\b(lab|room|classroom)\b/.test(lower)) {
      return {
        status: "clarify",
        unavailable: [],
        question: `Which room or lab is unavailable? Known rooms are: ${ROOMS.join(", ")}.`,
        source: "regex",
      };
    }

    return {
      status: "clarify",
      unavailable: [],
      question: `Please specify which teacher (${TEACHERS.join(", ")}) or room (${ROOMS.join(", ")}) is unavailable, and from what time.`,
      source: "regex",
    };
  }

  const { slots, vagueTime } = extractSlotsFromText(lower);

  if (vagueTime || !slots) {
    const names = [...foundTeachers, ...foundRooms].join(" and ");
    return {
      status: "clarify",
      unavailable: [],
      question: `For which time slot is ${names} unavailable? Please specify 10–11, 11–12, 12–1, after 11, till 12, or today.`,
      source: "regex",
    };
  }

  const unavailable: UnavailabilityRecord[] = [
    ...foundTeachers.map((name) => ({
      type: "teacher" as const,
      name,
      slots,
    })),
    ...foundRooms.map((name) => ({
      type: "room" as const,
      name,
      slots,
    })),
  ];

  return validateParsedPayload(
    {
      status: "ok",
      unavailable,
      question: "",
    },
    "regex"
  );
}
