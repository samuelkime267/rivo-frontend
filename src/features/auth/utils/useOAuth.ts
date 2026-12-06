import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND_URL } from "@/config/env";
import { AUTH_REFRESH_TOKEN, GOOGLE_AUTH } from "@/data/routes";
import { DEFAULT_REDIRECT_ROUTE } from "@/data/routes.data";
import api from "@/lib/api";
import { useAuth } from "@/stores";

export default function useOAuth(
  setError: React.Dispatch<React.SetStateAction<string | undefined>>,
) {
  const navigate = useNavigate();
  const setToken = useAuth((s) => s.setToken);
  const settledRef = useRef(false);

  /**
   * After the popup finishes, the backend has already set the HttpOnly
   * refresh cookie. Exchange it for an access token in memory so the app is
   * logged in immediately (no manual page refresh).
   */
  const establishSession = useCallback(async () => {
    if (settledRef.current) return;
    settledRef.current = true;

    try {
      const { data } = await api.post(AUTH_REFRESH_TOKEN);
      const accessToken = data?.data?.accessToken as string | undefined;

      if (!accessToken) throw new Error("Refresh response had no token");

      setToken(accessToken);
      navigate(DEFAULT_REDIRECT_ROUTE, { replace: true });
    } catch {
      settledRef.current = false;
      setError("Google sign-in was cancelled or failed. Please try again.");
    }
  }, [navigate, setError, setToken]);

  const loginWithGoogle = () => {
    setError(undefined);
    settledRef.current = false;

    const popup = window.open(GOOGLE_AUTH, "_blank", "width=500,height=600");

    if (!popup) {
      setError("Please allow pop-ups to sign in with Google.");
      return;
    }

    // The callback page posts a message when possible, but the popup's
    // `window.opener` can be severed by Cross-Origin-Opener-Policy on the
    // auth hop. Watching for the popup to close and refreshing the session
    // works regardless, because the callback already set the cookie.
    const timer = window.setInterval(() => {
      if (!popup.closed) return;
      window.clearInterval(timer);
      void establishSession();
    }, 500);
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== BACKEND_URL) return;
      if (event.data?.from !== "oauth") return;

      if (event.data.success) {
        void establishSession();
        return;
      }

      settledRef.current = true;
      setError(event.data.message || "Google sign-in failed.");
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [establishSession, setError]);

  return {
    loginWithGoogle,
  };
}
