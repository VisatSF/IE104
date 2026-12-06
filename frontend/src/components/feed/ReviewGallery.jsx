import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import "./ReviewGallery.css"

export default function ReviewGallery({ images = [], placeName }) {
  const dialog = useRef(null)
  const trigger = useRef(null)
  const touch = useRef(null)
  const swiped = useRef(false)

  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)

  // Chuẩn hóa danh sách ảnh và giới hạn chỉ số khi danh sách thay đổi.
  const photos = images.filter(src => typeof src === "string" && src.trim())
  const current = Math.min(index, Math.max(0, photos.length - 1))

  // Di chuyển giữa ảnh nhưng không vượt khỏi hai đầu danh sách.
  const move = delta => setIndex(value => Math.max(0, Math.min(photos.length - 1, value + delta)))

  // Ghi nhận thao tác vuốt ngang để chuyển ảnh trên thiết bị cảm ứng.
  const swipeProps = {
    onTouchStart: event => {
      touch.current = event.touches[0].clientX
      swiped.current = false
    },
    onTouchEnd: event => {
      if (touch.current == null) return
      const delta = event.changedTouches[0].clientX - touch.current
      if (Math.abs(delta) > 50) {
        move(delta < 0 ? 1 : -1)
        swiped.current = true
      }
      touch.current = null
    },
  }

  // Hiển thị nút chuyển ảnh khi có nhiều ảnh và luôn báo vị trí hiện tại.
  const controls = <>
    {photos.length > 1 && <>
      <button
        type="button"
        className="review-gallery-arrow left-3"
        aria-label="Ảnh trước"
        disabled={current === 0}
        onClick={() => move(-1)}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <button
        type="button"
        className="review-gallery-arrow right-3"
        aria-label="Ảnh tiếp theo"
        disabled={current === photos.length - 1}
        onClick={() => move(1)}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </>}
    <span
      aria-live="polite"
      className="pointer-events-none absolute bottom-3 right-3 px-3 py-1 font-semibold text-xs text-regal-navy
        bg-white/90 rounded-full"
    >
      {current + 1}/{photos.length}
    </span>
  </>
  // Tải trước ảnh kế cận để chuyển ảnh nhanh không bị nháy hoặc giật khung.
  useEffect(() => {
    if (photos.length <= 1) return
    ;[current - 1, current + 1].forEach((idx) => {
      if (idx >= 0 && idx < photos.length) {
        const img = new Image()
        img.src = photos[idx]
      }
    })
  }, [current, photos])

  // Dùng cùng ảnh cho khung thường và hộp thoại, chỉ thay đổi giới hạn kích thước.
  const photo = enlarged => (
    <img
      src={photos[current]}
      alt={`Ảnh review ${current + 1}${placeName ? ` tại ${placeName}` : ""}`}
      loading="eager"
      decoding="async"
      className={enlarged ? "max-h-[82dvh] max-w-full object-contain select-none" : "max-h-full max-w-full object-contain select-none"}
    />
  )

  // Khóa cuộn nền khi mở hộp thoại và khôi phục focus/cuộn khi đóng.
  useEffect(() => {
    const dialogElement = dialog.current
    const triggerElement = trigger.current
    if (!open || !dialogElement) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialogElement.showModal()
    return () => {
      document.body.style.overflow = previousOverflow
      dialogElement.close()
      triggerElement?.focus({ preventScroll: true })
    }
  }, [open])

  if (!photos.length) return null

  return <>
    <div className="relative h-[340px] sm:h-[420px] w-full overflow-hidden bg-beige/30" {...swipeProps}>
      <button
        ref={trigger}
        type="button"
        className="flex size-full items-center justify-center cursor-pointer"
        aria-label={`Phóng to ảnh ${current + 1} trong ${photos.length} ảnh`}
        onClick={() => {
          if (!swiped.current) setOpen(true)
          swiped.current = false
        }}
      >
        {photo(false)}
      </button>
      {controls}
    </div>
    {open && createPortal(
      <dialog
        ref={dialog}
        className="review-photo-dialog"
        aria-label="Xem ảnh review"
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) setOpen(false)
        }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") {
            event.preventDefault()
            move(-1)
          }
          if (event.key === "ArrowRight") {
            event.preventDefault()
            move(1)
          }
        }}
      >
        <button
          autoFocus
          type="button"
          aria-label="Đóng ảnh"
          className="absolute top-4 right-4 z-10 rounded-full bg-white p-3 text-regal-navy shadow-lg hover:bg-beige"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <div className="relative flex max-h-[86dvh] max-w-[92vw] items-center justify-center" {...swipeProps}>
          {photo(true)}
          {controls}
        </div>
      </dialog>,
      document.body,
    )}
  </>
}
