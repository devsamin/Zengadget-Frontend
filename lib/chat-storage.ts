import type { ProductView } from "@/types";

/** Conversations with the shopping assistant: kept for this browser tab only. */

export interface ChatSource {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: "customer" | "assistant";
  text: string;
  products?: ProductView[];
  sources?: ChatSource[];
  /** The answer failed; `text` says why. */
  failed?: boolean;
}

export interface Chat {
  conversationId: string;
  messages: ChatMessage[];
}

const PREFIX = "zengadget.chat.";

export function newChat(): Chat {
  return { conversationId: crypto.randomUUID(), messages: [] };
}

export function loadChat(owner: string): Chat {
  try {
    const saved = window.sessionStorage.getItem(PREFIX + owner);
    if (saved) return JSON.parse(saved) as Chat;
  } catch {
    // Storage blocked or damaged: start fresh.
  }
  return newChat();
}

export function saveChat(owner: string, chat: Chat) {
  try {
    window.sessionStorage.setItem(PREFIX + owner, JSON.stringify(chat));
  } catch {
    // ignore
  }
}

/** On sign-out: answers may mention orders, so the next person must not find them. */
export function clearChats() {
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(PREFIX)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}
