import { ChevronLeft, ChevronRight } from "lucide-react"

const Pagination = ({ totalItems, itemsPerPage = 6, currentPage, onPageChange }) => {
    // Tính phạm vi mục và danh sách số trang cho trang hiện tại.
    const pageCount = Math.ceil(totalItems / itemsPerPage)
    const firstItem = (currentPage - 1) * itemsPerPage + 1
    const lastItem = Math.min(currentPage * itemsPerPage, totalItems)
    const pages = Array.from({ length: pageCount }, (_, index) => index + 1)

    // Ẩn điều khiển phân trang khi toàn bộ kết quả vừa một trang.
    if (pageCount <= 1) return null

    return (
        <nav    
            aria-label="Phân trang đánh giá"
            className="mt-8 px-1 flex items-center justify-between"
        >
        {/* ------- LEFT PAGI ------- */}
            <p className="text-sm font-medium tracking-wider text-regal-navy/70">
                Hiển thị {firstItem}-{lastItem} / {totalItems} đánh giá
            </p>

        {/* ------- RIGHT PAGI ------- */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-label="Trang trước"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="inline-flex items-center justify-center size-10 rounded-full text-regal-navy bg-white
                    cursor-pointer transition-colors hover:bg-regal-navy hover:text-white disabled:pointer-events-none disabled:opacity-40"
                >
                    <ChevronLeft className="size-5" />
                </button>

                {pages.map((page) => (
                    <button
                        key={page}
                        type="button"
                        aria-label={`Trang ${page}`}
                        onClick={() => onPageChange(page)}
                        className={`inline-flex items-center justify-center size-10 text-sm font-bold 
                        rounded-full transition-colors cursor-pointer 
                        ${ currentPage === page
                            ? "border-regal-navy bg-regal-navy text-white"
                            : "bg-white text-regal-navy hover:bg-regal-navy/30"
                        }`}
                    >
                        {page}
                    </button>
                ))}

                <button
                    type="button"
                    aria-label="Trang sau"
                    disabled={currentPage === pageCount}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="inline-flex items-center justify-center size-10 rounded-full text-regal-navy bg-white
                    cursor-pointer transition-colors hover:bg-regal-navy hover:text-white disabled:pointer-events-none disabled:opacity-40"
                >
                    <ChevronRight className="size-5" />
                </button>
            </div>

        </nav>
    )
}

export default Pagination