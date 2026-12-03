import { createContext, useContext, useEffect, useState } from "react";
import client, { sessionExpiredEvent, setRequestToken } from "../api/client";

const AuthContext = createContext(null);
export const dashboardPaths = { student: "/student", librarian: "/librarian", admin: "/admin" };

function cacheUser(user) {
  localStorage.setItem("currentUser", JSON.stringify(user));
  localStorage.setItem("loggedInUser", JSON.stringify(user));
}

function clearSession() {
  for (const key of ["token", "currentUser", "loggedInUser", "libbrigadeCurrentUser", "user"]) {
    localStorage.removeItem(key);
  }
  sessionStorage.removeItem("libbrigade_librarian_session");
  sessionStorage.removeItem("librarianSession");
}

function readCachedUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser"));
  } catch {
    return null;
  }
}

async function verifyUser(token, cachedUser, signal) {
  const { data } = await client.get("/auth/me", {
    headers: { Authorization: "Bearer " + token },
    signal,
  });
  const identity = data?.user;
  if (!identity?.id || !Object.hasOwn(dashboardPaths, identity.role)) {
    throw new Error("The server returned an incomplete account profile.");
  }
  return { ...(cachedUser?.id === identity.id ? cachedUser : {}), ...identity };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let restoreController;

    function expireSession() {
      clearSession();
      setRequestToken(null);
      setToken(null);
      setUser(null);
      setSessionError("Your session expired. Please sign in again.");
    }

    window.addEventListener(sessionExpiredEvent, expireSession);

    async function restoreSession() {
      restoreController?.abort();
      const controller = new AbortController();
      restoreController = controller;
      const savedToken = localStorage.getItem("token");
      setRequestToken(null);
      setToken(null);
      setUser(null);
      setSessionError("");
      setInitializing(true);
      try {
        if (savedToken) {
          const verifiedUser = await verifyUser(savedToken, readCachedUser(), controller.signal);
          if (controller.signal.aborted || savedToken !== localStorage.getItem("token")) return;
          setRequestToken(savedToken);
          setToken(savedToken);
          cacheUser(verifiedUser);
          setUser(verifiedUser);
        }
      } catch (error) {
        if (controller.signal.aborted || savedToken !== localStorage.getItem("token")) return;
        if (error.status === 401) {
          expireSession();
        } else {
          setSessionError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setInitializing(false);
      }
    }

    function syncSession(event) {
      if (event.storageArea === localStorage && (event.key === "token" || event.key === null)) {
        sessionStorage.removeItem("libbrigade_librarian_session");
        sessionStorage.removeItem("librarianSession");
        restoreSession();
      }
    }

    window.addEventListener("storage", syncSession);
    restoreSession();
    return () => {
      restoreController?.abort();
      window.removeEventListener("storage", syncSession);
      setRequestToken(null);
      window.removeEventListener(sessionExpiredEvent, expireSession);
    };
  }, []);

  async function login(institutionalId, password) {
    setSessionError("");
    const { data } = await client.post("/auth/login", { institutionalId, password });
    if (!data?.token || !data.user) {
      throw new Error("The server returned an incomplete login response.");
    }
    const verifiedUser = await verifyUser(data.token, data.user);
    cacheUser(verifiedUser);
    localStorage.setItem("token", data.token);
    setRequestToken(data.token);
    setToken(data.token);
    setUser(verifiedUser);
    return verifiedUser;
  }

  function logout() {
    clearSession();
    setRequestToken(null);
    setToken(null);
    setUser(null);
    setSessionError("");
  }

  return (
    <AuthContext.Provider value={{ user, token, initializing, sessionError, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
