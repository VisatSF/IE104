import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, CalendarDays, Loader2 } from "lucide-react"
import { userAPI } from "@/services/api"

export default function PublicUserPage() {
  // Lấy ID hồ sơ công khai từ URL.
  const { id } = useParams()

  // Lưu dữ liệu tải về và số lần người dùng yêu cầu thử lại.
  const [state, setState] = useState({ id: null })
  const [retry, setRetry] = useState(0)

  // Chỉ hiển thị dữ liệu khớp với hồ sơ hiện tại trên URL.
  const user = state.id === id ? state.user : null
  const error = state.id === id ? state.error : null

  // Xóa lỗi hiện tại và chạy lại yêu cầu tải hồ sơ.
  const handleRetry = () => {
    setState({ id: null })
    setRetry((currentRetry) => currentRetry + 1)
  }

  // Tải hồ sơ công khai và bỏ qua kết quả nếu component đã rời trang.
  useEffect(() => {
    let active = true

    userAPI.getPublicProfile(id)
      .then((res) => {
        if (active) setState({ id, user: res.data.user })
      })
      .catch((err) => {
        if (active) {
          setState({
            id,
            error: err.response?.data?.message || "Không tải được hồ sơ. Vui lòng thử lại.",
          })
        }
      })

    return () => {
      active = false
    }
  }, [id, retry])

  return (
    <section className="max-w-2xl mx-auto px-4 py-10">
      <Link
        to="/explore"
        className="inline-flex items-center gap-2 mb-6 font-semibold text-sm text-regal-navy"
      >
        <ArrowLeft className="size-4" />
        Khám phá
      </Link>

      {!user && !error ? (
        <p
          role="status"
          className="flex items-center justify-center gap-2 py-16 text-regal-navy"
        >
          <Loader2 className="size-5 animate-spin" />
          Đang tải hồ sơ…
        </p>
      ) : error ? (
        <div
          role="alert"
          className="text-center p-8 bg-white rounded-3xl"
        >
          <p>{error}</p>
          <button
            type="button"
            className="mt-4 underline"
            onClick={handleRetry}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <article className="bg-white border border-regal-navy/10 rounded-3xl shadow-sm overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-regal-navy via-regal-navy/90 to-tomato/80" />
          <div className="px-8 pb-8">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={`Ảnh đại diện ${user.fullName || user.username}`}
                className="relative size-24 mb-4 -mt-12 border-4 border-white rounded-full object-cover"
              />
            ) : (
              <div className="relative flex items-center justify-center size-24 mb-4 -mt-12 font-bold text-3xl
   bg-royal-gold border-4 border-white rounded-full">
                {(user.fullName || user.username || "U")[0]}
              </div>
            )}
            <h1 className="font-extrabold text-2xl text-regal-navy break-words [overflow-wrap:anywhere]">
              {user.fullName || user.username}
            </h1>
            <p className="mt-1 text-sm text-regal-navy/50">@{user.username}</p>
            <p className="mt-6 leading-7 text-regal-navy/80 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {user.bio || "Người dùng chưa thêm giới thiệu."}
            </p>
            {user.createdAt && (
              <p className="flex items-center gap-2 mt-6 text-sm text-regal-navy/50">
                <CalendarDays className="size-4" />
                Tham gia {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            )}
          </div>
        </article>
      )}
    </section>
  )
}
