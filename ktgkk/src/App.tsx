import React, { useEffect, useMemo, useState, useContext, createContext } from "react";
import { BrowserRouter, Routes, Route, NavLink, Link, useNavigate, useParams, Navigate } from "react-router-dom";

/**
 * React Blog Management — Single‑file demo
 * Requirements covered:
 * - Components: Navbar, PostList, PostCard, PostForm, PostDetail (5+ components)
 * - Routes: /, /create, /posts/:id, /posts/edit/:id
 * - Grid list (3 columns), filter, counters, delete confirm, validation rules, alerts, navigation
 * - Navbar visible on all pages with active highlighting via NavLink
 * - Sample posts preloaded and persisted with localStorage
 *
 * Styling uses Tailwind utility classes (works in most starter templates). If Tailwind isn't set up,
 * you can still run the app and tweak classes or add minimal CSS.
 */

// ---------- Utils ----------
const categories = ["Công nghệ", "Du lịch", "Ẩm thực", "Đời sống", "Khác"] as const;

function formatDate(d: string | number | Date) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function snippet(text: string, n = 100) {
  const s = text.replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}

// ---------- Data Types ----------
export type Category = typeof categories[number];
export type Post = {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  content: string;
  category: Category;
  createdAt: string; // ISO
};

// ---------- Initial Seed Data ----------
const seedPosts: Post[] = [
  {
    id: uid(),
    title: "Hiểu vite + React Router trong 10 phút",
    author: "Minh Nguyen",
    thumbnail: "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?q=80&w=800&auto=format&fit=crop",
    content:
      "Vite là công cụ build siêu nhanh cho frontend. Bài viết này tóm tắt cách khởi tạo dự án React, cấu hình alias, và tối ưu HMR…",
    category: "Công nghệ",
    createdAt: new Date().toISOString(),
  },
  {
    id: uid(),
    title: "3 ngày ở Đà Lạt: lịch trình nhẹ nhàng, nhiều ảnh đẹp",
    author: "Phuong Tran",
    thumbnail: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=800&auto=format&fit=crop",
    content:
      "Đà Lạt luôn đẹp theo cách rất riêng. Lịch trình 3 ngày 2 đêm dưới đây tập trung các điểm chill, quán cà phê, vườn hoa…",
    category: "Du lịch",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: uid(),
    title: "Phở bò: bí quyết nước dùng trong, ngọt và dậy mùi",
    author: "Chef Lan",
    thumbnail: "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop",
    content:
      "Nước dùng là linh hồn của phở. Công thức này giúp bạn ninh xương, nướng gia vị đúng cách để có tô phở tròn vị…",
    category: "Ẩm thực",
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: uid(),
    title: "Tối giản hoá góc làm việc: setup gọn mà vẫn đẹp",
    author: "Anh Tuan",
    thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?q=80&w=800&auto=format&fit=crop",
    content:
      "Một góc làm việc tối giản giúp tập trung và giảm stress. Bài viết gợi ý bố cục, ánh sáng và thiết bị cần thiết…",
    category: "Đời sống",
    createdAt: new Date(Date.now() - 86400000 * 9).toISOString(),
  },
  {
    id: uid(),
    title: "Làm blog cá nhân: từ ý tưởng tới triển khai trong weekend",
    author: "Bao Dang",
    thumbnail: "https://images.unsplash.com/photo-1483058712412-4245e9b90334?q=80&w=800&auto=format&fit=crop",
    content:
      "Một blog cá nhân là nơi lưu trữ ý tưởng. Bắt đầu với kiến trúc nội dung, chọn stack, thiết kế tối giản và SEO cơ bản…",
    category: "Công nghệ",
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
  },
  {
    id: uid(),
    title: "Một tách trà, một trang sách: thói quen nhỏ nuôi dưỡng bình an",
    author: "Mai Ha",
    thumbnail: "https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=800&auto=format&fit=crop",
    content:
      "Thói quen buổi sáng với trà và sách giúp khởi động ngày mới nhẹ nhàng. Gợi ý vài đầu sách dễ đọc và truyền cảm hứng…",
    category: "Đời sống",
    createdAt: new Date(Date.now() - 86400000 * 20).toISOString(),
  },
];

// ---------- Context (Store) ----------

interface BlogContextShape {
  posts: Post[];
  createPost: (p: Omit<Post, "id" | "createdAt">) => Post;
  updatePost: (id: string, changes: Partial<Omit<Post, "id" | "createdAt">>) => Post | null;
  deletePost: (id: string) => void;
  findById: (id: string) => Post | undefined;
}

