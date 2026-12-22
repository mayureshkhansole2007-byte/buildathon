import {
  ClassId,
  RoomMeta,
  RoomName,
  SlotId,
  SlotMeta,
  TeacherName,
  TimetableEntry,
} from "./types";

export const SLOTS: SlotMeta[] = [
  { id: "P1", label: "10–11", startHour: 10, endHour: 11 },
  { id: "P2", label: "11–12", startHour: 11, endHour: 12 },
  { id: "P3", label: "12–1", startHour: 12, endHour: 13 },
];

export const SLOT_MAP: Record<SlotId, SlotMeta> = {
  P1: SLOTS[0],
  P2: SLOTS[1],
  P3: SLOTS[2],
};

export const ALL_SLOT_IDS: SlotId[] = ["P1", "P2", "P3"];

export const CLASSES: ClassId[] = ["SY-A", "SY-B"];

export const TEACHERS: TeacherName[] = [
  "Patil",
  "Kulkarni",
  "Joshi",
  "Deshmukh",
];

export const ROOM_META: Record<RoomName, RoomMeta> = {
  "301": { name: "301", isLab: false, label: "Room 301" },
  "302": { name: "302", isLab: false, label: "Room 302" },
  "303": { name: "303", isLab: false, label: "Room 303" },
  "Lab 1": { name: "Lab 1", isLab: true, label: "Lab 1" },
  "Lab 2": { name: "Lab 2", isLab: true, label: "Lab 2" },
};

export const ROOMS: RoomName[] = ["301", "302", "303", "Lab 1", "Lab 2"];

/**
 * The ONLY extra availability that exists outside a class keeping its own
 * teacher/room in its original slot.
 */
export const TEACHER_FREE_PERIODS: Record<TeacherName, SlotId[]> = {
  Patil: [],
  Kulkarni: ["P3"],
  Joshi: ["P1", "P2"],
  Deshmukh: ["P2", "P3"],
};

export const ROOM_FREE_PERIODS: Record<RoomName, SlotId[]> = {
  "301": [],
  "302": [],
  "303": ["P1", "P2", "P3"],
  "Lab 1": ["P3"],
  "Lab 2": [],
};

export const INITIAL_TIMETABLE: TimetableEntry[] = [
  {
    id: "sya-dsa",
    slot: "P1",
    className: "SY-A",
    subject: "DSA",
    teacher: "Patil",
    room: "301",
    needsLab: false,
    status: "active",
  },
  {
    id: "sya-dbms-lab",
    slot: "P2",
    className: "SY-A",
    subject: "DBMS Lab",
    teacher: "Kulkarni",
    room: "Lab 2",
    needsLab: true,
    status: "active",
  },
  {
    id: "syb-dsa",
    slot: "P2",
    className: "SY-B",
    subject: "DSA",
    teacher: "Patil",
    room: "302",
    needsLab: false,
    status: "active",
  },
  {
    id: "syb-maths",
    slot: "P3",
    className: "SY-B",
    subject: "Maths",
    teacher: "Joshi",
    room: "302",
    needsLab: false,
    status: "active",
  },
];

export const EXAMPLE_MESSAGES: { label: string; text: string }[] = [
  {
    label: "Patil leave after 11",
    text: "Patil sir is on leave after 11",
  },
  {
    label: "Lab 2 PCs down",
    text: "Lab 2 PCs are down today",
  },
  {
    label: "Deshmukh unavailable",
    text: "Deshmukh sir is not available",
  },
  {
    label: "Joshi & Deshmukh absent",
    text: "Joshi and Deshmukh are absent today",
  },
  {
    label: "Room 302 unavailable",
    text: "Room 302 is not available today",
  },
  {
    label: "Patil absent today",
    text: "Patil sir is absent today",
  },
  {
    label: "Unclear message",
    text: "Sir is on leave",
  },
];

export function cloneTimetable(entries: TimetableEntry[]): TimetableEntry[] {
  return entries.map((entry) => ({ ...entry }));
}

export function formatSlot(slot: SlotId): string {
  return SLOT_MAP[slot].label;
}

export function formatRoom(room: RoomName): string {
  return ROOM_META[room].label;
}
