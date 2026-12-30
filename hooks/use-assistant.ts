"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { type ChatMessage, loadChat, newChat, saveChat } from "@/lib/chat-storage";
import { uid } from "@/lib/format";
import { type AssistantStep, assistantApi } from "@/services/api/assistant";
import { mapProduct } from "@/services/api/catalog";

const FAILED = "I could not answer just now. Please check your connection and try again.";

function explain(error: unknown): string {
  if (!(error instanceof ApiError)) return FAILED;
  if (error.status === 429) {
    const seconds = Number(error.details?.retryAfter) || 60;
    const minutes = Math.ceil(seconds / 60);
    return `You have sent many messages. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
  }
  return error.message;
}

/** One conversation with the shopping assistant. `owner` keeps each account's chat apart. */
export function useAssistant(owner: string) {
  const [chat, setChat] = useState(() => loadChat(owner));
  /** The answer being written; null when idle. */
  const [draft, setDraft] = useState<{ step: AssistantStep; text: string } | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => saveChat(owner, chat), [owner, chat]);
  useEffect(() => () => request.current?.abort(), []);

  const add = (message: Omit<ChatMessage, "id">) =>
    setChat((c) => ({ ...c, messages: [...c.messages, { ...message, id: uid("m") }] }));

  async function answer(message: string) {
    const controller = new AbortController();
    request.current = controller;
    let text = "";
    setDraft({ step: "thinking", text });
    try {
      let finished = false;
      for await (const event of assistantApi.chat({ conversationId: chat.conversationId, message }, controller.signal)) {
        if (event.type === "status") {
          text = "";
          setDraft({ step: event.step, text });
        } else if (event.type === "delta") {
          text += event.text;
          setDraft((d) => d && { ...d, text });
        } else {
          finished = true;
          if (event.type === "error") add({ role: "assistant", text: event.message, failed: true });
          else add({ role: "assistant", text: event.text, products: event.products.map(mapProduct), sources: event.sources });
        }
      }
      if (!finished) throw new Error("The answer was cut off.");
    } catch (error) {
      // Stopped by the customer: keep what was written. A new chat has replaced it: drop it.
      if (!controller.signal.aborted) add({ role: "assistant", text: explain(error), failed: true });
      else if (request.current === controller && text) add({ role: "assistant", text });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setDraft(null);
      }
    }
  }

  return {
    messages: chat.messages,
    draft,
    send(message: string) {
      if (request.current) return;
      add({ role: "customer", text: message });
      void answer(message);
    },
    /** Ask the last question again after a failed answer. */
    retry() {
      const question = chat.messages.findLast((m) => m.role === "customer");
      if (!question || request.current) return;
      setChat((c) => ({ ...c, messages: c.messages.filter((m, i) => !(m.failed && i === c.messages.length - 1)) }));
      void answer(question.text);
    },
    stop: () => request.current?.abort(),
    restart() {
      const running = request.current;
      request.current = null;
      running?.abort();
      setDraft(null);
      setChat(newChat());
    },
  };
}
