import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { login, setOnUnauthorized } from "@/api/server";
import { deleteItem, getItem, setItem } from "@/lib/storage";

// Who is logged in. The token is saved on the phone (encrypted by the OS),
// so you stay logged in after closing the app.

type AuthValue = {
  token: string | null;
  username: string | null;
  loading: boolean; // true while reading the saved token at startup
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  needsSetup: boolean; // true right after an account is created, until set-up is done or skipped
  finishSetup: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Deliberately NOT saved to storage: if the app is closed mid set-up, the next
  // start skips set-up. That's fine because set-up is optional.
  const [needsSetup, setNeedsSetup] = useState(false);

  // On startup: load a saved login, if there is one.
  useEffect(() => {
    (async () => {
      setToken(await getItem("token"));
      setUsername(await getItem("username"));
      setLoading(false);
    })();
  }, []);

  async function signIn(name: string, password: string) {
    const result = await login(name, password);
    await setItem("token", result.token);
    await setItem("username", result.username);
    setToken(result.token);
    setUsername(result.username);
    setNeedsSetup(result.isNew);
  }

  async function signOut() {
    await deleteItem("token");
    await deleteItem("username");
    setToken(null);
    setUsername(null);
    setNeedsSetup(false);
  }

  function finishSetup() {
    setNeedsSetup(false);
  }

  // If the server ever rejects our token, log out, so the login screen appears.
  useEffect(() => {
    setOnUnauthorized(() => signOut());
  }, []);

  return (
    <AuthContext.Provider value={{ token, username, loading, signIn, signOut, needsSetup, finishSetup }}>
      {children}
    </AuthContext.Provider>
  );
}

// Use in any screen: const { username, signOut } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}