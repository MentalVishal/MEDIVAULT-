import axios from "axios";

const api = axios.create({
  baseURL: "https://medivault-gdzd.onrender.com/api",
  timeout: 70000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("mv_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    const onAuthPage = ["/login", "/register"].includes(location.pathname);
    if (e.response?.status === 401 && !onAuthPage) {
      localStorage.removeItem("mv_token");
      location.href = "/login";
    }
    return Promise.reject(e);
  },
);

export const errMsg = (e) =>
  e.response?.data?.message || "Something went wrong. Please try again.";
export default api;
