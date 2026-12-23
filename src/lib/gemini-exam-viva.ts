import { GoogleGenerativeAI } from "@google/generative-ai";
import type { NodeContext } from "./gemini-practice";

const CANDIDATE_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
];

async function generateJson<T>(
  systemInstruction: string,
  prompt: string
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY trong biến môi trường.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: unknown;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
      });
      const res = await model.generateContent(prompt);
      const raw = res.response
        .text()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      const firstBrace = raw.indexOf("{");
      const lastBrace = raw.lastIndexOf("}");
      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("AI không trả về JSON hợp lệ.");
      }
      return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Không thể kết nối tới Gemini API.");
}

export interface ExamQuestion {
  id: string;
  nodeId: string;
  nodeTitle: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export async function generateMockExam(
  courseTitle: string,
  sourceSummary: string | null,
  nodes: NodeContext[],
  questionCount: number
): Promise<ExamQuestion[]> {
  const count = Math.min(40, Math.max(5, questionCount));
  const nodeDesc = nodes
    .map(
      (n) =>
        `- nodeId: "${n.id}" | Chương ${n.orderIndex}: ${n.title}\n  Tóm tắt: ${
          n.summary || ""
        }\n  Thuật ngữ: ${n.keyTerms || "[]"}`
    )
    .join("\n");

  const sys = `Bạn là Hội đồng ra đề thi đại học chính quy. Hãy tạo một đề thi tổng hợp gồm đúng ${count} câu hỏi trắc nghiệm 4 lựa chọn bằng tiếng Việt, phủ đều qua các Nút kiến thức được cung cấp, có tính phân loại cao.
Trả về DUY NHẤT JSON object theo schema:
{
  "questions": [
    {
      "id": "e1",
      "nodeId": "đúng nodeId từ danh sách",
      "nodeTitle": "tên nút",
      "question": "Nội dung câu hỏi rõ ràng, chuẩn xác",
      "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      "correctAnswer": "Chuỗi trùng khớp chính xác với 1 phần tử trong options",
      "explanation": "Giải thích ngắn gọn 1-2 câu vì sao đáp án này đúng"
    }
  ]
}`;

  const prompt = `Học phần: ${courseTitle}
Tóm tắt: ${sourceSummary || ""}
Danh sách Nút kiến thức:
${nodeDesc}`;

  const parsed = await generateJson<{ questions: ExamQuestion[] }>(sys, prompt);

  return (parsed.questions || []).map((q, idx) => ({
    ...q,
    id: q.id || `exam_${idx + 1}`,
    options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
  }));
}

export interface VivaTurn {
  role: "examiner" | "student";
  content: string;
  score?: number;
  critique?: string;
}

export interface VivaResponse {
  flawsDetected: string[];
  previousScore: number | null;
  previousCritique: string | null;
  nextQuestion: string;
  questionFocus: string;
}

export async function runVivaTurn(
  projectTitle: string,
  projectAbstract: string,
  history: VivaTurn[],
  studentAnswer?: string
): Promise<VivaResponse> {
  const sys = `Bạn là Chủ tịch Hội đồng / Giảng viên phản biện đồ án tốt nghiệp & tiểu luận nổi tiếng khó tính, sắc sảo nhưng công tâm.
Nhiệm vụ:
1. Đọc kỹ Tên đề tài và Tóm tắt đồ án/tiểu luận để phát hiện 2-3 lỗ hổng (về phương pháp, dữ liệu, giả định, tính mới, khả năng mở rộng hoặc giới hạn thực tế).
2. Nếu sinh viên vừa trả lời câu hỏi trước đó (studentAnswer được cung cấp):
   - Chấm điểm câu trả lời đó trên thang 0–10 (previousScore).
   - Nhận xét thẳng thắn, chỉ ra điểm mạnh và điểm còn non/lúng túng (previousCritique).
3. Đặt ĐÚNG 1 câu hỏi phản biện "xoáy" tiếp theo (nextQuestion) nhắm vào lỗ hổng chưa được làm rõ, kèm chủ đề câu hỏi (questionFocus).

Trả về DUY NHẤT JSON object:
{
  "flawsDetected": ["Lỗ hổng 1", "Lỗ hổng 2"],
  "previousScore": 7.5, // hoặc null nếu đây là câu hỏi đầu tiên
  "previousCritique": "Nhận xét sắc bén câu trả lời vừa rồi", // hoặc null nếu là câu đầu tiên
  "nextQuestion": "Câu hỏi phản biện xoáy trực diện của giảng viên",
  "questionFocus": "Trọng tâm câu hỏi (VD: Tính khả thi & Dữ liệu)"
}`;

  const historyText = history
    .map((t) =>
      t.role === "examiner"
        ? `Giảng viên: ${t.content}`
        : `Sinh viên: ${t.content}`
    )
    .join("\n");

  const prompt = `Tên đề tài: ${projectTitle}
Tóm tắt đề tài:
${projectAbstract}

${historyText ? `Lịch sử hỏi đáp trước đó:\n${historyText}\n` : ""}
${
  studentAnswer
    ? `Câu trả lời mới nhất của sinh viên:\n"${studentAnswer}"\nHãy chấm điểm câu trả lời này và đặt câu hỏi phản biện tiếp theo.`
    : "Đây là lượt mở đầu buổi bảo vệ. Hãy chỉ ra các lỗ hổng chính của đề tài và đặt câu hỏi phản biện đầu tiên thật sắc bén."
}`;

  const parsed = await generateJson<VivaResponse>(sys, prompt);

  return {
    flawsDetected: Array.isArray(parsed.flawsDetected)
      ? parsed.flawsDetected
      : [],
    previousScore:
      typeof parsed.previousScore === "number"
        ? Math.max(0, Math.min(10, Number(parsed.previousScore.toFixed(1))))
        : null,
    previousCritique: parsed.previousCritique || null,
    nextQuestion: parsed.nextQuestion || "Hãy trình bày rõ hơn phương pháp nghiên cứu của bạn.",
    questionFocus: parsed.questionFocus || "Phản biện chuyên sâu",
  };
}
