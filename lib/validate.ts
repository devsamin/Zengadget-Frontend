export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Bangladeshi mobile: 01XXXXXXXXX, with an optional +88 prefix. */
export const isBdPhone = (v: string) => /^(\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g, ""));

export const normalisePhone = (v: string) => v.replace(/[\s-]/g, "").replace(/^\+?88/, "");

export type Errors<T> = Partial<Record<keyof T, string>>;

/** Moves focus to the first field marked invalid once React has painted it. */
export function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
