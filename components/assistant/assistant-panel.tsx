"use client";

import { ArrowUp, Globe, RotateCcw, Square, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Price } from "@/components/shared/price";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useAssistant } from "@/hooks/use-assistant";
import type { ChatMessage } from "@/lib/chat-storage";
import { cn } from "@/lib/utils";
import type { AssistantStep } from "@/services/api/assistant";
import type { ProductView } from "@/types";
import { ChatText } from "./chat-text";

const MAX_LENGTH = 800; // the API's limit

const STEPS: Record<AssistantStep, string> = {
  thinking: "Thinking…",
  search_products: "Searching products…",
  my_orders: "Checking your orders…",
  web_search: "Searching the web…",
};

const SUGGESTIONS = ["Suggest earbuds under ৳3,000", "ডেলিভারি চার্জ কত?", "What is your return policy?", "Where is my order?"];

const BUBBLE = "w-fit max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed";
const HEADER_BUTTON =
  "grid size-9 cursor-pointer place-items-center rounded-full text-white/75 transition outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand";

function ProductRow({ product, onNavigate }: { product: ProductView; onNavigate: () => void }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      onClick={onNavigate}
      className="flex items-center gap-3 rounded-2xl border bg-card p-2 transition hover:border-brand hover:shadow-card"
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
        <ProductImage src={product.images[0]} alt="" sizes="56px" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{product.name}</span>
        <span className="mt-0.5 flex items-baseline gap-2">
          <Price price={product.price} compareAt={product.compareAt} size="sm" />
          {product.stock === 0 && <span className="text-xs font-semibold text-destructive">Sold out</span>}
        </span>
      </span>
    </Link>
  );
}

function Message({ message, onNavigate, onRetry }: { message: ChatMessage; onNavigate: () => void; onRetry?: () => void }) {
  if (message.role === "customer") {
    return <p className={cn(BUBBLE, "ml-auto rounded-br-md bg-ink whitespace-pre-line text-white wrap-anywhere")}>{message.text}</p>;
  }
  return (
    <div className="space-y-2">
      <div className={cn(BUBBLE, "rounded-bl-md bg-muted", message.failed && "bg-destructive/10")}>
        <ChatText text={message.text} onNavigate={onNavigate} />
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RotateCcw /> Try again
        </Button>
      )}
      {message.products?.map((product) => <ProductRow key={product.id} product={product} onNavigate={onNavigate} />)}
      {message.sources && message.sources.length > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground" aria-label="Web sources">
          {message.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer nofollow" className="flex items-center gap-1.5 hover:text-ink hover:underline">
                <Globe className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{source.title}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AssistantPanel({ owner, open, onClose }: { owner: string; open: boolean; onClose: () => void }) {
  const { data: settings } = useStoreSettings();
  const { messages, draft, send, retry, stop, restart } = useAssistant(owner);
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  /** Follow new text, unless the customer scrolled up to read. */
  const following = useRef(true);

  const storeName = settings?.storeName ?? "ZenGadget";
  const lastMessage = messages.at(-1);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open && following.current) log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [open, messages, draft]);

  // On a phone the chat covers the page, so following a link has to uncover it.
  const onNavigate = () => {
    if (window.matchMedia("(max-width: 639px)").matches) onClose();
  };

  const submit = (message: string) => {
    if (!message.trim() || draft) return;
    following.current = true;
    send(message.trim());
    setText("");
  };

  return (
    <section
      role="dialog"
      aria-label={`${storeName} assistant`}
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-card duration-200 animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none sm:inset-auto sm:right-6 sm:bottom-24 sm:z-40 sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-96 sm:rounded-3xl sm:border sm:shadow-lift [&[hidden]]:hidden"
    >
      <header className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10">
          {/* The artwork is tiny and already optimised; an uploaded logo has unknown dimensions. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={settings?.logo || "/brand/mark-light.png"} alt="" className="size-7 object-contain" />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-sm font-bold">{storeName} Assistant</h2>
        {messages.length > 0 && (
          <button
            type="button"
            className={HEADER_BUTTON}
            onClick={() => {
              restart();
              input.current?.focus();
            }}
            aria-label="Start a new chat"
          >
            <RotateCcw className="size-4" />
          </button>
        )}
        <button type="button" className={HEADER_BUTTON} onClick={onClose} aria-label="Close the assistant">
          <X className="size-5" />
        </button>
      </header>

      <div
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4"
      >
        <div className={cn(BUBBLE, "rounded-bl-md bg-muted")}>
          <p>Hi! 👋 I can help you find a gadget, explain delivery and returns, or check your orders. What do you need?</p>
        </div>
        {messages.length === 0 && !draft && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => submit(suggestion)}
                className="cursor-pointer rounded-full border border-brand/60 bg-brand-soft px-3 py-1.5 text-left text-[13px] font-semibold text-brand-ink transition outline-none hover:bg-brand hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        {messages.map((message) => (
          <Message
            key={message.id}
            message={message}
            onNavigate={onNavigate}
            onRetry={message.failed && message === lastMessage && !draft ? retry : undefined}
          />
        ))}
        {draft && (
          <div className={cn(BUBBLE, "rounded-bl-md bg-muted")}>
            {draft.text ? (
              <ChatText text={draft.text} writing onNavigate={onNavigate} />
            ) : (
              <p className="flex items-center gap-2 text-muted-foreground">
                <span className="flex gap-1" aria-hidden="true">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      style={{ animationDelay: `${delay}ms` }}
                      className="size-1.5 animate-bounce rounded-full bg-brand motion-reduce:animate-none"
                    />
                  ))}
                </span>
                {STEPS[draft.step] ?? STEPS.thinking}
              </p>
            )}
          </div>
        )}
      </div>
      {/* Screen readers hear each finished answer once, not every piece of it. */}
      <p className="sr-only" aria-live="polite">
        {draft ? STEPS[draft.step] : lastMessage?.role === "assistant" ? lastMessage.text.replace(/\]\([^)]*\)|[[*]/g, "") : ""}
      </p>

      <form
        className="border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <div className="flex items-end gap-2 rounded-2xl border bg-background p-1.5 pl-3.5 transition focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
          <textarea
            ref={input}
            value={text}
            rows={1}
            maxLength={MAX_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter, and Enter while composing Bangla, do not.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit(text);
              }
            }}
            placeholder="Ask anything…"
            aria-label="Your message"
            className="field-sizing-content max-h-28 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          {draft ? (
            <Button type="button" size="icon" variant="dark" className="rounded-xl" onClick={stop} aria-label="Stop the answer">
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon" className="rounded-xl" disabled={!text.trim()} aria-label="Send">
              <ArrowUp />
            </Button>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          AI can make mistakes.{" "}
          {settings?.whatsapp && (
            <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noreferrer" className="font-semibold text-brand-ink hover:underline">
              Talk to a person on WhatsApp
            </a>
          )}
        </p>
      </form>
    </section>
  );
}
