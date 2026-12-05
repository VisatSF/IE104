import { useEffect, useRef } from "react"
import { Check, ChevronDown, Image, MapPin, RotateCcw, Star, Utensils, X } from "lucide-react"
import { ratingOptions } from "../../constants/searchOptions"


const FilterDropdown = ({ label, Icon, list, select, onToggle }) => {
  const dropdownRef = useRef(null)

  // Đóng danh sách lựa chọn khi người dùng click ra ngoài dropdown.
  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      const dropdown = dropdownRef.current
      if (dropdown && !dropdown.contains(event.target)) {
        dropdown.open = false
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick)
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
  }, [])

  return (
  <details ref={dropdownRef} className="group relative">
    

    {/* --------------------------------------- FILTER BUTTON -------------------------------------------- */}
    <summary className="flex items-center justify-between h-12 px-4 font-semibold text-sm text-regal-navy
    bg-transparent border border-regal-navy/20 rounded-lg list-none cursor-pointer duration-250
    hover:bg-beige/40 hover:border-regal-navy/40 focus-within:border-tomato focus-within:ring 
    focus-within:ring-tomato"
    >
      <span className="flex items-center gap-2.5">
        <Icon 
          className="size-4 shrink-0 text-sandy-brown" 
          strokeWidth={2.5}
        />
        <span className="truncate">
          {label}
        </span>
      </span>

      <span className="flex items-center gap-2.5">
        {select.length > 0 && (
          
          <span className="inline-flex items-center justify-center px-2 py-1 
          text-[8px] font-bold text-white rounded-full bg-tomato"
          >
            {select.length}
          </span>

        )}
        <ChevronDown 
          className="size-4 text-regal-navy/55 transition-transform group-open:rotate-180" 
          strokeWidth={2.5}
        />
      </span>
    </summary>


    <div className="absolute top-[calc(100%+6px)] left-0 z-30 max-h-58 w-full p-2 overflow-y-auto
    bg-white border border-regal-navy/20 rounded-lg shadow-2xl"
    >
      {list.map((item) => {

        // Đánh dấu các mục đã chọn để hiển thị trạng thái checkbox tương ứng.
        const checked = select.includes(item)
        return (

          <label key={item} className="flex items-center gap-3 px-4 py-2 text-sm
          text-regal-navy/70 rounded-lg cursor-pointer hover:bg-beige/50"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggle(item)}
              className="peer sr-only"
            />

            <span className={`inline-flex shrink-0 items-center justify-center size-[18px]
            rounded-md border transition-colors ${checked 
              ? "border-tomato bg-tomato text-white" 
              : "border-regal-navy/40 bg-white text-transparent"}`}
            >
              <Check
                className="size-3"
                strokeWidth={4}
              />
            </span>

            <span className="flex-1">
              {item}
            </span>
          </label>

        )
      })}

    </div>


  </details>
  )
}

const _Search_Filter = ({ categoryList, districtList, categories, districts, rating, photos, onCategoryToggle, onDistrictToggle, onChangeRating, onChangePhotos, onClearFilters }) => (
  <aside className="sticky top-24 flex-1 h-full">
    <div className="p-8 bg-white/70 backdrop-blur-3xl rounded-lg">
      

      {/*-------------------------------------- HEADER FILTER --------------------------------------*/}
      <div className="flex items-center justify-between pb-2 mb-6 border-b border-regal-navy/20">
      
        <h2 className="uppercase font-extrabold text-regal-navy">Bộ lọc</h2>
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-regal-navy/55 transition-colors 
          cursor-pointer hover:text-tomato"
        >
          <RotateCcw className="size-3.5" />
          Đặt lại
        </button>

      </div>


      {/*------------- FILTER DROPDOWN -----------*/}
      <div className="mb-6 flex flex-col gap-2">
        <FilterDropdown
          label="Loại hình"
          Icon={Utensils}
          list={categoryList}
          select={categories}
          onToggle={onCategoryToggle}
        />
        <FilterDropdown
          label="Khu vực"
          Icon={MapPin}
          list={districtList}
          select={districts}
          onToggle={onDistrictToggle}
        />
      </div>


      {/*-------------------------- MULTI SELECTED  -----------------------------------*/}
      {(categories.length > 0 || districts.length > 0) && (

        <div className="mb-6 pb-8 border-b border-regal-navy/20">
    
          <p className="mb-4 text-sm font-bold text-regal-navy">
            Đang chọn:
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              
              <button
                key={`category-${item}`}
                type="button"
                onClick={() => onCategoryToggle(item)}
                className="inline-flex items-center gap-2 max-w-full px-3 py-1.5 text-xs 
                font-semibold text-regal-navy bg-beige/60 rounded-full border 
                border-regal-navy/50 cursor-pointer hover:bg-beige"
              >
                <span className="truncate">
                  {item}
                </span>
                <X 
                  className="size-3 shrink-0 text-regal-navy/55" 
                  strokeWidth={2.5}  
                />
              </button>

            ))}

            {districts.map((item) => (
              
              <button
                key={`district-${item}`}
                type="button"
                onClick={() => onDistrictToggle(item)}
                className="inline-flex items-center gap-2 max-w-full px-3 py-1.5 text-xs 
                font-semibold text-regal-navy bg-tomato/15 rounded-full border 
                border-regal-navy/50 cursor-pointer hover:bg-tomato/30"
              >
                <span className="truncate">
                  {item}
                </span>
                <X className="size-3 shrink-0 text-tomato" />
              </button>

            ))}
          </div>

        </div>

      )}


      {/*-------------------------------- MINIMUM RATING  -----------------------------------*/}
      <fieldset className="mb-4">
        <legend className="flex items-center gap-2 mb-4 font-bold tracking-wide 
        text-sm text-regal-navy"
        >
          <Star className="size-5 text-sandy-brown" /> Đánh giá tối thiểu
        </legend>

        <div className="flex flex-col gap-1.5">
          {ratingOptions.map((option) => (
            
            <label 
              key={option.value} 
              className="flex cursor-pointer items-center gap-2 text-sm text-regal-navy/70"
              >
                <input
                  type="radio"
                  name="minimum-rating"
                  value={option.value}
                  checked={rating === option.value}
                  onChange={() => onChangeRating(option.value)}
                  className="size-4 accent-tomato cursor-pointer"
                />
                {option.label}
            </label>

          ))}
        </div>
      </fieldset>


      {/*--------------------------- HAVE PHOTO ?  ----------------------------*/}
      <label className="flex items-center gap-4 pt-4 mt-6 text-sm font-semibold 
      text-regal-navy/70 border-t border-regal-navy/20 cursor-pointer"
      >
        <input
          type="checkbox"
          checked={photos}
          onChange={(event) => onChangePhotos(event.target.checked)}
          className="size-4 accent-tomato cursor-pointer"
        />
        <span className="inline-flex gap-1">
          <Image className="size-5 text-sandy-brown" />
          Có ảnh thực tế
        </span>
      </label>


    </div>
  </aside>
)

export default _Search_Filter