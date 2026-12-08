import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const generateContent = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: vi.fn(function () {
      return { models: { generateContent } };
    }),
  };
});

const { ApiError } = await import("@google/genai");
const { IntegrationError } = await import("@/server/errors");

async function failure(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(IntegrationError);
  return error as InstanceType<typeof IntegrationError>;
}
const { createGeminiProvider, toGeminiSchema } = await import("./gemini");

const schema = z.object({
  status: z.enum(["a", "b"]),
  note: z.string().nullable(),
});
const request = { system: "sys", user: "{}", schema, maxTokens: 500 };

const response = (finishReason: string, text: string) => ({
  candidates: [{ finishReason }],
  text,
  usageMetadata: {
    promptTokenCount: 1000,
    candidatesTokenCount: 100,
    thoughtsTokenCount: 50,
  },
});

beforeEach(() => {
  generateContent.mockReset();
});

describe("toGeminiSchema", () => {
  it("turns the zod schema into JSON Schema without the $schema marker", () => {
    const json = toGeminiSchema(schema) as Record<string, unknown>;
    expect(json.$schema).toBeUndefined();
    expect(json.type).toBe("object");
    expect(json.required).toEqual(["status", "note"]);
  });
});

describe("Gemini provider", () => {
  it("asks for JSON with the schema and returns parsed output and cost", async () => {
    generateContent.mockResolvedValue(
      response("STOP", '{"status":"a","note":null}'),
    );
    const reply = await createGeminiProvider("key").generateJson(request);

    const call = generateContent.mock.calls[0][0];
    expect(call.model).toBe("gemini-3.5-flash-lite");
    expect(call.config).toMatchObject({
      systemInstruction: "sys",
      maxOutputTokens: 500,
      responseMimeType: "application/json",
      responseJsonSchema: toGeminiSchema(schema),
    });
    // 1000 × $0.30/M + (100 + 50 thinking) × $2.50/M = 675 micro-dollars
    expect(reply).toEqual({
      parsed: { status: "a", note: null },
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      costMicros: 675,
      finish: "stop",
    });
  });

  it("reports broken JSON as invalid instead of throwing", async () => {
    generateContent.mockResolvedValue(response("STOP", '{"status":'));
    const reply = await createGeminiProvider("key").generateJson(request);
    expect(reply).toMatchObject({
      parsed: null,
      finish: "invalid_json",
      costMicros: 675,
    });
  });

  it("maps safety blocks and cut-offs", async () => {
    generateContent.mockResolvedValueOnce(response("SAFETY", ""));
    generateContent.mockResolvedValueOnce(response("MAX_TOKENS", '{"sta'));
    const provider = createGeminiProvider("key");
    expect((await provider.generateJson(request)).finish).toBe("refusal");
    expect((await provider.generateJson(request)).finish).toBe("max_tokens");
  });

  it("retries a 503 once, then throws IntegrationError", async () => {
    generateContent.mockImplementation(async () => {
      throw new ApiError({ message: "busy", status: 503 });
    });
    const error = await failure(
      createGeminiProvider("key").generateJson(request),
    );
    expect([error.provider, error.status]).toEqual(["gemini", 503]);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 400", async () => {
    generateContent.mockImplementation(async () => {
      throw new ApiError({ message: "bad", status: 400 });
    });
    expect(
      (await failure(createGeminiProvider("key").generateJson(request))).status,
    ).toBe(400);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});
