# ĐẶC TẢ DỰ ÁN: NỀN TẢNG HỌC TẬP & ÔN TẬP CÁ NHÂN HÓA TOÀN DIỆN (AI-POWERED ADAPTIVE LEARNING)

## 1. Mục tiêu & Công nghệ (Tech Stack)

Xây dựng một Web App giúp sinh viên tự học, ôn thi và đánh giá năng lực với độ cá nhân hóa cao nhất.

* **Framework:** Next.js 14+ (App Router), TypeScript, Tailwind CSS.
* **UI & Biểu đồ:** Shadcn/UI (hoặc Tailwind thuần thiết kế hiện đại, tối giản), Lucide React (icons), Recharts (biểu đồ tiến độ).
* **Database & Lưu trữ:** Prisma + SQLite (để chạy local mượt mà, lưu trữ bền vững toàn bộ tiến độ, lịch sử làm bài và thẻ ghi nhớ mà không cần cấu hình server phức tạp).
* **AI Engine:** Google Gemini API (`@google/generative-ai`), bật kèm Google Search Grounding cho tính năng tìm kiếm tài liệu tự động.

---

## 2. Chi tiết 5 Module Tính Năng Cốt Lõi

### Module 1: AI Knowledge Engine ("Tiêu hóa" & Săn tìm tài liệu)

* **Nhập đa định dạng:** Cho phép tải lên file PDF, TXT, dán văn bản thô, hoặc nhập link YouTube (lấy transcript).
* **Tự động bóc tách & Tóm tắt:** AI tự động phân tích tài liệu thành: Tóm tắt cốt lõi, Danh sách thuật ngữ/công thức quan trọng, và chia nhỏ toàn bộ môn học thành các Nút kiến thức (Knowledge Nodes / Các chương).
* **Tự động săn tìm tài liệu (Auto-Research):** Khi người dùng chỉ nhập tên học phần/từ khóa, AI sử dụng Google Search Grounding để tìm kiếm kiến thức chuẩn xác trên mạng, tổng hợp thành giáo trình rút gọn và tạo các Nút kiến thức tương ứng.

### Module 2: Định vị Năng lực & Hệ thống Level (Skill Tree & Gamification)

* **Bài test định vị đầu vào (Diagnostic Placement Test):** Khi khởi tạo môn học, AI sinh 10–15 câu hỏi trải đều từ Nhận biết -> Thông hiểu -> Vận dụng để xếp hạng điểm xuất phát cho từng Nút kiến thức (bỏ qua phần đã giỏi, đánh dấu đỏ phần bị hổng).
* **Thang đo Mastery Score (0–100đ) & 5 Level từng phần:**
  * Level 0 (Xám - Chưa học): 0đ.
  * Level 1 (Đỏ - Mới làm quen): 1–29đ.
  * Level 2 (Cam - Đang rèn luyện): 30–59đ.
  * Level 3 (Xanh lá - Vững vàng): 60–84đ.
  * Level 4 (Vàng kim - Master): 85–100đ.
  * **Logic tính điểm:** Đúng câu dễ +5đ, đúng câu khó/tự luận +15đ, trả lời sai -10đ.
  * **Hiệu ứng Rỉ sét (Knowledge Decay):** Nếu một Nút đạt Level 4 nhưng quá 7 ngày không ôn lại, điểm tự động giảm nhẹ về 80đ (chuyển sang màu xanh) để nhắc người dùng ôn tập giữ phong độ.
* **Chuỗi ngày học (Streak) & Bảng xếp hạng nhóm:** Đếm số ngày học liên tục và cho phép xuất/nhập mã bộ đề để chia sẻ với bạn bè.

### Module 3: Thuật toán Ghi nhớ & Gia sư Cá nhân hóa (Adaptive Learning)

* **Lặp lại ngắt quãng (Spaced Repetition - Thuật toán SM-2):** Tự động lưu các câu người dùng làm sai hoặc trả lời chậm. Lên lịch nhắc lại câu hỏi đó sau: 10 phút -> 1 ngày -> 3 ngày -> 7 ngày -> 14 ngày tùy theo mức độ ghi nhớ.
* **Chế độ Gợi nhớ chủ động & Feynman (Feynman Mode):** Đưa ra một khái niệm, yêu cầu sinh viên tự gõ lại giải thích bằng ngôn ngữ của mình. AI chấm điểm độ chính xác (thang 10) và chỉ ra những ý giải thích còn thiếu hoặc sai bản chất.
* **Gia sư AI theo ngữ cảnh (Contextual AI Tutor):** Khi làm sai bất kỳ câu hỏi nào, AI giải thích tại sao sai và trích dẫn chính xác đoạn nội dung liên quan trong tài liệu gốc của người dùng.

### Module 4: Phòng thi Giả lập & Lộ trình Ngược (Exam & Planner)

* **Lộ trình học tập ngược (Reverse Study Planner):** Người dùng nhập Ngày thi và Mục tiêu (VD: Tất cả các Nút đạt Level 3+). Hệ thống tự chia nhỏ thành Nhiệm vụ mỗi ngày (Daily Quests), ưu tiên đẩy các Nút màu đỏ/cam lên học trước. Tự động tính lại lịch nếu người dùng nghỉ học 1 ngày.
* **Phòng thi giả lập (Exam Simulator):** Tạo đề thi tổng hợp có đồng hồ đếm ngược (VD: 45 phút - 40 câu), cảnh báo nếu chuyển tab trình duyệt, chấm điểm và phân tích phổ điểm chi tiết sau khi nộp bài.

### Module 5: Hỗ trợ Thực chiến & Phản biện (Project & Viva Prep)

* **Phòng vấn giả lập bảo vệ đồ án/tiểu luận:** Người dùng dán tóm tắt đề tài đồ án/tiểu luận. AI đóng vai giảng viên phản biện khó tính, đặt từng câu hỏi "xoáy" vào lỗ hổng của đề tài và đánh giá câu trả lời của sinh viên.

---

## 3. Lộ trình triển khai cho AI Agent (Bắt buộc làm tuần tự)

Agent phải thực hiện từng giai đoạn, test chạy không lỗi rồi mới báo cáo để chuyển sang giai đoạn tiếp theo:

* **Giai đoạn 1 (Nền tảng & Giao diện):** Khởi tạo Next.js + Prisma + SQLite. Xây dựng Layout chính (Sidebar điều hướng 5 Module) và màn hình Dashboard + Cây kỹ năng (Skill Tree) với dữ liệu mẫu trực quan.
* **Giai đoạn 2 (Lõi AI & Nhập liệu):** Tích hợp Gemini API (`GEMINI_API_KEY`). Làm hoàn chỉnh Module 1 (Tải PDF/Text/Link + Tự tìm tài liệu qua Google Search Grounding -> Tóm tắt -> Chia Nút kiến thức).
* **Giai đoạn 3 (Luyện tập & Thuật toán Level):** Làm hoàn chỉnh Module 2 & 3 (Bài test định vị, hệ thống trắc nghiệm/điền khuyết/Feynman Mode, AI Tutor giải thích lỗi sai, logic cộng/trừ Mastery Score, hiệu ứng rỉ sét và thuật toán SM-2).
* **Giai đoạn 4 (Thực chiến & Hoàn thiện):** Làm hoàn chỉnh Module 4 & 5 (Lộ trình học ngược Daily Quests, Phòng thi giả lập có đếm ngược, và Phòng vấn giả lập đồ án). Tối ưu UI/UX và kiểm thử toàn bộ luồng.
