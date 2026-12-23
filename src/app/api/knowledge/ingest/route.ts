import { NextRequest, NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";
import { prisma } from "@/lib/prisma";
import { analyzeKnowledgeSource, type IngestInput } from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let ingestInput: IngestInput;
    let sourceType = "text";
    let customTitle = "";
    let examDateStr = "";
    let targetLevel = 3;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      customTitle = String(formData.get("courseTitle") || "").trim();
      examDateStr = String(formData.get("examDate") || "").trim();
      targetLevel = Number(formData.get("targetLevel") || 3);

      if (!file) {
        return NextResponse.json(
          { error: "Vui lòng chọn file PDF hoặc TXT để tải lên." },
          { status: 400 }
        );
      }

      const fileName = file.name.toLowerCase();
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (fileName.endsWith(".pdf") || file.type === "application/pdf") {
        if (buffer.byteLength > 18 * 1024 * 1024) {
          return NextResponse.json(
            { error: "File PDF vượt quá giới hạn 18MB." },
            { status: 400 }
          );
        }
        sourceType = "pdf";
        ingestInput = {
          mode: "pdf",
          base64: buffer.toString("base64"),
          fileName: file.name,
          courseHint: customTitle || undefined,
        };
      } else if (
        fileName.endsWith(".txt") ||
        fileName.endsWith(".md") ||
        file.type.startsWith("text/")
      ) {
        const textContent = buffer.toString("utf-8").trim();
        if (textContent.length < 30) {
          return NextResponse.json(
            { error: "Nội dung file văn bản quá ngắn để phân tích." },
            { status: 400 }
          );
        }
        sourceType = "text";
        ingestInput = {
          mode: "text",
          content: textContent,
          courseHint: customTitle || undefined,
        };
      } else {
        return NextResponse.json(
          { error: "Chỉ hỗ trợ định dạng PDF, TXT hoặc Markdown (.md)." },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json();
      const mode = String(body.mode || "");
      customTitle = String(body.courseTitle || "").trim();
      examDateStr = String(body.examDate || "").trim();
      targetLevel = Number(body.targetLevel || 3);

      if (mode === "text") {
        const text = String(body.content || "").trim();
        if (text.length < 30) {
          return NextResponse.json(
            { error: "Vui lòng dán ít nhất 30 ký tự nội dung tài liệu." },
            { status: 400 }
          );
        }
        sourceType = "text";
        ingestInput = {
          mode: "text",
          content: text,
          courseHint: customTitle || undefined,
        };
      } else if (mode === "youtube") {
        const url = String(body.url || "").trim();
        if (!url) {
          return NextResponse.json(
            { error: "Vui lòng nhập đường dẫn YouTube hợp lệ." },
            { status: 400 }
          );
        }

        let transcriptText = "";
        try {
          const items = await YoutubeTranscript.fetchTranscript(url);
          transcriptText = items.map((item) => item.text).join(" ").trim();
        } catch {
          return NextResponse.json(
            {
              error:
                "Không thể lấy phụ đề (transcript) từ video YouTube này. Hãy kiểm tra video có bật phụ đề CC hoặc thử dán nội dung văn bản.",
            },
            { status: 400 }
          );
        }

        if (transcriptText.length < 30) {
          return NextResponse.json(
            { error: "Transcript của video quá ngắn hoặc trống." },
            { status: 400 }
          );
        }

        sourceType = "youtube";
        ingestInput = {
          mode: "youtube",
          url,
          transcript: transcriptText,
          courseHint: customTitle || undefined,
        };
      } else if (mode === "auto-research") {
        const topic = String(body.topic || "").trim();
        const keywords = String(body.keywords || "").trim();
        if (topic.length < 2) {
          return NextResponse.json(
            { error: "Vui lòng nhập tên học phần hoặc chủ đề cần tìm kiếm." },
            { status: 400 }
          );
        }
        sourceType = "auto-research";
        ingestInput = {
          mode: "auto-research",
          topic,
          keywords: keywords || undefined,
        };
      } else {
        return NextResponse.json(
          { error: "Chế độ nhập liệu không hợp lệ." },
          { status: 400 }
        );
      }
    }

    const { data, groundingSources } = await analyzeKnowledgeSource(ingestInput);

    const parsedExamDate = examDateStr ? new Date(examDateStr) : null;
    const validExamDate =
      parsedExamDate && !Number.isNaN(parsedExamDate.getTime())
        ? parsedExamDate
        : null;

    const createdCourse = await prisma.course.create({
      data: {
        title: customTitle || data.title,
        code: data.code,
        description: data.description,
        sourceType,
        sourceSummary: data.sourceSummary,
        examDate: validExamDate,
        targetLevel: Math.min(4, Math.max(1, targetLevel || 3)),
        nodes: {
          create: data.nodes.map((node, index) => ({
            orderIndex: node.orderIndex || index + 1,
            title: node.title,
            summary: node.summary,
            keyTerms: JSON.stringify(node.keyTerms || []),
            masteryScore: 0,
            level: 0,
            isDecayed: false,
          })),
        },
      },
      include: {
        nodes: {
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    return NextResponse.json(
      {
        course: createdCourse,
        groundingSources,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Knowledge ingest error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Đã xảy ra lỗi khi phân tích tài liệu bằng Gemini AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
