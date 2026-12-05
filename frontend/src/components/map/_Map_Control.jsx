import { LocateFixed, Minus, Plus } from "lucide-react"

export default function _Map_Control({ mapRef, onRequestLocation }) {
    // Điều khiển mức zoom của bản đồ và chuyển tiếp yêu cầu lấy vị trí.
	return (
		<div className="absolute top-20 right-4 flex flex-col gap-1">
            <div className="bg-regal-navy 
            rounded-xl shadow-md shadow-regal-navy/15 overflow-hidden"
            >
				<button
					type="button"
					title="Phóng to"
					onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
                    className="flex items-center justify-center size-10 text-white bg-regal-navy
                    cursor-pointer hover:text-regal-navy hover:bg-royal-gold"
				>
					<Plus 
                        className="size-4" 
                        strokeWidth={2.2}
                    />
				</button>

                <div className="mx-2 border-t border-white/20" />
				
                <button
					type="button"
					title="Thu nhỏ"
					onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
                    className="flex items-center justify-center size-10 text-white bg-regal-navy
                    cursor-pointer hover:text-regal-navy hover:bg-royal-gold"
				>
					<Minus 
                        className="size-4" 
                        strokeWidth={2.2}
                    />
				</button>
			</div>
            
            <div className="bg-regal-navy 
            rounded-xl shadow-md shadow-regal-navy/15 overflow-hidden"
            >
                <button
                    type="button"
                    title="Vị trí của tôi"
                    onClick={onRequestLocation}
                    className="flex items-center justify-center size-10 text-white bg-regal-navy 
                    cursor-pointer hover:text-regal-navy hover:bg-royal-gold"
                >
                    <LocateFixed 
                        className="size-4" 
                        strokeWidth={2.2}
                    />
                </button>
            </div>
		</div>
	)
}
