import { stats } from "../../constants/statsTrustBar"

export default function _Home_TrustBar() {
  // Hiển thị từng chỉ số cùng biểu tượng tương ứng từ cấu hình thống kê.
  return (
    <section 
      aria-label="YumPath Trust Bar" 
      className="px-4 py-4 sm:px-6 lg:px-8"
    >
    
    
      <ul className="grid grid-cols-4 max-w-7xl mx-auto py-6
      bg-white/50
      border border-white/70 rounded-2xl shadow-lg backdrop-blur-2xl"
      >
        {stats.map(({ value, label, Icon }) => (
          
          <li
            key={label}
            className="flex flex-col items-center gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <Icon 
                aria-hidden="true" 
                className="size-7 text-sandy-brown" 
                strokeWidth={2.5} 
              />

              <span className="inline-flex text-4xl font-bold text-regal-navy">
                {value}
                <p className='text-sandy-brown'>+</p>
              </span>
            </span>
            
            <span className="font-medium text-sm text-regal-navy/70 tracking-wider">
              {label}
            </span>
          </li>

        ))}
      </ul>
    
    
    </section>
  )
}