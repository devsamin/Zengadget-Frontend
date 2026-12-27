"use client";

import { FormPendingContext, usePending } from "@/hooks/use-pending";

/** A form whose submit button shows a spinner, and cannot be pressed again, until `onSubmit` settles. */
export function Form({ onSubmit, ...props }: Omit<React.ComponentProps<"form">, "onSubmit"> & { onSubmit: (event: React.FormEvent<HTMLFormElement>) => unknown }) {
  const [pending, submit] = usePending(onSubmit);
  return (
    <FormPendingContext value={pending}>
      <form
        {...props}
        aria-busy={pending || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          if (!pending) submit(event);
        }}
      />
    </FormPendingContext>
  );
}
