import { useEffect, useId, useMemo, useState } from "react"
import { MapPin, X } from "lucide-react"
import { restaurantAPI } from "@/services/api"
import { suggestTags, tagNameKey } from "@/utils/tagSuggestions"
export default function RestaurantTagPicker({ value, onChange, disabled }) {
  const listId = useId()

  const [query, setQuery] = useState("")
  const [index, setIndex] = useState([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [retry, setRetry] = useState(0)

  // Tính danh sách gợi ý và trạng thái hiển thị từ dữ liệu tìm kiếm hiện tại.
  const results = useMemo(() => suggestTags(index, query), [index, query])
  const visible = open && Boolean(tagNameKey(query)) && !value

  // Chọn quán từ gợi ý và đồng bộ giá trị với component cha.
  const choose = row => {
    onChange({ _id: row._id, name: row.name, district: row.district })
    setQuery("")
    setOpen(false)
  }

  // Đóng danh sách khi focus rời khỏi toàn bộ vùng chọn quán.
  const handleBlur = event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }

  // Cập nhật gợi ý và đưa lựa chọn bàn phím về kết quả đầu tiên.
  const handleQueryChange = event => {
    setQuery(event.target.value)
    setOpen(true)
    setActive(0)
  }

  // Hỗ trợ đóng, di chuyển và chọn gợi ý bằng bàn phím.
  const handleKeyDown = event => {
    if (event.key === "Escape") {
      setOpen(false)
      return
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      setOpen(true)
      setActive(current => results.length
        ? (current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length
        : 0)
    }

    if (event.key === "Enter") {
      event.preventDefault()
      if (visible && results[active]) choose(results[active])
    }
  }

  // Tải danh sách quán khi mở component và bỏ qua cập nhật sau khi unmount.
  useEffect(() => {
    let mounted = true
    restaurantAPI.getTags()
      .then(res => {
        if (mounted) {
          setIndex((res.data.restaurants || []).map(row => ({
            ...row,
            searchName: tagNameKey(row.name),
          })))
          setError("")
        }
      })
      .catch(() => {
        if (mounted) setError("Không tải được tên quán.")
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [retry])

  return (
    <div
      className="relative min-w-0"
      onBlur={handleBlur}
    >
      {value ? (
        <div className="flex h-12 items-center justify-between gap-2 px-3.5 text-sm font-semibold text-regal-navy bg-beige/45 border border-regal-navy/10 rounded-xl">
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="size-4 shrink-0 text-tomato" aria-hidden="true" />
            <span
              className="truncate"
              title={value.name}
            >
              {value.name}
            </span>
          </span>
          <button
            type="button"
            aria-label="Bỏ gắn nhà hàng"
            disabled={disabled}
            onClick={() => {
              onChange(null)
              setQuery("")
            }}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-regal-navy/55 transition-colors cursor-pointer hover:bg-tomato/15 hover:text-tomato"
          >
            <X className="size-3.5" strokeWidth={2.5} />
          </button>
        </div>
      ) : (
        <input
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls={listId}
          aria-activedescendant={visible && results[active] ? `${listId}-${active}` : undefined}
          aria-label="Gắn nhà hàng theo tên"
          disabled={disabled}
          autoComplete="off"
          className="h-12 w-full px-3.5 text-sm text-regal-navy bg-beige/45 border border-regal-navy/10 outline-none rounded-xl transition-colors placeholder:text-regal-navy/45 focus:border-tomato/50 focus:bg-beige/60"
          placeholder="@ Nhập tên quán…"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={handleQueryChange}
          onKeyDown={handleKeyDown}
        />
      )}
      {visible && (
        <div className="absolute top-full left-0 z-50 max-h-72 w-full mt-1 p-1 bg-white
          border border-regal-navy/10 rounded-xl shadow-xl overflow-y-auto">
          <div
            role="listbox"
            id={listId}
            aria-label="Nhà hàng gợi ý"
          >
            {results.map((row, i) => (
              <button
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                type="button"
                key={row._id}
                disabled={disabled}
                className={`block w-full p-3 text-left text-sm rounded-lg ${active === i ? "bg-beige" : "hover:bg-beige/60"}`}
                onMouseDown={event => event.preventDefault()}
                onClick={() => choose(row)}
              >
                <span className="block font-semibold text-regal-navy">
                  @{row.name}
                </span>
                <span className="text-xs text-regal-navy/60">
                  {row.district}
                </span>
              </button>
            ))}
          </div>
          {loading && (
            <p
              role="status"
              className="p-3 text-sm"
            >
              Đang tải tên quán…
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="p-3 text-sm"
            >
              {error}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setLoading(true)
                  setError("")
                  setRetry(n => n + 1)
                }}
              >
                Thử lại
              </button>
            </p>
          )}
          {!loading && !error && !results.length && (
            <p
              role="status"
              className="p-3 text-sm"
            >
              Không tìm thấy tên quán phù hợp.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
