import _Search_Card from "@/components/search/_Search_Card"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { RESULTS_PER_PAGE } from "../../constants/searchOptions"

const _Search_CardList = ({
  resCount,
  resPerPage,
  pageCount,
  pageStart,
  currentPage,
  setCurrentPage,
  onClearFilters,
  loading = false,
}) => {
  // Hiển thị trạng thái tải, kết quả có phân trang hoặc hướng dẫn khi rỗng.
  return (
    <section className="flex-3">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-regal-navy/60
          bg-white/50 border border-regal-navy/10 rounded-2xl">
          <Loader2 className="size-8 animate-spin text-tomato mb-3" />
          <p className="text-sm font-bold text-regal-navy">Đang tìm kiếm quán ăn phù hợp...</p>
        </div>
      ) : resCount > 0 ? (
        <div className="flex flex-col gap-3">
          {resPerPage.map((res) => (
            <_Search_Card
              key={res.id}
              restaurant={res}
            />
          ))}
          
          {pageCount > 1 && (
            <nav 
              aria-label="Phân trang kết quả" 
              className="flex items-center justify-between pt-4 mt-3 border-t border-regal-navy/20"
            >
              <p className="font-medium text-xs text-regal-navy/60">
                {pageStart + 1}–{Math.min(pageStart + RESULTS_PER_PAGE, resCount)} / {resCount.toLocaleString("vi-VN")}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="inline-flex size-9 items-center justify-center text-regal-navy 
                  border border-regal-navy/15 cursor-pointer hover:bg-regal-navy hover:text-white 
                  disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="size-4" />
                </button>

                <span className="min-w-16 text-center text-xs font-bold text-regal-navy">
                  {currentPage} / {pageCount}
                </span>
                
                <button
                  type="button"
                  disabled={currentPage === pageCount}
                  onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
                  className="inline-flex size-9 items-center justify-center text-regal-navy 
                  border border-regal-navy/15 cursor-pointer hover:bg-regal-navy hover:text-white 
                  disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </div>
      ) : (
        <div className="px-6 py-14 bg-white text-center shadow-sm rounded-sm">
          <h2 className="font-heading text-xl font-extrabold text-regal-navy">
            Chưa tìm thấy quán phù hợp
          </h2>
          
          <p className="mt-2 text-sm text-regal-navy/55">
            Thử đổi từ khóa hoặc điều chỉnh bộ lọc của bạn.
          </p>
          
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 rounded-lg bg-regal-navy px-4 py-2 text-sm font-bold text-white 
            transition-colors hover:bg-tomato cursor-pointer"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
    </section>
  )
}

export default _Search_CardList
