import { useEffect, useId, useMemo, useState } from "react"
import { restaurantAPI } from "@/services/api"
import { suggestTags, tagNameKey } from "@/utils/tagSuggestions"
export default function RestaurantTagPicker({ value, onChange, disabled }) {
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [retry, setRetry] = useState(0)
  const listId = useId()
  useEffect(() => {
    let mounted = true
    restaurantAPI.getTags().then(res => {
      if (mounted) { setIndex((res.data.restaurants || []).map(row => ({...row, searchName: tagNameKey(row.name)}))); setError("") }
    }).catch(() => { if (mounted) setError("Không tải được tên quán.") })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [retry])
  const results = useMemo(() => suggestTags(index, query), [index, query])
  const visible = open && Boolean(tagNameKey(query)) && !value
  const choose = row => { onChange({_id: row._id, name: row.name, district: row.district}); setQuery(""); setOpen(false) }
  return <div className="relative min-w-0" onBlur={event => {if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)}}>
    {value ? <div className="flex min-h-12 items-center justify-between gap-2 rounded-xl bg-beige/50 px-3 text-sm text-tomato"><span className="truncate" title={value.name}>@{value.name}</span><button type="button" aria-label="Bỏ gắn nhà hàng" disabled={disabled} onClick={() => {onChange(null); setQuery("")}}>×</button></div> : <input
      role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={listId}
      aria-activedescendant={visible && results[active] ? `${listId}-${active}` : undefined}
      aria-label="Gắn nhà hàng theo tên" disabled={disabled} autoComplete="off"
      className="min-h-12 w-full rounded-xl bg-beige/50 p-3 text-sm outline-none focus:ring-2 focus:ring-tomato/30"
      placeholder="@ Nhập tên quán…" value={query} onFocus={() => setOpen(true)}
      onChange={event => {setQuery(event.target.value); setOpen(true); setActive(0)}}
      onKeyDown={event => {
        if (event.key === "Escape") {setOpen(false); return}
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); setOpen(true)
          setActive(current => results.length ? (current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0)
        }
        if (event.key === "Enter") {event.preventDefault(); if (visible && results[active]) choose(results[active])}
      }} />}
    {visible && <div className="absolute top-full left-0 z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-regal-navy/10 bg-white p-1 shadow-xl">
      <div role="listbox" id={listId} aria-label="Nhà hàng gợi ý">{results.map((row, i) => <button
        id={`${listId}-${i}`} role="option" aria-selected={active === i} type="button" key={row._id} disabled={disabled}
        className={`block w-full rounded-lg p-3 text-left text-sm ${active === i ? "bg-beige" : "hover:bg-beige/60"}`}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(row)}>
        <span className="block font-semibold text-regal-navy">@{row.name}</span><span className="text-xs text-regal-navy/60">{row.district}</span>
      </button>)}</div>
      {loading && <p role="status" className="p-3 text-sm">Đang tải tên quán…</p>}
      {error && <p role="alert" className="p-3 text-sm">{error} <button type="button" className="underline" onClick={() => {setLoading(true); setError(""); setRetry(n => n+1)}}>Thử lại</button></p>}
      {!loading && !error && !results.length && <p role="status" className="p-3 text-sm">Không tìm thấy tên quán phù hợp.</p>}
    </div>}
  </div>
}
