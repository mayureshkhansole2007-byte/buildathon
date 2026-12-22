export type SlotId = "P1" | "P2" | "P3";

export type ClassId = "SY-A" | "SY-B";

export type ResourceType = "teacher" | "room";

export type TeacherName = "Patil" | "Kulkarni" | "Joshi" | "Deshmukh";

export type RoomName = "301" | "302" | "303" | "Lab 1" | "Lab 2";

export interface SlotMeta {
  id: SlotId;
  label: string;
  startHour: number;
  endHour: number;
}

export interface RoomMeta {
  name: RoomName;
  isLab: boolean;
  label: string;
}

export type EntryStatus = "active" | "unresolved";

export interface TimetableEntry {
  id: string;
  slot: SlotId;
  className: ClassId;
  subject: string;
  teacher: TeacherName;
  room: RoomName;
  needsLab: boolean;
  status: EntryStatus;
  /** Original slot before any moves (for "Moved from 11–12" label). */
  movedFromSlot?: SlotId;
  /** Human-readable reason for the latest change or unresolved state. */
  reason?: string;
}

export interface UnavailabilityRecord {
  type: ResourceType;
  name: TeacherName | RoomName;
  slots: SlotId[];
}

export interface ParseOkResult {
  status: "ok";
  unavailable: UnavailabilityRecord[];
  question: "";
  source: "gemini" | "openai" | "regex";
}

export interface ParseClarifyResult {
  status: "clarify";
  unavailable: [];
  question: string;
  source: "gemini" | "openai" | "regex";
}

export type ParseResult = ParseOkResult | ParseClarifyResult;

export interface Clash {
  kind: "teacher" | "class" | "room";
  slot: SlotId;
  resource: string;
  entryIds: string[];
  message: string;
}

export interface AffectedItem {
  entryId: string;
  className: ClassId;
  subject: string;
  slot: SlotId;
  teacher: TeacherName;
  room: RoomName;
  reasons: string[];
  brokePreviousFix: boolean;
  previousFixMessage?: string;
}

export type ChangeAction = "replaced" | "moved" | "unresolved";

export interface ChangeProposal {
  entryId: string;
  className: ClassId;
  subject: string;
  needsLab: boolean;
  action: ChangeAction;
  fromSlot: SlotId;
  fromTeacher: TeacherName;
  fromRoom: RoomName;
  toSlot?: SlotId;
  toTeacher?: TeacherName;
  toRoom?: RoomName;
  brokePreviousFix: boolean;
  reason: string;
}

export interface DisruptionPlan {
  hasImpact: boolean;
  affected: AffectedItem[];
  changes: ChangeProposal[];
  brokenPreviousFixes: string[];
  proposedTimetable: TimetableEntry[];
  updatedUnavailability: UnavailabilityRecord[];
  clashes: Clash[];
  notice: string;
  noticeItems: { entryId: string; text: string; wordCount: number }[];
}

export interface AppSnapshot {
  currentTimetable: TimetableEntry[];
  unavailability: UnavailabilityRecord[];
  historyLog: string[];
  lastNotice: string;
  lastNoticeItems: { entryId: string; text: string; wordCount: number }[];
}
