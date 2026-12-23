import { GoogleGenerativeAI } from "@google/generative-ai";

const CANDIDATE_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
];

async function generateJsonWithFallback<T>(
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
      const firstBracket = raw.indexOf("[");
      let start = -1;
      let end = -1;

      if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
        start = firstBrace;
        end = raw.lastIndexOf("}");
      } else if (firstBracket !== -1) {
        start = firstBracket;
        end = raw.lastIndexOf("]");
      }

      if (start === -1 || end === -1) {
        throw new Error("AI không trả về dữ liệu JSON hợp lệ.");
      }

      return JSON.parse(raw.slice(start, end + 1)) as T;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Không thể kết nối tới Gemini API.");
}

export interface NodeContext {
  id: string;
  orderIndex: number;
  title: string;
  summary: string | null;
  keyTerms: string | null;
}

export interface DiagnosticQuestion {
  id: string;
  nodeId: string;
  nodeTitle: string;
  cognitiveLevel: "Nhận biết" | "Thông hiểu" | "Vận dụng";
  difficulty: "easy" | "hard";
  question: string;
  options: string[];
  correctAnswer: string;
}

export async function generateDiagnosticTest(
  courseTitle: string,
  sourceSummary: string | null,
  nodes: NodeContext[]
): Promise<DiagnosticQuestion[]> {
  const questionCount = Math.min(12, Math.max(10, nodes.length * 2));
  const nodeDesc = nodes
    .map(
      (n) =>
        `- nodeId: "${n.id}" | Chương ${n.orderIndex}: ${n.title}\n  Tóm tắt: ${
          n.summary || ""
        }\n  Thuật ngữ: ${n.keyTerms || "[]"}`
    )
    .join("\n");

  const sys = `Bạn là chuyên gia khảo thí đại học. Hãy tạo bài test định vị đầu vào gồm đúng ${questionCount} câu hỏi trắc nghiệm 4 lựa chọn bằng tiếng Việt, phân bổ đều qua các Nút kiến thức và trải đều 3 mức độ: Nhận biết -> Thông hiểu -> Vận dụng.
Trả về DUY NHẤT JSON object theo schema:
{
  "questions": [
    {
      "id": "q1",
      "nodeId": "đúng nodeId từ danh sách",
      "nodeTitle": "tên nút",
      "cognitiveLevel": "Nhận biết" | "Thông hiểu" | "Vận dụng",
      "difficulty": "easy" | "hard",
      "question": "Nội dung câu hỏi rõ ràng",
      "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      "correctAnswer": "Chuỗi trùng khớp chính xác với 1 phần tử trong options"
    }
  ]
}`;

  const prompt = `Học phần: ${courseTitle}
Tóm tắt tài liệu: ${sourceSummary || "Không có"}
Danh sách Nút kiến thức:
${nodeDesc}`;

  const parsed = await generateJsonWithFallback<{
    questions: DiagnosticQuestion[];
  }>(sys, prompt);

  return (parsed.questions || []).map((q, idx) => ({
    ...q,
    id: q.id || `diag_${idx + 1}`,
    difficulty: q.difficulty === "hard" ? "hard" : "easy",
    options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
  }));
}

export interface PracticeQuestion {
  id: string;
  type: "mcq" | "fill_blank";
  difficulty: "easy" | "hard";
  question: string;
  options: string[];
  correctAnswer: string;
}

export async function generatePracticeQuestions(
  courseTitle: string,
  node: NodeContext,
  mode: "mcq" | "fill_blank" | "mixed"
): Promise<PracticeQuestion[]> {
  const sys = `Bạn là hệ thống sinh câu hỏi luyện tập thích ứng bằng tiếng Việt.
Hãy tạo 5 câu hỏi chất lượng cao cho Nút kiến thức được giao, kết hợp cả câu dễ ("easy") và câu khó ("hard").
Nếu type là "mcq", cung cấp đúng 4 options và correctAnswer trùng khớp 1 option.
Nếu type là "fill_blank", câu hỏi có chỗ trống "_____" và options là mảng rỗng [], correctAnswer là từ/cụm từ ngắn gọn cần điền.
Trả về DUY NHẤT JSON object:
{
  "questions": [
    {
      "id": "p1",
      "type": "mcq" | "fill_blank",
      "difficulty": "easy" | "hard",
      "question": "Nội dung câu hỏi",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "Đáp án đúng"
    }
  ]
}`;

  const modeHint =
    mode === "mcq"
      ? "Tất cả 5 câu đều là trắc nghiệm (mcq)."
      : mode === "fill_blank"
      ? "Tất cả 5 câu đều là điền khuyết (fill_blank)."
      : "Kết hợp 3 câu trắc nghiệm (mcq) và 2 câu điền khuyết (fill_blank).";

  const prompt = `Học phần: ${courseTitle}
Nút kiến thức (Chương ${node.orderIndex}): ${node.title}
Tóm tắt: ${node.summary || ""}
Thuật ngữ trọng tâm: ${node.keyTerms || "[]"}
Yêu cầu định dạng: ${modeHint}`;

  const parsed = await generateJsonWithFallback<{
    questions: PracticeQuestion[];
  }>(sys, prompt);

  return (parsed.questions || []).map((q, idx) => ({
    ...q,
    id: q.id || `prac_${idx + 1}`,
    type: q.type === "fill_blank" ? "fill_blank" : "mcq",
    difficulty: q.difficulty === "hard" ? "hard" : "easy",
    options:
      q.type === "fill_blank"
        ? []
        : Array.isArray(q.options)
        ? q.options.slice(0, 4)
        : [],
  }));
}

