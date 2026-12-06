import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authAPI, userAPI } from "@/services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("yumpath-user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("yumpath-token"));
  const [loading, setLoading] = useState(true);

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login"); // "login" | "register"

  // Open modal helpers
  const openLoginModal = useCallback(() => {
    setAuthModalMode("login");
    setIsAuthModalOpen(true);
  }, []);

  const openRegisterModal = useCallback(() => {
    setAuthModalMode("register");
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  // Check login session on mount
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const storedToken = localStorage.getItem("yumpath-token");
      if (!storedToken) {
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getMe();
        if (res.data?.success && res.data.user) {
          setUser(res.data.user);
          localStorage.setItem("yumpath-user", JSON.stringify(res.data.user));
        }
      } catch (err) {
        console.warn("Phiên đăng nhập hết hạn hoặc lỗi kết nối:", err.message);
        localStorage.removeItem("yumpath-token");
        localStorage.removeItem("yumpath-user");
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  // Login handler
  const login = async (loginId, password) => {
    const res = await authAPI.login({ loginId, password });
    if (res.data?.success) {
      const { user: userData, token: userToken } = res.data;
      setUser(userData);
      setToken(userToken);
      localStorage.setItem("yumpath-token", userToken);
      localStorage.setItem("yumpath-user", JSON.stringify(userData));
      closeAuthModal();
      return userData;
    }
  };

  // Register handler
  const register = async ({ username, email, password, fullName }) => {
    const res = await authAPI.register({ username, email, password, fullName });
    if (res.data?.success) {
      const { user: userData, token: userToken } = res.data;
      setUser(userData);
      setToken(userToken);
      localStorage.setItem("yumpath-token", userToken);
      localStorage.setItem("yumpath-user", JSON.stringify(userData));
      closeAuthModal();
      return userData;
    }
  };

  // Logout handler
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("yumpath-token");
    localStorage.removeItem("yumpath-user");
  };

  // Update user state helper
  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("yumpath-user", JSON.stringify(updatedUser));
  };

  // Check if restaurant is favorited
  const isRestaurantFavorited = useCallback(
    (restaurantId) => {
      if (!user?.favoriteRestaurants) return false;
      const targetId = String(restaurantId);
      return user.favoriteRestaurants.some((id) =>
        String(typeof id === "object" ? id._id : id) === targetId
      );
    },
    [user]
  );

  // Check if post is favorited
  const isPostFavorited = useCallback(
    (postId) => {
      if (!user?.favoritePosts) return false;
      const targetId = String(postId);
      return user.favoritePosts.some((id) =>
        String(typeof id === "object" ? id._id : id) === targetId
      );
    },
    [user]
  );

  // Toggle favorite restaurant with Auth protection & Optimistic UI
  const toggleRestaurantFavorite = async (restaurantId) => {
    if (!user) {
      openLoginModal();
      return { success: false, requireAuth: true };
    }

    const targetId = String(restaurantId);
    const currentList = user.favoriteRestaurants || [];
    const wasFavorited = currentList.some(
      (id) => String(typeof id === "object" ? id._id : id) === targetId
    );
    const nextList = wasFavorited
      ? currentList.filter((id) => String(typeof id === "object" ? id._id : id) !== targetId)
      : [...currentList, targetId];

    // Optimistic UI update
    updateUser({ ...user, favoriteRestaurants: nextList });

    try {
      const res = await userAPI.toggleFavoriteRestaurant(restaurantId);
      if (res.data?.success) {
        updateUser({ ...user, favoriteRestaurants: res.data.favoriteRestaurants });
        return { success: true, isFavorited: res.data.isFavorited };
      }
    } catch (err) {
      console.error("Lỗi toggle favorite quán:", err);
      updateUser(user); // revert on failure
      return { success: false, error: err.message };
    }
  };

  // Toggle favorite post with Auth protection & Optimistic UI
  const togglePostFavorite = async (postId) => {
    if (!user) {
      openLoginModal();
      return { success: false, requireAuth: true };
    }

    const targetId = String(postId);
    const isImported = targetId.startsWith("imported:");
    const currentList = user.favoritePosts || [];
    const wasFavorited = currentList.some(
      (id) => String(typeof id === "object" ? id._id : id) === targetId
    );
    const nextList = wasFavorited
      ? currentList.filter((id) => String(typeof id === "object" ? id._id : id) !== targetId)
      : [...currentList, targetId];

    // Optimistic UI update (only native posts live on user.favoritePosts)
    const currentSavedCount = user.savedPostsCount ?? currentList.length;
    if (!isImported) {
      updateUser({
        ...user,
        favoritePosts: nextList,
        savedPostsCount: Math.max(0, currentSavedCount + (wasFavorited ? -1 : 1)),
      });
    }

    try {
      const res = await userAPI.toggleFavoritePost(postId);
      if (res.data?.success) {
        if (!isImported) {
          const nextFavoritePosts = res.data.favoritePosts || nextList;
          const importedCount = Math.max(0, currentSavedCount - currentList.length);
          updateUser({
            ...user,
            favoritePosts: nextFavoritePosts,
            savedPostsCount: nextFavoritePosts.length + importedCount,
          });
        } else {
          updateUser({
            ...user,
            savedPostsCount: Math.max(0, currentSavedCount + (res.data.isFavorited ? 1 : -1)),
          });
        }
        return { success: true, isFavorited: res.data.isFavorited };
      }
    } catch (err) {
      console.error("Lỗi toggle favorite bài viết:", err);
      if (!isImported) {
        updateUser(user); // revert on failure
      }
      return { success: false, error: err.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        openLoginModal,
        openRegisterModal,
        closeAuthModal,
        login,
        register,
        logout,
        updateUser,
        isRestaurantFavorited,
        isPostFavorited,
        toggleRestaurantFavorite,
        togglePostFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
