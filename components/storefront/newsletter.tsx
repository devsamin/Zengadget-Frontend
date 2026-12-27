"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { Form } from "@/components/shared/form";
import { Button } from "@/components/ui/button";
import { run } from "@/lib/feedback";
import { storefrontApi } from "@/services/api/storefront";

export function Newsletter({ title }: { title: string }) {
  const [email, setEmail] = useState("");
  return (
    <section className="rounded-3xl bg-brand-soft px-6 py-10 text-center sm:px-10">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand text-ink">
        <Mail className="size-5" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Flash sale alerts and new arrivals, about twice a month. Unsubscribe whenever you like.
      </p>
      <Form
        className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row"
        onSubmit={async () => {
          if (await run(() => storefrontApi.subscribe(email.trim()), "You're on the list!")) setEmail("");
        }}
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-11 min-w-0 flex-1 rounded-full border border-input bg-white px-5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
        <Button type="submit" variant="dark" size="lg" className="rounded-full">
          Subscribe
        </Button>
      </Form>
    </section>
  );
}
