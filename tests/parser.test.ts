import { describe, expect, it } from "vitest";
import { parseWithRegex, validateParsedPayload } from "@/lib/parser";

describe("ClassRescue Parser & Validator", () => {
  it("parses 'after 11', 'post 11', and 'from 11' as P2 and P3", () => {
    for (const msg of [
      "Patil sir is on leave after 11",
      "Patil sir won't be there post 11",
      "Patil unavailable from 11",
    ]) {
      const res = parseWithRegex(msg);
      expect(res.status).toBe("ok");
      if (res.status === "ok") {
        expect(res.unavailable).toEqual([
          { type: "teacher", name: "Patil", slots: ["P2", "P3"] },
        ]);
      }
    }
  });

  it("parses 'till 12' as P1 and P2", () => {
    const res = parseWithRegex("Patil sir is not available till 12");
    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.unavailable).toEqual([
        { type: "teacher", name: "Patil", slots: ["P1", "P2"] },
      ]);
    }
  });

  it("parses multiple teachers in one message", () => {
    const res = parseWithRegex("Joshi and Deshmukh are absent today");
    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.unavailable).toEqual([
        { type: "teacher", name: "Joshi", slots: ["P1", "P2", "P3"] },
        { type: "teacher", name: "Deshmukh", slots: ["P1", "P2", "P3"] },
      ]);
    }
  });

  it("parses lab and room disruptions", () => {
    const lab = parseWithRegex("Lab 2 PCs are down today");
    expect(lab).toEqual({
      status: "ok",
      unavailable: [{ type: "room", name: "Lab 2", slots: ["P1", "P2", "P3"] }],
      question: "",
      source: "regex",
    });

    const room = parseWithRegex("Room 302 is not available today");
    expect(room).toEqual({
      status: "ok",
      unavailable: [{ type: "room", name: "302", slots: ["P1", "P2", "P3"] }],
      question: "",
      source: "regex",
    });
  });

  it("asks for clarification on vague or unknown messages", () => {
    expect(parseWithRegex("Sir is on leave").status).toBe("clarify");
    expect(parseWithRegex("Patil sir will be late").status).toBe("clarify");
    expect(parseWithRegex("Sharma sir is absent today").status).toBe("clarify");
    expect(parseWithRegex("").status).toBe("clarify");
  });

  it("validateParsedPayload rejects unknown teachers, rooms, and slots", () => {
    expect(
      validateParsedPayload(
        {
          status: "ok",
          unavailable: [{ type: "teacher", name: "FakeSir", slots: ["P1"] }],
          question: "",
        },
        "gemini"
      ).status
    ).toBe("clarify");

    expect(
      validateParsedPayload(
        {
          status: "ok",
          unavailable: [{ type: "room", name: "Room 999", slots: ["P1"] }],
          question: "",
        },
        "gemini"
      ).status
    ).toBe("clarify");

    expect(
      validateParsedPayload(
        {
          status: "ok",
          unavailable: [{ type: "teacher", name: "Patil", slots: ["P9"] }],
          question: "",
        },
        "gemini"
      ).status
    ).toBe("clarify");
  });
});
