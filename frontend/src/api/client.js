import axios from "axios";

export const sessionExpiredEvent = "libbrigade:session-expired";

let requestToken = null;

export function setRequestToken(token) {
  requestToken = token;
}

const client = axios.create({
  baseURL: "/api",
  timeout: 10000,
  headers: { Accept: "application/json" },
});

client.interceptors.request.use((config) => {
  const token = requestToken;
  if (token && token === localStorage.getItem("token") && config.url !== "/auth/login" && !config.headers.Authorization) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

client.interceptors.response.use(undefined, (error) => {
  if (axios.isCancel(error)) return Promise.reject(error);
  const status = error.response?.status;
  const token = requestToken;
  if (status === 401 && error.config?.url !== "/auth/login" &&
      token && token === localStorage.getItem("token") && error.config?.headers?.Authorization === "Bearer " + token) {
    window.dispatchEvent(new Event(sessionExpiredEvent));
  }
  const message = error.response?.data?.error || (error.response
    ? "The request failed. Please try again."
    : "Unable to reach the LibBrigade server. Please try again.");
  return Promise.reject(Object.assign(new Error(message), { status }));
});

export default client;