const BlogContext = createContext<BlogContextShape | null>(null);

function useBlog() {
  const ctx = useContext(BlogContext);
  if (!ctx) throw new Error("useBlog must be used within BlogProvider");
  return ctx;
}

function BlogProvider({ children }: { children: React.ReactNode }) {
  const [posts, setPosts] = useLocalStorage<Post[]>("blog.posts", seedPosts);

  const api = useMemo<BlogContextShape>(() => ({
    posts,
    createPost: (p) => {
      const post: Post = { id: uid(), createdAt: new Date().toISOString(), ...p };
      setPosts([post, ...posts]);
      return post;
    },
    updatePost: (id, changes) => {
      let updated: Post | null = null;
      setPosts((prev) =>
        prev.map((it) => {
          if (it.id === id) {
            updated = { ...it, ...changes } as Post;
            return updated;
          }
          return it;
        })
      );
      return updated;
    },
    deletePost: (id) => {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    },
    findById: (id) => posts.find((p) => p.id === id),
  }), [posts, setPosts]);

  return <BlogContext.Provider value={api}>{children}</BlogContext.Provider>;
}

// ---------- Components ----------

function Navbar() {
  return (
    <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-2xl bg-black/90" />
          <span className="font-semibold">MyBlog</span>
        </Link>
        <nav className="ml-auto flex items-center gap-2 text-sm">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-xl hover:bg-black/5 ${isActive ? "bg-black text-white" : ""}`
            }
          >
            Trang chủ
          </NavLink>
          <NavLink
            to="/create"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-xl hover:bg-black/5 ${isActive ? "bg-black text-white" : "border border-black"}`
            }
          >
            Viết bài
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

function PostCard({ post, onDelete }: { post: Post; onDelete: (id: string) => void }) {
  const navigate = useNavigate();
  return (
    <div className="rounded-2xl overflow-hidden border shadow-sm flex flex-col">
      <img src={post.thumbnail} alt={post.title} className="h-40 w-full object-cover" />
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold leading-snug line-clamp-2 min-h-[3.5rem]">{post.title}</h3>
        <div className="mt-2 text-xs text-neutral-600 flex items-center gap-2">
          <span>{post.author}</span>
          <span>•</span>
          <span>{formatDate(post.createdAt)}</span>
          <span className="ml-auto px-2 py-0.5 rounded-full bg-neutral-100 border text-neutral-700">{post.category}</span>
        </div>
        <p className="mt-3 text-sm text-neutral-700 line-clamp-3">{snippet(post.content, 120)}</p>
        <div className="mt-auto pt-4 flex items-center gap-2">
          <button onClick={() => navigate(`/posts/${post.id}`)} className="px-3 py-1.5 rounded-xl border hover:bg-black hover:text-white">
            Đọc thêm
          </button>
          <button
            onClick={() => {
              if (confirm("Bạn có chắc muốn xóa bài viết này?")) onDelete(post.id);
            }}
            className="ml-auto px-3 py-1.5 rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white"
          >
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

function PostList() {
  const { posts, deletePost } = useBlog();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? posts.filter((p) => p.title.toLowerCase().includes(k)) : posts;
  }, [q, posts]);

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <h1 className="text-2xl font-bold">Bài viết ({filtered.length})</h1>
        <div className="sm:ml-auto flex gap-2 w-full sm:w-auto">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Lọc theo tiêu đề…"
            className="w-full sm:w-64 px-3 py-2 rounded-xl border"
          />
          <button onClick={() => navigate("/create")} className="px-4 py-2 rounded-xl bg-black text-white">
            Viết bài mới
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p) => (
          <PostCard key={p.id} post={p} onDelete={deletePost} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full text-center text-neutral-600 py-16 border rounded-2xl">
            Không có bài viết phù hợp.
          </div>
        )}
      </div>
    </main>
  );
}

