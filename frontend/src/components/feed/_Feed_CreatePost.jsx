import { ImagePlus, MapPin, Send, X, ChevronUp, Loader2, Star } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import RestaurantTagPicker from "./RestaurantTagPicker"

export default function CreatePost({ onCreate, fixedRestaurant = null, initiallyExpanded = false, expandSignal = 0, onCollapse }) {
  const { user, isAuthenticated, openLoginModal } = useAuth()

  const textInput = useRef(null)
  const fileInput = useRef(null)
  const compactInput = useRef(null)

  const [expanded, setExpanded] = useState(initiallyExpanded)
  const [content, setContent] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [restaurant, setRestaurant] = useState(null)
  const [rating, setRating] = useState(5)

  const avatar = user?.avatar
    ? (
      <img
        src={user.avatar}
        alt=""
        className="size-10 ring-2 ring-white rounded-full shrink-0 object-cover"
      />
    )
    : (
      <span
        className="flex items-center justify-center size-10 font-extrabold text-sm
          text-regal-navy bg-royal-gold rounded-full shrink-0"
      >
        {(user?.fullName || user?.username || "B").charAt(0).toUpperCase()}
      </span>
    )

  // Mở trình soạn thảo sau khi xác thực và chuyển thẳng tới chọn ảnh nếu được yêu cầu.
  const openComposer = (withImages = false) => {
    if (!isAuthenticated) return openLoginModal()
    setExpanded(true)
    if (withImages) fileInput.current?.click()
  }

  // Thu gọn bản nháp và trả focus về nút mở, trừ khi component cha xử lý việc đóng.
  const collapse = () => {
    setExpanded(false)
    if (onCollapse) onCollapse()
    else requestAnimationFrame(() => compactInput.current?.focus())
  }

  // Kiểm tra định dạng và giới hạn ảnh trước khi thêm chúng vào bản nháp.
  const selectFiles = (event) => {
    const selected = Array.from(event.target.files || [])
    event.target.value = ""

    if (files.length + selected.length > 10) {
      setError("Mỗi review tối đa 10 ảnh.")
      return
    }

    if (selected.some(file => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024)) {
      setError("Chỉ chọn hình ảnh, tối đa 10 MB mỗi ảnh.")
      return
    }

    setFiles(current => [...current, ...selected])
    setError("")
  }

  // Gửi review, xóa bản nháp khi thành công và giữ nội dung nếu gửi thất bại.
  const submit = async event => {
    event.preventDefault()
    if (!isAuthenticated) return openLoginModal()
    if (busy || !content.trim()) return

    setBusy(true)
    setError("")
    try {
      await onCreate({
        content: content.trim(),
        files,
        restaurantId: fixedRestaurant?._id || restaurant?._id,
        rating,
      })
      setContent("")
      setFiles([])
      setRestaurant(null)
      setRating(5)
      collapse()
    } catch (err) {
      setError(err.response?.data?.message || "Không đăng được review. Hãy thử lại.")
    } finally {
      setBusy(false)
    }
  }

  // Đồng bộ tín hiệu từ component cha để mở trình soạn thảo.
  useEffect(() => {
    if (expandSignal > 0) setExpanded(true)
  }, [expandSignal])

  // Đưa con trỏ vào ô nội dung mỗi khi trình soạn thảo được mở.
  useEffect(() => {
    if (expanded) textInput.current?.focus()
  }, [expanded])

  // Tạo URL tạm cho ảnh xem trước và thu hồi URL cũ khi danh sách ảnh thay đổi.
  useEffect(() => {
    const urls = files.map(file => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [files])

  return (
    <form
      onSubmit={submit}
      className="p-5 sm:p-6 bg-white/95 border border-regal-navy/10 rounded-3xl shadow-lg shadow-regal-navy/5"
    >
      <input
        ref={fileInput}
        disabled={busy}
        aria-label="Chọn tối đa 10 ảnh"
        type="file"
        accept="image/*"
        multiple
        onChange={selectFiles}
        className="hidden"
      />
      {!expanded ? (
        <div className="flex items-center gap-2 sm:gap-3">
          {avatar}
          <button
            ref={compactInput}
            type="button"
            onClick={() => openComposer()}
            aria-expanded={false}
            className="min-w-0 flex-1 px-4 py-3 font-medium text-sm text-left
              text-regal-navy/45 bg-beige/50 rounded-xl cursor-pointer
              hover:bg-beige/80 focus-visible:outline-2 focus-visible:outline-tomato"
          >
            {content || (isAuthenticated ? "Hôm nay bạn ăn gì? Chia sẻ cùng YumPath…" : "Đăng nhập để chia sẻ trải nghiệm quán ngon…")}
          </button>
          <button
            type="button"
            aria-label="Thêm ảnh vào review"
            onClick={() => openComposer(true)}
            className="flex items-center justify-center size-10 text-regal-navy
              bg-beige/60 rounded-full shrink-0 cursor-pointer hover:bg-royal-gold"
          >
            <ImagePlus
              className="size-5"
            />
          </button>
          <button
            type="button"
            aria-label="Bắt đầu đăng review"
            onClick={() => openComposer()}
            className="flex items-center justify-center size-10 text-regal-navy
              bg-beige/60 rounded-full shrink-0 cursor-pointer hover:bg-royal-gold"
          >
            <Send
              className="size-4"
            />
          </button>
        </div>
      ) : (
        <fieldset
          disabled={busy}
          className="min-w-0"
        >
          <div className="mb-4 flex items-center gap-3">
            {avatar}
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-regal-navy break-words [overflow-wrap:anywhere]">
                {user?.fullName || user?.username || "Bạn"}
              </p>
              <p className="mt-0.5 text-xs text-regal-navy/45">
                Chia sẻ một trải nghiệm ngon
              </p>
            </div>
            <button
              type="button"
              onClick={collapse}
              aria-label="Thu gọn, giữ bản nháp"
              title="Thu gọn, giữ bản nháp"
              className="flex items-center justify-center size-8 text-regal-navy/50
                rounded-full hover:bg-beige"
            >
              <ChevronUp
                className="size-5"
              />
            </button>
          </div>
          <textarea
            ref={textInput}
            aria-label="Nội dung review"
            required
            rows={4}
            maxLength={10000}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Quán có gì khiến bạn muốn quay lại?"
            className="w-full min-h-[108px] p-4 font-normal text-sm leading-6 text-regal-navy
              bg-beige/35 border border-regal-navy/10 outline-none rounded-2xl
              resize-y transition-colors placeholder:text-regal-navy/40
              focus:border-tomato/50 focus:bg-beige/55"
          />
          <div className="mt-3.5 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2">
            {fixedRestaurant ? (
              <div
                title={fixedRestaurant.name}
                className="flex items-center gap-2 min-w-0 h-12 px-3.5 font-bold text-sm text-regal-navy
                  bg-beige/45 border border-regal-navy/10 rounded-xl"
              >
                <MapPin className="size-4 shrink-0 text-tomato" aria-hidden="true" />
                <span className="truncate">{fixedRestaurant.name}</span>
              </div>
            ) : (
              <RestaurantTagPicker
                value={restaurant}
                onChange={setRestaurant}
                disabled={busy}
              />
            )}
            <div className="flex items-center justify-between min-w-0 h-12 gap-2
            px-3.5 bg-beige/45 border border-regal-navy/10 rounded-xl">
              <span className="font-semibold text-sm text-regal-navy/70 whitespace-nowrap">
                Đánh giá
              </span>
              <div className="flex items-center gap-2">
                <div
                  role="radiogroup"
                  aria-label="Đánh giá quán từ 1 đến 5 sao"
                  className="flex items-center gap-0.5"
                >
                  {[1, 2, 3, 4, 5].map(n => (
                    <label
                      key={n}
                      className="relative rounded-full cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="review-rating"
                        value={n}
                        checked={rating === n}
                        onChange={() => setRating(n)}
                        aria-label={`${n} sao`}
                        className="peer sr-only"
                      />
                      <span
                        className={`flex items-center justify-center size-7 rounded-full transition-colors
                          peer-focus-visible:outline-2 peer-focus-visible:outline-regal-navy
                          peer-disabled:cursor-not-allowed hover:bg-royal-gold/35
                          ${n <= rating ? "text-amber-500" : "text-regal-navy/20"}`}
                      >
                        <Star
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.75}
                          fill={n <= rating ? "currentColor" : "none"}
                        />
                      </span>
                    </label>
                  ))}
                </div>
                <span
                  aria-live="polite"
                  className="px-2.5 py-0.5 rounded-full bg-royal-gold/35 font-bold text-xs tabular-nums text-regal-navy"
                >
                  {rating}/5
                </span>
              </div>
            </div>
          </div>
          {previews.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {previews.map((url, index) => (
                <div
                  key={url}
                  className="relative"
                >
                  <img
                    src={url}
                    alt={`Ảnh ${index + 1}`}
                    className="w-full aspect-square rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    aria-label={`Xóa ảnh ${index + 1}`}
                    onClick={() => setFiles(current => current.filter((_, i) => i !== index))}
                    className="absolute top-1 right-1 flex items-center justify-center size-6
                      text-regal-navy bg-white/95 rounded-full shadow
                      hover:bg-tomato hover:text-white"
                  >
                    <X
                      className="size-3.5"
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mt-3 text-sm text-tomato"
            >
              {error}
            </p>
          )}
          <div className="mt-4 flex items-center justify-between pt-4
            border-t border-regal-navy/10">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={files.length >= 10}
              className="inline-flex items-center gap-2.5 px-4 py-2 font-semibold text-sm text-regal-navy
                bg-beige/55 rounded-full cursor-pointer transition-colors hover:bg-royal-gold/35 disabled:opacity-40"
            >
              <ImagePlus
                className="size-4 text-tomato"
              />
              <span>Thêm ảnh</span>
              <span className="px-2 py-0.5 rounded-full bg-white/80 font-bold text-xs tabular-nums text-regal-navy/65">
                {files.length}/10
              </span>
            </button>
            <button
              type="submit"
              disabled={busy || !content.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 font-bold text-sm
                text-white bg-regal-navy rounded-full shadow-md shadow-regal-navy/15 cursor-pointer
                transition-all hover:bg-tomato hover:shadow-tomato/20
                disabled:cursor-not-allowed disabled:bg-regal-navy/25 disabled:shadow-none"
            >
              {busy ? (
                <Loader2
                  className="size-4 animate-spin"
                />
              ) : (
                <Send
                  className="size-4"
                />
              )}
              {busy ? "Đang đăng…" : "Đăng review"}
            </button>
          </div>
        </fieldset>
      )}
    </form>
  )
}
