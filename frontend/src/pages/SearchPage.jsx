import _Search_Header from "@/components/search/_Search_Header"
import _Search_Filter from "@/components/search/_Search_Filter"
import _Search_Bar from "@/components/search/_Search_Bar"
import _Search_CardList from "@/components/search/_Search_CardList"
import { useSearchRes } from "../hooks/useSearchRes"

const SearchPage = () => {
  // Lấy trạng thái và sự kiện tìm kiếm từ hook để chuyển cho các phần giao diện.
  const {
    // Thanh tìm kiếm.
    query,
    setQuery,
    sort,
    setSort,

    // Bộ lọc.
    categoryList,
    districtList,
    categories,
    districts,
    rating,
    photos,
    handleCategoryToggle,
    handleDistrictToggle,
    setRating,
    setPhotos,

    // Danh sách và phân trang.
    resCount,
    resPerPage,
    pageCount,
    pageStart,
    currentPage,
    setCurrentPage,
    loading,

    // Xóa toàn bộ bộ lọc.
    clearFilters,
  } = useSearchRes()

  return (
    <main className="max-w-7xl mx-auto px-8">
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
