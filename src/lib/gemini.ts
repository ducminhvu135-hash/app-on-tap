import { GoogleGenerativeAI, type Tool } from "@google/generative-ai";

export interface GeneratedKeyTerm {
  term: string;
  definition: string;
}

export interface GeneratedNode {
  orderIndex: number;
  title: string;
  summary: string;
  keyTerms: GeneratedKeyTerm[];
}

export interface GeneratedCoursePayload {
  title: string;
  code: string;
  description: string;
  sourceSummary: string;
  nodes: GeneratedNode[];
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export type IngestInput =
  | { mode: "text"; content: string; courseHint?: string }
  | { mode: "youtube"; url: string; transcript: string; courseHint?: string }
  | { mode: "pdf"; base64: string; fileName: string; courseHint?: string }
  | { mode: "auto-research"; topic: string; keywords?: string };

const SYSTEM_INSTRUCTION = `Bạn là AI Knowledge Engine chuyên phân tích học liệu đại học và xây dựng cây kiến thức (Knowledge Nodes) bằng tiếng Việt chuẩn xác, súc tích.
Nhiệm vụ của bạn:
1. Đọc kỹ tài liệu hoặc kết quả tìm kiếm được cung cấp.
2. Tóm tắt cốt lõi toàn bộ nội dung.
3. Chia nhỏ học phần thành 4 đến 7 Nút kiến thức (Knowledge Nodes / Các chương) theo trình tự logic từ nền tảng đến nâng cao.
4. Với mỗi Nút kiến thức, trích xuất 2 đến 4 thuật ngữ, định nghĩa hoặc công thức quan trọng nhất.

BẮT BUỘC trả về DUY NHẤT một JSON object hợp lệ (không kèm markdown fence hay giải thích thừa) theo đúng cấu trúc sau:
{
  "title": "Tên học phần ngắn gọn",
  "code": "Mã môn gợi ý (VD: CS101, MATH201)",
  "description": "Mô tả tổng quan 1-2 câu về học phần",
  "sourceSummary": "Tóm tắt cốt lõi toàn bộ tài liệu (3-5 câu súc tích)",
  "nodes": [
    {
      "orderIndex": 1,
      "title": "Tên nút kiến thức / chương",
      "summary": "Tóm tắt trọng tâm của nút kiến thức này (2-3 câu)",
      "keyTerms": [
        { "term": "Tên thuật ngữ / công thức", "definition": "Giải thích ngắn gọn, chính xác" }
      ]
    }
  ]
}`;

function extractJson(rawText: string): GeneratedCoursePayload {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("AI không trả về dữ liệu JSON hợp lệ.");
  }

  const jsonStr = cleaned.slice(firstBrace, lastBrace + 1);
  const parsed = JSON.parse(jsonStr) as Partial<GeneratedCoursePayload>;

  if (!parsed.title || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
    throw new Error("Cấu trúc JSON từ AI thiếu thông tin học phần hoặc các nút kiến thức.");
  }

  return {
    title: String(parsed.title).trim(),
    code: String(parsed.code || "COURSE").trim().slice(0, 16),
    description: String(parsed.description || "").trim(),
    sourceSummary: String(parsed.sourceSummary || "").trim(),
    nodes: parsed.nodes.map((n, idx) => ({
      orderIndex: typeof n.orderIndex === "number" ? n.orderIndex : idx + 1,
      title: String(n.title || `Chương ${idx + 1}`).trim(),
      summary: String(n.summary || "").trim(),
      keyTerms: Array.isArray(n.keyTerms)
        ? n.keyTerms.map((t) => ({
            term: String(t.term || "").trim(),
            definition: String(t.definition || "").trim(),
          }))
        : [],
    })),
  };
}

