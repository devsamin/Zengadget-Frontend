"use client";

import { MessageCircleMore, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { usePublicSettings } from "@/hooks/queries/use-storefront";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

// Few visitors open the chat, so its code is only fetched when they do.
const AssistantPanel = dynamic(() => import("./assistant-panel").then((m) => m.AssistantPanel));

/** The help button in the bottom right corner of the store, and the chat it opens. */
export function AssistantLauncher() {
  const { data: settings } = usePublicSettings();
  const { user, isLoading } = useAuth();
  const [open, setOpen] = useState(false);
  // Once opened the panel stays mounted, so closing it does not cut off an answer.
  const [opened, setOpened] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  if (!settings?.assistant) return null;
  const owner = user ? String(user.id) : "guest";

  return (
    <div className="print:hidden">
      {opened && !isLoading && (
        <AssistantPanel
          key={owner}
          owner={owner}
          open={open}
          onClose={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      )}
      <button
        ref={button}
        type="button"
        onClick={() => {
          setOpened(true);
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-label={open ? "Close the assistant" : "Ask our shopping assistant"}
        className={cn(
          "fixed right-4 bottom-4 z-40 flex h-14 min-w-14 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white shadow-lift ring-1 ring-white/10 transition outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring sm:right-6 sm:bottom-6",
        )}
      >
        {open ? <X className="size-6 text-brand" /> : <MessageCircleMore className="size-6 text-brand" />}
        {!open && <span className="hidden pr-1 sm:inline">Need help?</span>}
      </button>
    </div>
  );
}
