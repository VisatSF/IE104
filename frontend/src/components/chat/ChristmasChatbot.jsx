import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./ChristmasChatbot.css";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCcw,
  Send,
  Snowflake,
  Star,
  X,
} from "lucide-react";
import { chatAPI } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

const INITIAL_BOT_MESSAGE = {
  id: "welcome",
  role: "model",
  text: "Chào bạn! Mình là YumAI ⛄. Mình có thể tìm quán, tra khu vực trong dữ liệu và chỉ bạn cách mở hoặc sử dụng các mục trên YumPath. Mình hướng dẫn để bạn tự thao tác nhé.",
  restaurants: [],
};

const QUICK_PROMPTS = [
  "Mở mục Khám phá",
  "Có những phường nào trong này?",
  "Quán ăn ngon gần đây?",
  "Cách tìm quán và lọc khu vực?",
  "Cách lưu quán yêu thích?",
];

function OlafAvatar({ className = "w-9 h-9" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="olafFaceGrad" cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#F6FAFF" />
          <stop offset="100%" stopColor="#DCEBF9" />
        </radialGradient>
        <linearGradient id="carrotGrad" x1="0%" y1="0%" x2="100%" y2="40%">
          <stop offset="0%" stopColor="#FF8A47" />
          <stop offset="60%" stopColor="#F95738" />
          <stop offset="100%" stopColor="#D6381C" />
        </linearGradient>
      </defs>

      {/* Cute twig hairs */}
      <path
        d="M32 12C32 8.5 31.5 5.5 31.5 4M31.8 7.5C29.5 6.2 27.5 4.8 26.5 3.5M32 8C34.5 6.5 36.8 5.2 38 3.8"
        stroke="#6B4226"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Iconic Olaf rounded-cheek head */}
      <path
        d="M32 11.5C23.5 11.5 18.5 16.8 18.5 23.5C18.5 26 16.5 28.5 16.5 33.5C16.5 41.2 23 46.5 32 46.5C41 46.5 47.5 41.2 47.5 33.5C47.5 28.5 45.5 26 45.5 23.5C45.5 16.8 40.5 11.5 32 11.5Z"
        fill="url(#olafFaceGrad)"
        stroke="#C7DDF2"
        strokeWidth="1.4"
      />

      {/* Soft rosy cheeks */}
      <ellipse cx="21.5" cy="31.5" rx="3.2" ry="2" fill="#FF7B6B" fillOpacity="0.32" />
      <ellipse cx="42.5" cy="31.5" rx="3.2" ry="2" fill="#FF7B6B" fillOpacity="0.32" />

      {/* Expressive eyebrows */}
      <path
        d="M22.5 19.2Q25.8 17 29 19"
        stroke="#6B4226"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M35 19Q38.2 17 41.5 19.2"
        stroke="#6B4226"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Big friendly eyes */}
      <ellipse cx="26.2" cy="24.2" rx="3.1" ry="3.5" fill="#FFFFFF" stroke="#B7D2EC" strokeWidth="0.9" />
      <ellipse cx="37.8" cy="24.2" rx="3.1" ry="3.5" fill="#FFFFFF" stroke="#B7D2EC" strokeWidth="0.9" />
      <circle cx="26.6" cy="24.3" r="2.1" fill="#083D77" />
      <circle cx="37.4" cy="24.3" r="2.1" fill="#083D77" />
      <circle cx="27.3" cy="23.4" r="0.85" fill="#FFFFFF" />
      <circle cx="38.1" cy="23.4" r="0.85" fill="#FFFFFF" />

      {/* Happy open smile + signature single buck tooth */}
      <path
        d="M22.2 33.2C24.5 39.8 39.5 39.8 41.8 33.2C38 34.4 26 34.4 22.2 33.2Z"
        fill="#083D77"
        stroke="#083D77"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Tongue */}
      <path
        d="M27.5 37.5C29.5 36.2 34.5 36.2 36.5 37.5C34.5 38.8 29.5 38.8 27.5 37.5Z"
        fill="#F95738"
      />
      {/* Signature single buck tooth */}
      <rect
        x="29.3"
        y="33.5"
        width="5.4"
        height="3.2"
        rx="1"
        fill="#FFFFFF"
      />

      {/* 3D-shaded carrot nose */}
      <path
        d="M31 27.2C29.5 27.5 29.2 30.8 31.2 31.2L47.5 29.3C48.4 29.2 48.4 28.2 47.5 28L31 27.2Z"
        fill="url(#carrotGrad)"
        stroke="#C83418"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path d="M35 28.1V30.1M39.5 28.3V29.8" stroke="#B82C12" strokeWidth="0.7" strokeLinecap="round" opacity="0.55" />

      {/* Cozy YumPath red & gold scarf */}
      <path
        d="M17.5 44.5C22.5 47.8 41.5 47.8 46.5 44.5C48.5 46.5 48 50.5 44.5 52C37 54.5 27 54.5 19.5 52C16 50.5 15.5 46.5 17.5 44.5Z"
        fill="#F95738"
        stroke="#D63B24"
        strokeWidth="1"
      />
      {/* Gold scarf stripe */}
      <path
        d="M20.5 48.2C27.5 50.5 36.5 50.5 43.5 48.2"
        stroke="#F4D35E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Scarf tail */}
      <path
        d="M36.5 49.5L43 59.5L36 60.5L31.5 51Z"
        fill="#E04326"
        stroke="#C83226"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SnowBankHeader() {
  return (
    <svg
      viewBox="0 0 400 26"
      preserveAspectRatio="none"
      className="w-full h-5 block -mt-3 relative z-10 pointer-events-none"
      aria-hidden="true"
    >
      <path
        d="M0,18 C35,4 70,22 110,12 C150,2 185,20 225,11 C265,2 300,21 340,10 C370,2 388,15 400,12 L400,26 L0,26 Z"
        fill="#FAF8F0"
      />
      <path
        d="M0,21 C45,10 85,24 130,15 C175,6 215,22 260,14 C305,6 355,22 400,15 L400,26 L0,26 Z"
        fill="#FFFFFF"
        fillOpacity="0.65"
      />
    </svg>
  );
}

