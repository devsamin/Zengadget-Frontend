import { toast } from "sonner";

/** Runs a service call and reports the outcome. Resolves to false when it failed. */
export async function run(action: () => unknown | Promise<unknown>, success?: string) {
  try {
    await action();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    return false;
  }
}
