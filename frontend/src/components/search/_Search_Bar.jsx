import { ArrowDownWideNarrow, Search } from "lucide-react"
import { sortOptions } from "../../constants/searchOptions"


// Cho phép tìm kiếm bằng Enter và cập nhật lựa chọn sắp xếp trong menu.
const _Search_Bar = ({ query, onQueryChange, sortValue, onSortChange }) => (
  
    <div className="max-w-4xl w-full h-20 px-8 py-4 mx-auto mb-20
    bg-white/50 border border-white/90 rounded-lg shadow-2xl"
    >    
        <form 
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-6 h-full"
        >


            <Search 
                className="size-7 text-regal-navy/90" 
                strokeWidth={2.5} 
                aria-hidden="true" 
            />

            <input
                type="search"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Tên quán, loại hình hoặc khu vực..."
                className="flex-1 h-full bg-transparent font-semibold text-regal-navy outline-none
                placeholder:text-regal-navy/50 placeholder:tracking-wider placeholder:font-medium"
            />

            <details className="group relative flex items-center h-full cursor-pointer">
                <summary className="flex h-full min-w-44 list-none items-center gap-4 px-4 font-bold
                tracking-wide text-white text-sm bg-tomato rounded-lg shadow-sm transition-all 
                hover:shadow-lg"
                >
                    <ArrowDownWideNarrow
                        className="size-4 shrink-0 text-white"
                        strokeWidth={2.5}
                        aria-hidden="true"
                    />
                    <span className="flex-1 text-left">
                        {sortOptions.find((option) => option.value === sortValue)?.label ?? "Sắp xếp"}
                    </span>
                    <span
                        className="size-2 rotate-45 border-b-2 border-r-2 border-white 
                        transition-transform group-open:rotate-225"
                        aria-hidden="true"
                    />
                </summary>

                <div className="absolute right-0 top-[calc(100%+0.3rem)] z-50 w-full p-2
                border border-regal-navy/15 bg-white rounded-lg shadow-xl"
                >
                    {sortOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={sortValue === option.value}
                            onClick={(event) => {
                                // Cập nhật tiêu chí rồi đóng menu sắp xếp đang mở.
                                onSortChange(option.value)
                                event.currentTarget.closest("details").open = false
                            }}
                            className={`w-full px-3 py-2 text-left text-sm rounded-md font-medium 
                            cursor-pointer ${
                                sortValue === option.value
                                    ? "text-tomato bg-tomato/10"
                                    : "text-regal-navy hover:bg-regal-navy/5"
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </details>
        

        </form>
    </div>
)

export default _Search_Bar