function PostForm({ mode }: { mode: "create" | "edit" }) {
  const isCreate = mode === "create";
  const { id } = useParams();
  const navigate = useNavigate();
  const { createPost, updatePost, findById } = useBlog();

  const current = isCreate ? null : findById(id!);

  const [title, setTitle] = useState(current?.title ?? "");
  const [author, setAuthor] = useState(current?.author ?? "");
  const [thumbnail, setThumbnail] = useState(current?.thumbnail ?? "");
  const [content, setContent] = useState(current?.content ?? "");
  const [category, setCategory] = useState<Category>(current?.category ?? "Công nghệ");

  useEffect(() => {
    if (!isCreate && !current) {
      // If invalid id on edit, go home
      navigate("/", { replace: true });
    }
  }, [isCreate, current, navigate]);

  function validate() {
    const errors: string[] = [];
    if (!title || title.trim().length < 10) errors.push("Tiêu đề phải có ít nhất 10 ký tự.");
    if (!author || author.trim().length < 3) errors.push("Tác giả phải có ít nhất 3 ký tự.");
    if (!content || content.trim().length < 50) errors.push("Nội dung phải có ít nhất 50 ký tự.");
    return errors;
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (errs.length) {
      alert("Vui lòng sửa các lỗi:\n\n" + errs.map((e) => "• " + e).join("\n"));
      return;
    }

    if (isCreate) {
      createPost({ title: title.trim(), author: author.trim(), thumbnail: thumbnail.trim(), content: content.trim(), category });
      alert("Đăng bài thành công!");
      navigate("/");
    } else {
      updatePost(current!.id, { title: title.trim(), author: author.trim(), thumbnail: thumbnail.trim(), content: content.trim(), category });
      alert("Cập nhật thành công!");
      navigate(`/posts/${current!.id}`);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold">{isCreate ? "Tạo bài viết mới" : "Chỉnh sửa bài viết"}</h1>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Tiêu đề *</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl border"
            placeholder="Tối thiểu 10 ký tự"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Tác giả *</label>
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border"
              placeholder="Tối thiểu 3 ký tự"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Thể loại *</nlabel>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="mt-1 w-full px-3 py-2 rounded-xl border"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">URL ảnh thumbnail</label>
          <input
            value={thumbnail}
            onChange={(e) => setThumbnail(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl border"
            placeholder="https://…"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Nội dung *</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl border min-h-[12rem]"
            placeholder="Tối thiểu 50 ký tự"
          />
        </div>

        <div className="pt-2 flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-xl bg-black text-white">
            {isCreate ? "Đăng bài" : "Cập nhật"}
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded-xl border"
            onClick={() => (isCreate ? navigate("/") : navigate(`/posts/${current!.id}`))}
          >
            Hủy
          </button>
        </div>
      </form>
    </main>
  );
}

function PostDetail() {
  const { id } = useParams();
  const { findById, deletePost } = useBlog();
  const navigate = useNavigate();

  const post = findById(id!);
  if (!post) return <Navigate to="/" replace />;

  return (
    <main className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-start gap-3">
        <h1 className="text-2xl font-bold flex-1">{post.title}</h1>
        <span className="px-2 py-0.5 rounded-full bg-neutral-100 border text-neutral-700">{post.category}</span>
      </div>
      <div className="mt-2 text-sm text-neutral-600">{post.author} • {formatDate(post.createdAt)}</div>

      {post.thumbnail && (
        <img src={post.thumbnail} alt="thumbnail" className="mt-4 w-full rounded-2xl object-cover" />
      )}

      <article className="prose prose-neutral max-w-none mt-6 whitespace-pre-wrap">
        {post.content}
      </article>

      <div className="mt-8 flex gap-2">
        <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-xl border">Quay lại</button>
        <button onClick={() => navigate(`/posts/edit/${post.id}`)} className="px-4 py-2 rounded-xl border">Chỉnh sửa</button>
        <button
          onClick={() => {
            if (confirm("Bạn có chắc muốn xóa bài viết này?")) {
              deletePost(post.id);
              navigate("/");
            }
          }}
          className="ml-auto px-4 py-2 rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white"
        >
          Xóa bài viết
        </button>
      </div>
    </main>
  );
}

// ---------- App Root ----------
function RouterViews() {
  return (
    <Routes>
      <Route path="/" element={<PostList />} />
      <Route path="/posts" element={<PostList />} />
      <Route path="/create" element={<PostForm mode="create" />} />
      <Route path="/posts/create" element={<Navigate to="/create" replace />} />
      <Route path="/posts/:id" element={<PostDetail />} />
      <Route path="/posts/edit/:id" element={<PostForm mode="edit" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <BlogProvider>
        <div className="min-h-screen bg-white text-black">
          <Navbar />
          <RouterViews />
        </div>
      </BlogProvider>
    </BrowserRouter>
  );
}
