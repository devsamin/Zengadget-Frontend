import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "./field";
import { Logo } from "./logo";

/** The look of every sign-in style page, for shoppers and for the admin: logo, title, then the form. */
export function AuthBody({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 sm:px-10">
      <Logo />
      <h1 className="mt-8 text-center text-xl font-bold sm:text-2xl">{title}</h1>
      <p className="mt-1.5 max-w-80 text-center text-sm text-balance text-muted-foreground">{subtitle}</p>
      <div className="mt-8 w-full max-w-80">{children}</div>
    </div>
  );
}

type AuthFieldProps = Omit<React.ComponentProps<typeof Input>, "id" | "className"> & { label: string; error?: string; hint?: string };

/** A small label over a single line, instead of the store's boxed fields. */
export function AuthField({ label, error, hint, ...input }: AuthFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} className="space-y-0.5 [&_label]:text-xs [&_label]:font-medium [&_label]:text-muted-foreground">
      {(p) => (
        <Input
          {...p}
          {...input}
          className="rounded-none border-0 border-b bg-transparent px-0 text-base font-semibold placeholder:font-normal autofill:shadow-[inset_0_0_0_99px_var(--background)] focus-visible:border-brand-ink focus-visible:shadow-[0_1px_0_0_var(--brand-ink)] focus-visible:ring-0 aria-invalid:ring-0 md:text-[0.9375rem]"
        />
      )}
    </Field>
  );
}

export function AuthSubmit(props: React.ComponentProps<typeof Button>) {
  return <Button type="submit" size="lg" variant="dark" className="mx-auto mt-8 flex w-fit min-w-52 rounded-full" {...props} />;
}
