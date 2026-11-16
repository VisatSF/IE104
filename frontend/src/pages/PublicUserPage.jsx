import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, CalendarDays, Loader2 } from "lucide-react"
import { userAPI } from "@/services/api"
export default function PublicUserPage() {
  const { id } = useParams()
  const [state, setState] = useState({id: null})
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    userAPI.getPublicProfile(id).then(res => {
      if (active) setState({id, user: res.data.user})
    }).catch(err => {
      if (active) setState({id, error: err.response?.data?.message || "Không tải được hồ sơ. Vui lòng thử lại."})
    })
    return () => {active = false}
  }, [id, retry])
  const user = state.id === id ? state.user : null
  const error = state.id === id ? state.error : null
  return <section className="mx-auto max-w-2xl px-4 py-10">
    <Link to="/explore" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-regal-navy"><ArrowLeft className="size-4" />Khám phá</Link>
    {!user && !error ? <p role="status" className="flex items-center justify-center gap-2 py-16 text-regal-navy"><Loader2 className="size-5 animate-spin" />Đang tải hồ sơ…</p> : error ? <div role="alert" className="rounded-3xl bg-white p-8 text-center"><p>{error}</p><button className="mt-4 underline" onClick={() => {setState({id:null}); setRetry(n => n+1)}}>Thử lại</button></div> : <article className="overflow-hidden rounded-3xl border border-regal-navy/10 bg-white shadow-sm">
      <div className="h-28 bg-beige" />
      <div className="px-8 pb-8">
        {user.avatar ? <img src={user.avatar} alt={`Ảnh đại diện ${user.fullName || user.username}`} className="relative -mt-12 mb-4 size-24 rounded-full border-4 border-white object-cover" /> : <div className="relative -mt-12 mb-4 flex size-24 items-center justify-center rounded-full border-4 border-white bg-royal-gold text-3xl font-bold">{(user.fullName || user.username || "U")[0]}</div>}
        <h1 className="text-2xl font-extrabold text-regal-navy">{user.fullName || user.username}</h1>
        <p className="mt-1 text-sm text-regal-navy/50">@{user.username}</p>
        <p className="mt-6 whitespace-pre-wrap break-words leading-7 text-regal-navy/80">{user.bio || "Người dùng chưa thêm giới thiệu."}</p>
        {user.createdAt && <p className="mt-6 flex items-center gap-2 text-sm text-regal-navy/50"><CalendarDays className="size-4" />Tham gia {new Date(user.createdAt).toLocaleDateString("vi-VN", {month:"long",year:"numeric"})}</p>}
      </div>
    </article>}
  </section>
}