export interface FeynmanEvaluation {
  score: number; // 0 - 10
  feedback: string;
  strengths: string[];
  missingPoints: string[];
}

export async function evaluateFeynmanExplanation(
  courseTitle: string,
  node: NodeContext,
  concept: string,
  userExplanation: string
): Promise<FeynmanEvaluation> {
  const sys = `Bạn là Giảng viên áp dụng phương pháp Feynman. Sinh viên vừa tự giải thích một khái niệm bằng ngôn ngữ của họ.
Hãy chấm điểm độ chính xác bản chất (thang 0 đến 10), chỉ ra điểm làm tốt, những ý còn thiếu hoặc hiểu sai bản chất, và đưa ra nhận xét khích lệ bằng tiếng Việt.
Trả về DUY NHẤT JSON object:
{
  "score": 8,
  "feedback": "Nhận xét tổng quan 2-3 câu",
  "strengths": ["Ý giải thích đúng 1", "Ý giải thích đúng 2"],
  "missingPoints": ["Ý còn thiếu hoặc cần làm rõ 1"]
}`;

  const prompt = `Học phần: ${courseTitle}
Nút kiến thức: ${node.title}
Tài liệu tham chiếu: ${node.summary || ""} | Thuật ngữ: ${node.keyTerms || "[]"}
Khái niệm yêu cầu giải thích: "${concept}"
Bài giải thích của sinh viên:
"${userExplanation}"`;

  const parsed = await generateJsonWithFallback<FeynmanEvaluation>(sys, prompt);
  return {
    score: Math.max(0, Math.min(10, Math.round(Number(parsed.score) || 0))),
    feedback: String(parsed.feedback || ""),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    missingPoints: Array.isArray(parsed.missingPoints)
      ? parsed.missingPoints
      : [],
  };
}

export interface TutorExplanation {
  explanation: string;
  sourceQuote: string;
}

export async function explainWrongAnswer(
  courseTitle: string,
  sourceSummary: string | null,
  node: NodeContext,
  question: string,
  userAnswer: string,
  correctAnswer: string
): Promise<TutorExplanation> {
  const sys = `Bạn là Gia sư AI theo ngữ cảnh (Contextual AI Tutor). Sinh viên vừa trả lời sai một câu hỏi.
Hãy:
1. Giải thích rõ ràng, súc tích vì sao đáp án của sinh viên sai và vì sao đáp án đúng mới chính xác.
2. Trích dẫn chính xác đoạn nội dung / thuật ngữ liên quan từ tài liệu gốc của môn học được cung cấp bên dưới.
Trả về DUY NHẤT JSON object:
{
  "explanation": "Giải thích chi tiết tại sao sai và cách hiểu đúng",
  "sourceQuote": "Trích dẫn nguyên văn hoặc sát nghĩa đoạn kiến thức liên quan trong tài liệu gốc"
}`;

  const prompt = `Học phần: ${courseTitle}
Tóm tắt tài liệu gốc: ${sourceSummary || ""}
Nút kiến thức: ${node.title}
Nội dung nút: ${node.summary || ""}
Thuật ngữ gốc: ${node.keyTerms || "[]"}

Câu hỏi: ${question}
Sinh viên trả lời: ${userAnswer || "(Bỏ trống)"}
Đáp án đúng: ${correctAnswer}`;

  return generateJsonWithFallback<TutorExplanation>(sys, prompt);
}
