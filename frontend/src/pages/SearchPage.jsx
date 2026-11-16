import _Search_Header from "@/components/search/_Search_Header"
import _Search_Filter from "@/components/search/_Search_Filter"
import _Search_Bar from "@/components/search/_Search_Bar"
import _Search_CardList from "@/components/search/_Search_CardList"
import { useSearchRes } from "../hooks/useSearchRes"

const SearchPage = () => {
    const {
        // Dùng cho Thanh tìm kiếm (Search Bar)
        query, setQuery, sort, setSort,

        // Dùng cho Bộ lọc (Search Filter)
        categoryList, districtList, categories, districts,
        rating, photos,
        handleCategoryToggle, handleDistrictToggle, setRating, setPhotos,

        // Dùng cho Danh sách hiển thị (Search CardList)
        resCount, resPerPage, 
        pageCount, pageStart, currentPage, setCurrentPage,
        loading,

        // Dùng để xóa bộ lọc
        clearFilters
    } = useSearchRes()

    return (
        <main className="mx-auto px-8 max-w-7xl">
            <_Search_Header />

            <_Search_Bar
                query={query}
                onQueryChange={setQuery}
                sortValue={sort}
                onSortChange={setSort}
            />

            <div className="flex gap-14 mt-36">
                <_Search_Filter
                    categoryList={categoryList}
                    districtList={districtList}
                    categories={categories}
                    districts={districts}
                    rating={rating}
                    photos={photos}
                    onCategoryToggle={handleCategoryToggle}
                    onDistrictToggle={handleDistrictToggle}
                    onChangeRating={setRating}
                    onChangePhotos={setPhotos}
                    onClearFilters={clearFilters}
                />

                <_Search_CardList
                    resCount={resCount}
                    resPerPage={resPerPage}
                    pageCount={pageCount}
                    pageStart={pageStart}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    onClearFilters={clearFilters}
                    loading={loading}
                />
            </div>
        </main>
    )
}

export default SearchPage
