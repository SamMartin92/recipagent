import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { sendChat } from "@/api/recipes";
import { useAuth } from "@/context/auth";
import { useProfile } from "@/context/profile";
import type { ChatMessage, RecipeSession } from "@/types/recipe";

// Holds each recipe and its chat above the screens. A screen's own state is
// thrown away when it closes; this stays, so a reply can finish meanwhile.

type SessionStart = Pick<RecipeSession, "recipe" | "ingredients" | "savedId">;

type ChatsContextValue = {
  sessions: Record<string, RecipeSession>;
  openSession: (key: string, start: SessionStart) => void;
  setSavedId: (key: string, savedId: number | null) => void;
  keyForFavourite: (id: number) => string;
  sendMessage: (key: string, text: string) => Promise<void>;
};

const ChatsContext = createContext<ChatsContextValue | null>(null);

// Adds text to the reply being written, starting a new reply if needed.
function withReplyText(session: RecipeSession, text: string): RecipeSession {
  const last = session.messages.at(-1);
  const messages: ChatMessage[] =
    last?.role === "assistant"
      ? [...session.messages.slice(0, -1), { role: "assistant", content: last.content + text }]
      : [...session.messages, { role: "assistant", content: text }];
  return { ...session, messages };
}

// Adds the error after whatever part of the reply already arrived.
function withError(session: RecipeSession, error: unknown): RecipeSession {
  const gap = session.messages.at(-1)?.role === "assistant" ? "\n\n" : "";
  return withReplyText(session, `${gap}Sorry, something went wrong: ${error}`);
}

export function ChatsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const { profile } = useProfile();
  const [sessions, setSessions] = useState<Record<string, RecipeSession>>({});

  // Forget every chat when the user changes, the same way profile.tsx does.
  const [prevToken, setPrevToken] = useState(token);
  if (token !== prevToken) {
    setPrevToken(token);
    setSessions({});
  }

  // An AbortController cancels requests. There is one per login: React runs the
  // cleanup when the token changes, which stops the old user's replies.
  const loginAbort = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    loginAbort.current = controller;
    return () => controller.abort();
  }, [token]);

  // Changes one session. The updater form of setState always gets the newest
  // value, which matters because many pieces can arrive between two renders.
  function updateSession(key: string, change: (session: RecipeSession) => RecipeSession) {
    setSessions((all) => (all[key] ? { ...all, [key]: change(all[key]) } : all));
  }

  function appendToReply(key: string, text: string) {
    updateSession(key, (session) => withReplyText(session, text));
  }

  // Only adds, so a slow second load can't replace the recipe on screen.
  function openSession(key: string, start: SessionStart) {
    setSessions((all) => (all[key] ? all : { ...all, [key]: { ...start, messages: [], sending: false } }));
  }

  function setSavedId(key: string, savedId: number | null) {
    updateSession(key, (session) => ({ ...session, savedId }));
  }

  // A recipe saved from a suggestion keeps its chat when opened from Favourites.
  function keyForFavourite(id: number): string {
    const existing = Object.keys(sessions).find((key) => sessions[key].savedId === id);
    return existing ?? `favourite:${id}`;
  }

  async function sendMessage(key: string, text: string) {
    const session = sessions[key];
    const signal = loginAbort.current?.signal;
    if (!token || !signal || !session || session.sending) return;

    // The LLM remembers nothing, so we send the whole chat every time.
    const history: ChatMessage[] = [...session.messages, { role: "user", content: text }];
    updateSession(key, (current) => ({ ...current, messages: history, sending: true }));

    try {
      await sendChat(
        token,
        session.recipe,
        session.ingredients,
        profile,
        history,
        (piece) => appendToReply(key, piece),
        signal
      );
    } catch (err) {
      updateSession(key, (current) => withError(current, err));
    } finally {
      updateSession(key, (current) => ({ ...current, sending: false }));
    }
  }

  return (
    <ChatsContext.Provider value={{ sessions, openSession, setSavedId, keyForFavourite, sendMessage }}>
      {children}
    </ChatsContext.Provider>
  );
}

// Use in any screen: const { sessions, sendMessage } = useChats();
export function useChats() {
  const ctx = useContext(ChatsContext);
  if (!ctx) throw new Error("useChats must be used inside ChatsProvider");
  return ctx;
}
