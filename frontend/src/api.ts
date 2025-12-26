import axios from "axios";
import { getToken } from "./auth";

const api = axios.create({
  baseURL: "", // один порт 8000, тот же домен
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers["X-Token"] = token;
  }
  return config;
});

export default api;
