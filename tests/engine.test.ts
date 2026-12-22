import { describe, expect, it } from "vitest";
import { INITIAL_TIMETABLE, cloneTimetable } from "@/lib/data";
import { findClashes, planDisruption } from "@/lib/engine";
import { parseWithRegex } from "@/lib/parser";

function applyFromMessage(
  message: string,
  current = cloneTimetable(INITIAL_TIMETABLE),
  existingUnavail: Parameters<typeof planDisruption>[1] = []
) {
  const parsed = parseWithRegex(message);
  if (parsed.status !== "ok") {
    return { parsed, plan: null };
  }
  const plan = planDisruption(
    current,
    existingUnavail,
    parsed.unavailable,
    INITIAL_TIMETABLE
  );
  return { parsed, plan };
}

describe("ClassRescue Acceptance Tests", () => {
  it("Test 1: Patil sir leave after 11 (both phrasings) -> only SY-B DSA affected, Deshmukh in 302", () => {
    for (const msg of [
      "Patil sir is on leave after 11",
      "Patil sir won't be there post 11",
    ]) {
      const { parsed, plan } = applyFromMessage(msg);
      expect(parsed.status).toBe("ok");
      expect(plan).not.toBeNull();
      expect(plan!.clashes).toHaveLength(0);
      expect(plan!.affected).toHaveLength(1);
      expect(plan!.affected[0].entryId).toBe("syb-dsa");

      const syaDsa = plan!.proposedTimetable.find((e) => e.id === "sya-dsa")!;
      expect(syaDsa.slot).toBe("P1");
      expect(syaDsa.teacher).toBe("Patil");
      expect(syaDsa.room).toBe("301");

      const sybDsa = plan!.proposedTimetable.find((e) => e.id === "syb-dsa")!;
      expect(sybDsa.slot).toBe("P2");
      expect(sybDsa.teacher).toBe("Deshmukh");
      expect(sybDsa.room).toBe("302");
      expect(sybDsa.status).toBe("active");

      // Notice mentions class, time, new teacher, and stays under 60 words
      expect(plan!.noticeItems[0].text).toContain("SY-B");
      expect(plan!.noticeItems[0].text).toContain("Deshmukh");
      expect(plan!.noticeItems[0].wordCount).toBeLessThan(60);
    }
  });

  it("Test 2: After Test 1, Lab 2 PCs down today -> DBMS Lab moves to 12–1 Lab 1 with Kulkarni; Deshmukh fix stays", () => {
    const step1 = applyFromMessage("Patil sir is on leave after 11").plan!;
    const step2 = applyFromMessage(
      "Lab 2 PCs are down today",
      step1.proposedTimetable,
      step1.updatedUnavailability
    ).plan!;

    expect(step2.clashes).toHaveLength(0);
    expect(step2.brokenPreviousFixes).toHaveLength(0);

    const dbmsLab = step2.proposedTimetable.find(
      (e) => e.id === "sya-dbms-lab"
    )!;
    expect(dbmsLab.slot).toBe("P3");
    expect(dbmsLab.room).toBe("Lab 1");
    expect(dbmsLab.teacher).toBe("Kulkarni");
    expect(dbmsLab.movedFromSlot).toBe("P2");
    expect(dbmsLab.status).toBe("active");

    const sybDsa = step2.proposedTimetable.find((e) => e.id === "syb-dsa")!;
    expect(sybDsa.slot).toBe("P2");
    expect(sybDsa.teacher).toBe("Deshmukh");
    expect(sybDsa.room).toBe("302");
  });

  it("Test 3: After Test 1, Deshmukh not available -> flags broken earlier fix and gives SY-B DSA to Joshi", () => {
    const step1 = applyFromMessage("Patil sir is on leave after 11").plan!;
    const step2 = applyFromMessage(
      "Deshmukh sir is not available",
      step1.proposedTimetable,
      step1.updatedUnavailability
    ).plan!;

    expect(step2.clashes).toHaveLength(0);
    expect(step2.brokenPreviousFixes).toContain(
      "The earlier fix for SY-B DSA no longer works"
    );

    const sybDsa = step2.proposedTimetable.find((e) => e.id === "syb-dsa")!;
    expect(sybDsa.slot).toBe("P2");
    expect(sybDsa.teacher).toBe("Joshi");
    expect(sybDsa.room).toBe("302");
    expect(sybDsa.status).toBe("active");
  });

  it("Test 4: After Test 1, Joshi and Deshmukh absent today -> SY-B DSA UNRESOLVED; SY-B Maths 12–1 goes to Kulkarni", () => {
    const step1 = applyFromMessage("Patil sir is on leave after 11").plan!;
    const step2 = applyFromMessage(
      "Joshi and Deshmukh are absent today",
      step1.proposedTimetable,
      step1.updatedUnavailability
    ).plan!;

    expect(step2.clashes).toHaveLength(0);
    expect(step2.brokenPreviousFixes).toContain(
      "The earlier fix for SY-B DSA no longer works"
    );

    const sybDsa = step2.proposedTimetable.find((e) => e.id === "syb-dsa")!;
    expect(sybDsa.status).toBe("unresolved");
    expect(sybDsa.slot).toBe("P2");

    const sybMaths = step2.proposedTimetable.find((e) => e.id === "syb-maths")!;
    expect(sybMaths.status).toBe("active");
    expect(sybMaths.slot).toBe("P3");
    expect(sybMaths.teacher).toBe("Kulkarni");
    expect(sybMaths.room).toBe("302");

    const unresolvedNotice = step2.noticeItems.find(
      (n) => n.entryId === "syb-dsa"
    )!;
    expect(unresolvedNotice.text).toContain("cannot be held as scheduled");
    expect(unresolvedNotice.wordCount).toBeLessThan(60);
  });

  it("Test 5: Room 302 unavailable today -> both SY-B classes move to Room 303", () => {
    const { plan } = applyFromMessage("Room 302 is not available today");
    expect(plan).not.toBeNull();
    expect(plan!.clashes).toHaveLength(0);

    const sybDsa = plan!.proposedTimetable.find((e) => e.id === "syb-dsa")!;
    const sybMaths = plan!.proposedTimetable.find((e) => e.id === "syb-maths")!;

    expect(sybDsa.slot).toBe("P2");
    expect(sybDsa.teacher).toBe("Patil");
    expect(sybDsa.room).toBe("303");

    expect(sybMaths.slot).toBe("P3");
    expect(sybMaths.teacher).toBe("Joshi");
    expect(sybMaths.room).toBe("303");
  });

  it("Test 6: Patil sir absent today -> Joshi takes SY-A DSA 10–11, Deshmukh takes SY-B DSA 11–12", () => {
    const { plan } = applyFromMessage("Patil sir is absent today");
    expect(plan).not.toBeNull();
    expect(plan!.clashes).toHaveLength(0);

    const syaDsa = plan!.proposedTimetable.find((e) => e.id === "sya-dsa")!;
    const sybDsa = plan!.proposedTimetable.find((e) => e.id === "syb-dsa")!;

    expect(syaDsa.slot).toBe("P1");
    expect(syaDsa.teacher).toBe("Joshi");
    expect(syaDsa.room).toBe("301");

    expect(sybDsa.slot).toBe("P2");
    expect(sybDsa.teacher).toBe("Deshmukh");
    expect(sybDsa.room).toBe("302");
  });

  it("Test 7: 'Sir is on leave' -> asks who and changes nothing", () => {
    const { parsed, plan } = applyFromMessage("Sir is on leave");
    expect(parsed.status).toBe("clarify");
    expect(parsed.question.toLowerCase()).toContain("which teacher");
    expect(plan).toBeNull();
  });

  it("findClashes detects teacher, class, and room clashes and ignores unresolved entries", () => {
    const bad = cloneTimetable(INITIAL_TIMETABLE);
    // Double-book Patil & Room 302 in P2 and SY-B in P2
    bad.push({
      id: "extra",
      slot: "P2",
      className: "SY-B",
      subject: "Extra",
      teacher: "Patil",
      room: "302",
      needsLab: false,
      status: "active",
    });

    const clashes = findClashes(bad);
    expect(clashes.map((c) => c.kind).sort()).toEqual([
      "class",
      "room",
      "teacher",
    ]);

    // Unresolved entry does not cause clashes
    bad[bad.length - 1].status = "unresolved";
    expect(findClashes(bad)).toHaveLength(0);
  });

  it("never puts a lab class into a regular classroom", () => {
    const step1 = applyFromMessage("Lab 1 is down today").plan!;
    const step2 = applyFromMessage(
      "Lab 2 PCs are down today",
      step1.proposedTimetable,
      step1.updatedUnavailability
    ).plan!;

    const dbmsLab = step2.proposedTimetable.find(
      (e) => e.id === "sya-dbms-lab"
    )!;
    // Room 303 is free all day, but DBMS Lab needs a lab -> must be UNRESOLVED
    expect(dbmsLab.status).toBe("unresolved");
    expect(step2.clashes).toHaveLength(0);
  });
});
