import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { ROOMS, TEACHERS } from "@/lib/data";
import { parseWithRegex, validateParsedPayload } from "@/lib/parser";

const SYSTEM_INSTRUCTION = `You convert a college timetable coordinator's disruption message into strict JSON.
You ONLY extract who or what is unavailable and during which time slots. You never choose replacements or edit the timetable.

Return ONLY a JSON object with this exact shape:
{"status":"ok"|"clarify","unavailable":[{"type":"teacher"|"room","name":"string","slots":["P1"|"P2"|"P3"]}],"question":"string"}

Known teachers: ${TEACHERS.join(", ")}.
Known rooms: ${ROOMS.join(", ")} (Lab 1 and Lab 2 are labs; 301, 302, 303 are classrooms).
Time slots today:
- P1 = 10–11
- P2 = 11–12
- P3 = 12–1

Slot rules:
- "after 11", "post 11", "from 11", "past 11", "past eleven" -> ["P2", "P3"]
- "after 10", "post 10", "from 10" -> ["P1", "P2", "P3"]
- "after 12", "post 12", "from 12" -> ["P3"]
- "till 12", "until 12", "before 12" -> ["P1", "P2"]
- "till 11", "until 11", "before 11" -> ["P1"]
- "today", "absent", "on leave", "not available", "PCs are down", "down", "crashed" with no time -> ["P1", "P2", "P3"]
- "Lab 2 PCs are down" means room "Lab 2" is unavailable.
- Support multiple entities in one message (e.g., "Joshi and Deshmukh are absent today").

Return status "clarify" with unavailable [] and a short helpful question if:
- The person or room is unclear (e.g., "sir is on leave", "a lab is closed")
- The name is not in the known list above
- The time is vague (e.g., "Patil sir will be late")

Otherwise return status "ok" with the exact canonical names from the lists above and question "".`;

async function parseWithOpenAI(message: string, apiKey: string, model: string) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        { role: "user", content: message },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI HTTP ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI returned empty content.");
  }

  return validateParsedPayload(JSON.parse(content) as unknown, "openai");
}

async function parseWithGemini(message: string, apiKey: string, primaryModel: string) {
  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = Array.from(
    new Set([primaryModel, "gemini-3.5-flash-lite"])
  );

  let lastError: unknown;
  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: message,
        config: {
          abortSignal: AbortSignal.timeout(6000),
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: {
                type: Type.STRING,
                enum: ["ok", "clarify"],
              },
              unavailable: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      enum: ["teacher", "room"],
                    },
                    name: { type: Type.STRING },
                    slots: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.STRING,
                        enum: ["P1", "P2", "P3"],
                      },
                    },
                  },
                  required: ["type", "name", "slots"],
                },
              },
              question: { type: Type.STRING },
            },
            required: ["status", "unavailable", "question"],
          },
        },
      });

      if (!response.text) {
        throw new Error(`Gemini model ${model} returned empty text.`);
      }

      return validateParsedPayload(JSON.parse(response.text) as unknown, "gemini");
    } catch (error) {
      lastError = error;
      console.warn(
        `Gemini model ${model} failed:`,
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models failed.");
}

export async function POST(request: Request) {
  let message = "";
  try {
    const body = (await request.json()) as { message?: unknown };
    message = typeof body?.message === "string" ? body.message.trim() : "";
  } catch {
    return NextResponse.json(
      validateParsedPayload(
        {
          status: "clarify",
          unavailable: [],
          question: "Please enter a short message describing what went wrong.",
        },
        "regex"
      ),
      { status: 400 }
    );
  }

  if (!message) {
    return NextResponse.json(parseWithRegex(""));
  }

  const rawGeminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const rawOpenAIKey = process.env.OPENAI_API_KEY?.trim() || "";
  const openAIModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const geminiKey = rawGeminiKey.startsWith("sk-") ? "" : rawGeminiKey;
  const openAIKey =
    rawOpenAIKey || (rawGeminiKey.startsWith("sk-") ? rawGeminiKey : "");

  if (geminiKey) {
    try {
      const result = await parseWithGemini(message, geminiKey, geminiModel);
      return NextResponse.json(result);
    } catch (error) {
      console.warn(
        "Gemini parse failed, falling back:",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  if (openAIKey) {
    try {
      const result = await parseWithOpenAI(message, openAIKey, openAIModel);
      return NextResponse.json(result);
    } catch (error) {
      console.warn(
        "OpenAI parse failed, falling back to deterministic regex parser:",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  return NextResponse.json(parseWithRegex(message));
}
