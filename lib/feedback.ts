import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/errors";

/** Runs a service call and reports the outcome. Resolves to false when it failed. */
export async function run(action: () => unknown | Promise<unknown>, success?: string) {
  try {
    await action();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    toast.error(getApiErrorMessage(error, "Something went wrong. Please try again."));
    return false;
  }
}
