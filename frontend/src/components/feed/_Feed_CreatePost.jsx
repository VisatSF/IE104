import { ImagePlus, Send, X, ChevronUp, Loader2, Star } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import RestaurantTagPicker from "./RestaurantTagPicker"
export default function CreatePost({ onCreate, fixedRestaurant = null, initiallyExpanded = false, expandSignal = 0, onCollapse }) {
  const { user, isAuthenticated, openLoginModal } = useAuth()
  const [expanded, setExpanded] = useState(initiallyExpanded)
  useEffect(() => { if (expandSignal > 0) setExpanded(true) }, [expandSignal])
  const textInput = useRef(null)
  const fileInput = useRef(null)
  const compactInput = useRef(null)
  useEffect(() => { if (expanded) textInput.current?.focus() }, [expanded])
  const openComposer = (withImages = false) => {
    if (!isAuthenticated) return openLoginModal()
    setExpanded(true)
    if (withImages) fileInput.current?.click()
  }
  const collapse = () => { setExpanded(false); if (onCollapse) onCollapse(); else requestAnimationFrame(() => compactInput.current?.focus()) }
  const [content, setContent] = useState("")
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [restaurant, setRestaurant] = useState(null)
  const [rating, setRating] = useState(5)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const urls = files.map(file => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [files])
  const selectFiles = event => {
    const selected = Array.from(event.target.files || [])
    event.target.value = ""
    if (files.length + selected.length > 10) return setError("Mỗi review tối đa 10 ảnh.")
    if (selected.some(file => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024)) return setError("Chỉ chọn hình ảnh, tối đa 10 MB mỗi ảnh.")
    setFiles(current => [...current, ...selected]); setError("")
  }
  const submit = async event => {
    event.preventDefault()
    if (!isAuthenticated) return openLoginModal()
    if (busy || !content.trim()) return
    setBusy(true); setError("")
    try {
      await onCreate({content: content.trim(), files, restaurantId: fixedRestaurant?._id || restaurant?._id, rating})
      setContent(""); setFiles([]); setRestaurant(null); setRating(5); collapse()
    } catch (err) { setError(err.response?.data?.message || "Không đăng được review. Hãy thử lại.") }
    finally { setBusy(false) }
  }
  const avatar = user?.avatar
    ? <img src={user.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover ring-2 ring-white" />
    : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-royal-gold text-sm font-extrabold text-regal-navy">{(user?.fullName || user?.username || "B").charAt(0).toUpperCase()}</span>

  return <form onSubmit={submit} className="rounded-3xl border border-regal-navy/5 bg-white p-3 shadow-sm sm:p-4">
    <input ref={fileInput} disabled={busy} aria-label="Chọn tối đa 10 ảnh" type="file" accept="image/*" multiple onChange={selectFiles} className="hidden" />
    {!expanded ? <div className="flex items-center gap-2 sm:gap-3">
      {avatar}
      <button ref={compactInput} type="button" onClick={() => openComposer()} aria-expanded={false} className="min-w-0 flex-1 truncate rounded-xl bg-beige/50 px-4 py-3 text-left text-sm font-medium text-regal-navy/45 transition-colors hover:bg-beige/80 focus-visible:outline-2 focus-visible:outline-tomato">
        {content || (isAuthenticated ? "Hôm nay bạn ăn gì? Chia sẻ cùng YumPath…" : "Đăng nhập để chia sẻ trải nghiệm quán ngon…")}
      </button>
      <button type="button" aria-label="Thêm ảnh vào review" onClick={() => openComposer(true)} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-beige/60 text-regal-navy transition-colors hover:bg-royal-gold"><ImagePlus className="size-5" /></button>
      <button type="button" aria-label="Bắt đầu đăng review" onClick={() => openComposer()} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-beige/60 text-regal-navy transition-colors hover:bg-royal-gold"><Send className="size-4" /></button>
    </div> : <fieldset disabled={busy} className="min-w-0">
      <div className="mb-4 flex items-center gap-3">
        {avatar}
        <div className="flex-1"><p className="text-sm font-bold text-regal-navy">{user?.fullName || user?.username || "Bạn"}</p><p className="mt-0.5 text-xs text-regal-navy/45">Chia sẻ một trải nghiệm ngon</p></div>
        <button type="button" onClick={collapse} aria-label="Thu gọn, giữ bản nháp" title="Thu gọn, giữ bản nháp" className="flex size-8 items-center justify-center rounded-full text-regal-navy/50 hover:bg-beige"><ChevronUp className="size-5" /></button>
      </div>
      <textarea ref={textInput} aria-label="Nội dung review" required rows={3} maxLength={10000} value={content} onChange={e => setContent(e.target.value)} placeholder="Quán có gì khiến bạn muốn quay lại?" className="w-full resize-y rounded-2xl border border-transparent bg-beige/40 p-4 text-sm leading-6 text-regal-navy outline-none placeholder:text-regal-navy/40 focus:border-regal-navy/15 focus:bg-beige/60" />
      <div className="mt-3 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2">
        {fixedRestaurant ? <div className="min-w-0 rounded-xl bg-beige/50 px-3 py-3 text-sm font-semibold text-regal-navy" title={fixedRestaurant.name}>{fixedRestaurant.name}</div> : <RestaurantTagPicker value={restaurant} onChange={setRestaurant} disabled={busy} />}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-regal-navy/5 bg-beige/40 px-3 py-2.5">
          <span className="text-sm font-medium text-regal-navy/65">Đánh giá</span>
          <div className="flex items-center gap-2">
            <div role="radiogroup" aria-label="Đánh giá quán từ 1 đến 5 sao" className="flex items-center gap-0.5">
              {[1,2,3,4,5].map(n => <label key={n} className="relative cursor-pointer rounded-lg">
                <input type="radio" name="review-rating" value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} sao`} className="peer sr-only" />
                <span className={`flex size-8 items-center justify-center rounded-lg transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-regal-navy peer-disabled:cursor-not-allowed hover:bg-amber-100 ${n <= rating ? "text-amber-500" : "text-regal-navy/20"}`}>
                  <Star aria-hidden="true" className="size-6" strokeWidth={1.7} fill={n <= rating ? "currentColor" : "none"} />
                </span>
              </label>)}
            </div>
            <span className="min-w-7 text-xs font-semibold tabular-nums text-regal-navy/65" aria-live="polite">{rating}/5</span>
          </div>
        </div>
      </div>
      {previews.length > 0 && <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">{previews.map((url, index) => <div className="relative" key={url}><img src={url} alt={`Ảnh ${index+1}`} className="aspect-square w-full rounded-xl object-cover" /><button type="button" aria-label={`Xóa ảnh ${index+1}`} className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-white/95 text-regal-navy shadow hover:bg-tomato hover:text-white" onClick={() => setFiles(current => current.filter((_, i) => i !== index))}><X className="size-3.5" /></button></div>)}</div>}
      {error && <p role="alert" className="mt-3 text-sm text-tomato">{error}</p>}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-regal-navy/5 pt-4">
        <button type="button" onClick={() => fileInput.current?.click()} disabled={files.length >= 10} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-regal-navy transition-colors hover:bg-beige disabled:opacity-40"><ImagePlus className="size-5 text-tomato" /><span>Thêm ảnh</span><span className="text-xs font-normal text-regal-navy/40">{files.length}/10</span></button>
        <button type="submit" disabled={busy || !content.trim()} className="inline-flex items-center gap-2 rounded-xl bg-regal-navy px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-tomato disabled:cursor-not-allowed disabled:bg-regal-navy/30">{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{busy ? "Đang đăng…" : "Đăng review"}</button>
      </div>
    </fieldset>}
  </form>
}