function getOptionalLocation() {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => resolve(null),
      { timeout: 8000, maximumAge: 60000 }
    );
  });
}

export default function ChristmasChatbot() {
  const { isAuthenticated, openLoginModal, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_BOT_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const quickPromptsRef = useRef(null);

  const handleAuthenticationError = (error) => {
    if (error.response?.status === 401) {
      logout();
      openLoginModal();
    }
  };

  const scrollQuickPrompts = (direction) => {
    quickPromptsRef.current?.scrollBy({
      left: direction * 180,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isLoading]);

  const handleReset = () => {
    if (isLoading) return;
    setMessages([INITIAL_BOT_MESSAGE]);
    setInput("");
  };

  const sendPrompt = async (rawText) => {
    const text = rawText.trim();
    if (!text || isLoading) return;
    if (!isAuthenticated) {
      openLoginModal();
      return;
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      restaurants: [],
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== "welcome")
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const payload = {
        message: text,
        history: history.slice(0, -1),
      };
      let res = await chatAPI.sendMessage(payload);
      if (res.data?.needsLocation) {
        const userLocation = await getOptionalLocation();
        res = await chatAPI.sendMessage({
          ...payload,
          intent: res.data.intent,
          userLocation,
        });
      }

      const botMsg = {
        id: `bot-${Date.now()}`,
        role: "model",
        text:
          res.data?.reply ||
          "Mình chưa tìm thấy thông tin phù hợp, bạn thử hỏi lại nhé!",
        restaurants: Array.isArray(res.data?.restaurants)
          ? res.data.restaurants
          : [],
        clarification: res.data?.clarification || null,
        navigation: res.data?.navigation || null,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      handleAuthenticationError(error);
      const errMsg =
        error.response?.data?.message ||
        "YumAI đang bận hoặc máy chủ vừa khởi động lại, bạn thử gửi lại sau vài giây nhé ❄️";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "model",
          text: errMsg,
          restaurants: [],
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestaurantConfirmation = async (message, selectedRestaurant = null) => {
    if (isLoading || message.clarification?.resolved) return;
    if (!isAuthenticated) {
      openLoginModal();
      return;
    }

    const accepted = Boolean(selectedRestaurant);
    const choiceText = accepted ? `Chọn quán ${selectedRestaurant.name}` : "Không phải quán nào";
    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: choiceText,
      restaurants: [],
    };
    const nextMessages = messages
      .map((item) => item.id === message.id
        ? { ...item, clarification: { ...item.clarification, resolved: true } }
        : item)
      .concat(userMsg);

    setMessages(nextMessages);
    setIsLoading(true);

    try {
      const history = nextMessages
        .filter((item) => item.id !== "welcome")
        .slice(-6, -1)
        .map((item) => ({ role: item.role, text: item.text }));
      const res = await chatAPI.sendMessage({
        message: choiceText,
        history,
        restaurantConfirmation: {
          action: accepted ? "accept" : "reject",
          restaurantId: selectedRestaurant?._id || null,
        },
      });

      setMessages((prev) => [...prev, {
        id: `bot-${Date.now()}`,
        role: "model",
        text: res.data?.reply || "Mình chưa tìm được thông tin phù hợp, bạn thử hỏi lại nhé!",
        restaurants: Array.isArray(res.data?.restaurants) ? res.data.restaurants : [],
      }]);
    } catch (error) {
      handleAuthenticationError(error);
      setMessages((prev) => [...prev, {
        id: `err-${Date.now()}`,
        role: "model",
        text: error.response?.data?.message || "YumAI đang bận, bạn thử gửi lại sau vài giây nhé ❄️",
        restaurants: [],
        isError: true,
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end font-sans">
      {/* Chat Popup */}
      {isOpen && (
        <div
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[calc(100vh-7rem)] rounded-2xl overflow-hidden shadow-2xl border border-[#083D77]/15 bg-[#FAF8F0] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-200"
          role="dialog"
          aria-label="YumAI Chatbot"
        >
          {/* Winter Navy Header matching YumPath brand */}
          <div className="relative px-4 pt-3.5 pb-5 bg-[#083D77] text-white flex items-center justify-between overflow-hidden">
            {/* Subtle snowfall dots */}
            <Snowflake className="w-11 h-11 text-white/10 absolute -top-2 right-16 rotate-12 pointer-events-none" />
            <Snowflake className="w-6 h-6 text-[#F4D35E]/25 absolute top-2 left-32 -rotate-12 pointer-events-none" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/50 absolute top-3 left-14 pointer-events-none" />
            <span className="w-1 h-1 rounded-full bg-white/40 absolute top-7 right-28 pointer-events-none" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#F4D35E]/60 absolute top-2 right-36 pointer-events-none" />

            <div className="flex items-center gap-3 relative z-10 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#EAF4FC] flex items-center justify-center shadow-sm ring-2 ring-[#F4D35E] shrink-0 overflow-hidden">
                <OlafAvatar className="w-10 h-10" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-heading font-bold text-base leading-tight tracking-tight">
                    <span className="text-[#F95738]">Yum</span>
                    <span className="text-white">AI</span>
                  </h3>
                  <span className="text-[11px] bg-[#F4D35E] text-[#083D77] font-bold px-2 py-0.5 rounded-full leading-none">
                    Noel ❄️
                  </span>
                </div>
                <p className="text-xs text-white/85 truncate mt-0.5">
                  Tìm quán &amp; hướng dẫn dùng YumPath
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 relative z-10 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                disabled={isLoading}
                title="Làm mới cuộc trò chuyện"
                className="p-1.5 rounded-full hover:bg-white/15 transition-colors disabled:opacity-50 cursor-pointer"
                aria-label="Làm mới cuộc trò chuyện"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng hộp chat"
                className="p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                aria-label="Đóng hộp chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Fluffy snow bank divider */}
          <SnowBankHeader />

          {!isAuthenticated ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-7 text-center">
              <p className="text-sm leading-relaxed text-[#083D77]">
                Đăng nhập để trò chuyện với YumAI, tìm quán và nhận gợi ý phù hợp với bạn.
              </p>
              <button
                type="button"
                onClick={openLoginModal}
                className="rounded-xl bg-[#F95738] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#e04326]"
              >
                Đăng nhập để dùng YumAI
              </button>
              <p className="text-xs text-[#083D77]/60">Bạn chưa có tài khoản? Có thể tạo tài khoản miễn phí.</p>
            </div>
          ) : (
            <>
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3 space-y-3.5 bg-[#FAF8F0]">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs whitespace-pre-line break-words [overflow-wrap:anywhere] ${
                      isUser
                        ? "bg-[#F95738] text-white rounded-br-sm"
                        : msg.isError
                        ? "bg-red-50 text-[#9B2226] border border-red-200 rounded-bl-sm"
                        : "bg-white text-[#083D77] border border-[#083D77]/10 rounded-bl-sm"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {!isUser && msg.navigation?.to && (
                    <Link
                      to={msg.navigation.to}
                      onClick={() => setIsOpen(false)}
                      className="mt-2 rounded-full bg-[#083D77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A4B91] transition-colors"
                    >
                      {msg.navigation.label || "Mở trang"}
                    </Link>
                  )}

                  {/* Restaurant Mini Cards */}
                  {!isUser && msg.restaurants && msg.restaurants.length > 0 && (
                    <div className="mt-2 w-full max-w-[92%] space-y-1.5">
                      {msg.restaurants.map((r) => (
                        <div key={r._id} className="flex items-center gap-2">
                          <Link
                            to={`/restaurant/${r._id}`}
                            onClick={() => setIsOpen(false)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 p-2 rounded-xl bg-white hover:bg-[#FFFDF5] border border-[#083D77]/12 hover:border-[#F95738] shadow-xs transition-all group"
                          >
                            {r.image_url ? (
                              <img
                                src={r.image_url}
                                alt={r.name}
                                className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#EBEBD3]"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-[#EAF4FC] flex items-center justify-center shrink-0">
                                <OlafAvatar className="w-8 h-8" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-[#083D77] group-hover:text-[#F95738] truncate transition-colors">
                                {r.name}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] text-[#083D77]/75 mt-0.5">
                                <span className="inline-flex items-center gap-0.5 font-semibold text-[#EE964B]">
                                  <Star className="w-3 h-3 fill-[#F4D35E] text-[#EE964B]" />
                                  {Number(r.rating || 0).toFixed(1)}
                                </span>
                                {r.district && (
                                  <span className="inline-flex items-center gap-0.5 truncate">
                                    <MapPin className="w-3 h-3 shrink-0 text-[#F95738]" />
                                    <span className="truncate">{r.district}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </Link>
                          {msg.clarification?.type === "restaurant_name" && (
                            <button
                              type="button"
                              disabled={isLoading || msg.clarification.resolved}
                              onClick={() => handleRestaurantConfirmation(msg, r)}
                              aria-label={`Chọn ${r.name}`}
                              className="shrink-0 rounded-xl bg-[#083D77] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0A4B91] disabled:opacity-50 cursor-pointer"
                            >
                              Chọn
                            </button>
                          )}
                        </div>
                      ))}
                      {msg.clarification?.type === "restaurant_name" && (
                        <button
                          type="button"
                          disabled={isLoading || msg.clarification.resolved}
                          onClick={() => handleRestaurantConfirmation(msg)}
                          className="mt-1 rounded-full border border-[#083D77]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#083D77] hover:bg-[#FAF8F0] disabled:opacity-50 cursor-pointer"
                        >
                          Không phải quán nào
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white text-[#083D77] border border-[#083D77]/10 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs shadow-xs flex items-center gap-2">
                  <Snowflake className="w-3.5 h-3.5 text-[#083D77] animate-spin" />
                  <span>YumAI đang đọc câu hỏi...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 pt-2 pb-1 bg-white/80 border-t border-[#083D77]/10">
            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                aria-label="Lướt câu hỏi gợi ý sang trái"
                onClick={() => scrollQuickPrompts(-1)}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-[#083D77]/70 hover:bg-[#083D77]/10 hover:text-[#083D77]"
              >
                <ChevronLeft className="size-4" />
              </button>
              <div
                ref={quickPromptsRef}
                aria-label="Câu hỏi gợi ý"
                className="quick-prompts-scrollbar flex min-w-0 flex-1 cursor-grab items-center gap-1.5 overflow-x-auto overscroll-x-contain scroll-smooth snap-x snap-mandatory touch-pan-x active:cursor-grabbing"
              >
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isLoading}
                    onClick={() => sendPrompt(prompt)}
                    className="shrink-0 snap-start text-xs px-3 py-1.5 rounded-full bg-[#FAF8F0] hover:bg-[#FFF0EC] text-[#083D77] border border-[#083D77]/15 hover:border-[#F95738] hover:text-[#F95738] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Lướt câu hỏi gợi ý sang phải"
                onClick={() => scrollQuickPrompts(1)}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-[#083D77]/70 hover:bg-[#083D77]/10 hover:text-[#083D77]"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="px-3 pb-3 pt-1.5 bg-white/80 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về quán ăn hoặc cách dùng YumPath..."
              maxLength={500}
              disabled={isLoading}
              className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-white text-[#083D77] placeholder:text-[#083D77]/45 border border-[#083D77]/20 focus:outline-none focus:border-[#F95738] focus:ring-2 focus:ring-[#F95738]/20"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-xl bg-[#F95738] hover:bg-[#e04326] text-white shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Gửi tin nhắn"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
            </>
          )}
        </div>
      )}

      {/* Floating Toggle Button with snow border & Olaf */}
      <div className="relative">
        {/* Fluffy snow mound seamlessly merged into the white snow border */}
        {!isOpen && (
          <svg
            viewBox="0 0 120 16"
            className="w-24 h-3.5 absolute -top-2.5 left-4 z-10 pointer-events-none drop-shadow-[0_-1px_1px_rgba(212,230,246,0.9)]"
            aria-hidden="true"
          >
            <path
              d="M2,16 C12,3 28,12 44,4 C58,-1 76,10 92,3 C104,-1 114,8 118,16 Z"
              fill="#FFFFFF"
            />
          </svg>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="group flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-[#FAF8F0] hover:bg-white text-[#083D77] font-heading font-bold text-sm shadow-[0_8px_22px_rgba(8,61,119,0.16)] hover:shadow-[0_10px_26px_rgba(8,61,119,0.22)] hover:scale-[1.03] active:scale-[0.98] transition-all border-[3px] border-white ring-1 ring-[#CFE2F3] cursor-pointer"
          aria-label={isOpen ? "Đóng YumAI" : "Mở YumAI"}
        >
          {isOpen ? (
            <>
              <span className="w-8 h-8 rounded-full bg-[#F95738] text-white flex items-center justify-center">
                <X className="w-4 h-4" />
              </span>
              <span>Đóng</span>
            </>
          ) : (
            <>
              <span className="w-9 h-9 rounded-full bg-[#EAF4FC] border border-[#083D77]/15 flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform">
                <OlafAvatar className="w-8 h-8" />
              </span>
              <span className="text-base tracking-tight">
                <span className="text-[#F95738]">Yum</span>
                <span className="text-[#083D77]">AI</span>
              </span>
              <Snowflake className="w-4 h-4 text-[#083D77]/70" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
