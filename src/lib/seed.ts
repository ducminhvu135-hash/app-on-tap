import { prisma } from "./prisma";

export async function ensureSeedData() {
  const existingCourses = await prisma.course.count();
  if (existingCourses > 0) return;

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  await prisma.userStats.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      streakDays: 7,
      lastStudyDate: now,
      totalXp: 1420,
    },
  });

  await prisma.course.create({
    data: {
      title: "Cấu trúc Dữ liệu & Giải thuật",
      code: "IT3011",
      description:
        "Nền tảng về độ phức tạp thuật toán, danh sách liên kết, cây nhị phân, đồ thị và quy hoạch động.",
      sourceType: "pdf",
      sourceSummary:
        "Giáo trình tổng hợp 6 chương trọng tâm từ cơ bản đến nâng cao, tập trung vào phân tích Big-O và thiết kế thuật toán tối ưu.",
      examDate: daysFromNow(14),
      targetLevel: 3,
      nodes: {
        create: [
          {
            orderIndex: 1,
            title: "Phân tích độ phức tạp (Big-O)",
            summary:
              "Đánh giá thời gian chạy và bộ nhớ của thuật toán theo kích thước đầu vào n bằng ký hiệu tiệm cận O, Ω, Θ.",
            keyTerms: JSON.stringify([
              { term: "O(1)", definition: "Độ phức tạp hằng số, không phụ thuộc kích thước dữ liệu." },
              { term: "O(n log n)", definition: "Độ phức tạp chuẩn của các thuật toán sắp xếp hiệu quả như Merge Sort, Quick Sort." },
            ]),
            masteryScore: 92,
            level: 4,
            lastReviewedAt: daysAgo(1),
            isDecayed: false,
          },
          {
            orderIndex: 2,
            title: "Mảng & Danh sách liên kết",
            summary:
              "So sánh truy cập ngẫu nhiên O(1) của mảng với khả năng chèn/xóa linh hoạt O(1) của Linked List.",
            keyTerms: JSON.stringify([
              { term: "Doubly Linked List", definition: "Danh sách liên kết đôi có con trỏ prev và next." },
              { term: "Cache Locality", definition: "Ưu thế bộ nhớ liên tiếp của mảng giúp CPU truy xuất nhanh hơn." },
            ]),
            masteryScore: 80,
            level: 3,
            lastReviewedAt: daysAgo(9),
            isDecayed: true, // Rỉ sét từ Level 4 xuống 80đ do >7 ngày chưa ôn
          },
          {
            orderIndex: 3,
            title: "Ngăn xếp (Stack) & Hàng đợi (Queue)",
            summary:
              "Cấu trúc dữ liệu LIFO và FIFO cùng ứng dụng trong duyệt biểu thức, BFS và quản lý call stack.",
            keyTerms: JSON.stringify([
              { term: "LIFO", definition: "Last In, First Out — vào sau ra trước (Stack)." },
              { term: "Monotonic Stack", definition: "Ngăn xếp đơn điệu dùng giải bài toán phần tử lớn hơn kế tiếp." },
            ]),
            masteryScore: 72,
            level: 3,
            lastReviewedAt: daysAgo(2),
            isDecayed: false,
          },
          {
            orderIndex: 4,
            title: "Cây nhị phân & Cây tìm kiếm (BST / AVL)",
            summary:
              "Cấu trúc phân cấp, các phép duyệt Preorder/Inorder/Postorder và kỹ thuật cân bằng cây AVL.",
            keyTerms: JSON.stringify([
              { term: "Balance Factor", definition: "Hiệu chiều cao giữa cây con trái và cây con phải (chỉ nhận -1, 0, 1 ở AVL)." },
              { term: "Inorder Traversal", definition: "Duyệt trái - gốc - phải, cho ra dãy tăng dần trên BST." },
            ]),
            masteryScore: 45,
            level: 2,
            lastReviewedAt: daysAgo(3),
            isDecayed: false,
          },
          {
            orderIndex: 5,
            title: "Đồ thị & Thuật toán đường đi ngắn nhất",
            summary:
              "Biểu diễn đồ thị (Ma trận kề, Danh sách kề), duyệt DFS/BFS, Dijkstra và Bellman-Ford.",
            keyTerms: JSON.stringify([
              { term: "Dijkstra", definition: "Tìm đường đi ngắn nhất từ một đỉnh với trọng số không âm." },
              { term: "Topological Sort", definition: "Sắp xếp thứ tự tuyến tính trên đồ thị có hướng không chu trình (DAG)." },
            ]),
            masteryScore: 18,
            level: 1,
            lastReviewedAt: daysAgo(4),
            isDecayed: false,
          },
          {
            orderIndex: 6,
            title: "Quy hoạch động (Dynamic Programming)",
            summary:
              "Chia bài toán thành các bài toán con gối nhau, lưu kết quả bằng Memoization hoặc Tabulation.",
            keyTerms: JSON.stringify([
              { term: "Optimal Substructure", definition: "Cấu trúc con tối ưu — lời giải lớn ghép từ lời giải tối ưu của bài toán con." },
              { term: "Knapsack 0/1", definition: "Bài toán cái túi kinh điển minh họa bảng phương án 2 chiều." },
            ]),
            masteryScore: 0,
            level: 0,
            lastReviewedAt: null,
            isDecayed: false,
          },
        ],
      },
    },
  });

  await prisma.course.create({
    data: {
      title: "Trí tuệ Nhân tạo & Học máy",
      code: "AI4020",
      description:
        "Tìm kiếm Heuristic, Logic vị từ, Hồi quy tuyến tính, Mạng nơ-ron và Đánh giá mô hình.",
      sourceType: "auto-research",
      sourceSummary:
        "Tổng hợp kiến thức chuẩn đại học về AI cổ điển và Machine Learning hiện đại.",
      examDate: daysFromNow(21),
      targetLevel: 3,
      nodes: {
        create: [
          {
            orderIndex: 1,
            title: "Tìm kiếm không gian trạng thái & A*",
            summary:
              "So sánh BFS/DFS với Greedy Best-First và thuật toán A* dùng hàm đánh giá f(n) = g(n) + h(n).",
            keyTerms: JSON.stringify([
              { term: "Admissible Heuristic", definition: "Hàm ước lượng không bao giờ đánh giá quá chi phí thực tế tới đích." },
            ]),
            masteryScore: 88,
            level: 4,
            lastReviewedAt: daysAgo(2),
            isDecayed: false,
          },
          {
            orderIndex: 2,
            title: "Hồi quy & Gradient Descent",
            summary:
              "Hàm mất mát MSE, tối ưu hóa tham số bằng đạo hàm riêng và điều chỉnh Learning Rate.",
            keyTerms: JSON.stringify([
              { term: "Overfitting", definition: "Mô hình học quá kỹ nhiễu trên tập train, kém tổng quát trên tập test." },
            ]),
            masteryScore: 52,
            level: 2,
            lastReviewedAt: daysAgo(1),
            isDecayed: false,
          },
          {
            orderIndex: 3,
            title: "Mạng Nơ-ron & Backpropagation",
            summary:
              "Cấu trúc Perceptron đa lớp, hàm kích hoạt ReLU/Sigmoid và lan truyền ngược sai số.",
            keyTerms: JSON.stringify([
              { term: "Chain Rule", definition: "Quy tắc đạo hàm hàm hợp là nền tảng của Backpropagation." },
            ]),
            masteryScore: 20,
            level: 1,
            lastReviewedAt: daysAgo(5),
            isDecayed: false,
          },
          {
            orderIndex: 4,
            title: "Đánh giá mô hình (Precision, Recall, F1)",
            summary:
              "Ma trận nhầm lẫn (Confusion Matrix), ROC-AUC và kỹ thuật K-Fold Cross Validation.",
            keyTerms: JSON.stringify([
              { term: "F1-Score", definition: "Trung bình điều hòa giữa Precision và Recall." },
            ]),
            masteryScore: 0,
            level: 0,
            lastReviewedAt: null,
            isDecayed: false,
          },
        ],
      },
    },
  });
}
