import type { ApiProductCard } from "@/lib/api/catalog-types";
import { apiStream } from "@/lib/api/client";
import type { ChatSource } from "@/lib/chat-storage";

/** What the assistant is doing; the last three are lookups. */
export type AssistantStep = "thinking" | "search_products" | "my_orders" | "web_search";

export type AssistantEvent =
  /** Any text received so far is void: the real answer comes after this step. */
  | { type: "status"; step: AssistantStep }
  | { type: "delta"; text: string }
  /** The complete, checked answer. */
  | { type: "done"; text: string; products: ApiProductCard[]; sources: ChatSource[] }
  | { type: "error"; code: string; message: string };

function parseEvent(block: string): AssistantEvent | null {
  let type = "";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) type = line.slice(7);
    else if (line.startsWith("data: ")) data += line.slice(6);
  }
  return type && data ? ({ type, ...JSON.parse(data) } as AssistantEvent) : null;
}

export const assistantApi = {
  async *chat(input: { conversationId: string; message: string }, signal: AbortSignal): AsyncGenerator<AssistantEvent> {
    const body = await apiStream("/assistant/chat/", { method: "POST", body: input, signal });
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += value;
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";
      for (const block of blocks) {
        const event = parseEvent(block);
        if (event) yield event;
      }
    }
  },
};