export async function analyzeKnowledgeSource(
  input: IngestInput
): Promise<{ data: GeneratedCoursePayload; groundingSources: GroundingSource[] }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY trong biến môi trường (.env.local).");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const useSearch = input.mode === "auto-research";

  const candidateModels = ["gemini-3.5-flash", "gemini-3.6-flash", "gemini-3-flash-preview"];

  async function runWithModel(modelName: string, enableSearch: boolean) {
    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: SYSTEM_INSTRUCTION,
      ...(enableSearch
        ? { tools: [{ googleSearch: {} }] as unknown as Tool[] }
        : {}),
    });

    if (input.mode === "pdf") {
      const prompt = input.courseHint
        ? `Hãy phân tích toàn bộ file PDF "${input.fileName}" (gợi ý tên môn: ${input.courseHint}) và trích xuất thành JSON theo đúng schema.`
        : `Hãy phân tích toàn bộ file PDF "${input.fileName}" và trích xuất thành JSON theo đúng schema.`;

      return model.generateContent([
        {
          inlineData: {
            data: input.base64,
            mimeType: "application/pdf",
          },
        },
        { text: prompt },
      ]);
    }

    if (input.mode === "youtube") {
      const prompt = `Đây là transcript từ video bài giảng YouTube (${input.url})${
        input.courseHint ? ` về chủ đề "${input.courseHint}"` : ""
      }. Hãy phân tích nội dung bài giảng dưới đây và trích xuất thành JSON theo đúng schema:\n\n${input.transcript.slice(
        0,
        45000
      )}`;

      return model.generateContent(prompt);
    }

    if (input.mode === "auto-research") {
      const prompt = enableSearch
        ? `Hãy sử dụng Google Search để tìm kiếm kiến thức học thuật chuẩn xác nhất về học phần/chủ đề: "${input.topic}"${
            input.keywords ? ` (tập trung vào các từ khóa: ${input.keywords})` : ""
          }. Tổng hợp thành giáo trình rút gọn có hệ thống và chia thành các Nút kiến thức theo đúng JSON schema.`
        : `Hãy tổng hợp giáo trình học thuật chuẩn xác, có hệ thống về học phần/chủ đề: "${input.topic}"${
            input.keywords ? ` (tập trung vào các từ khóa: ${input.keywords})` : ""
          } và chia thành các Nút kiến thức theo đúng JSON schema.`;

      return model.generateContent(prompt);
    }

    const prompt = `${
      input.courseHint ? `Gợi ý tên học phần: "${input.courseHint}".\n` : ""
    }Hãy phân tích tài liệu văn bản dưới đây và trích xuất thành JSON theo đúng schema:\n\n${input.content.slice(
      0,
      45000
    )}`;

    return model.generateContent(prompt);
  }

  let result;
  let lastError: unknown;

  for (const modelName of candidateModels) {
    try {
      result = await runWithModel(modelName, useSearch);
      break;
    } catch (err) {
      lastError = err;
      // If Google Search Grounding hit 429 quota, retry same model without grounding
      if (useSearch) {
        try {
          result = await runWithModel(modelName, false);
          break;
        } catch (fallbackErr) {
          lastError = fallbackErr;
        }
      }
    }
  }

  if (!result) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Không thể kết nối tới Gemini API.");
  }

  const responseText = result.response.text();
  const data = extractJson(responseText);

  // Extract Google Search Grounding citations if available
  const groundingSources: GroundingSource[] = [];
  const candidate = result.response.candidates?.[0] as
    | {
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { title?: string; uri?: string };
          }>;
        };
      }
    | undefined;

  const chunks = candidate?.groundingMetadata?.groundingChunks ?? [];
  const seenUris = new Set<string>();
  for (const chunk of chunks) {
    if (chunk.web?.uri && !seenUris.has(chunk.web.uri)) {
      seenUris.add(chunk.web.uri);
      groundingSources.push({
        title: chunk.web.title || chunk.web.uri,
        uri: chunk.web.uri,
      });
    }
  }

  return { data, groundingSources };
}
