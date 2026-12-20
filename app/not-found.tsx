import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/states";

export default function NotFound() {
  return (
    <main className="container-page grid min-h-screen place-items-center">
      <EmptyState icon={SearchX} title="Page not found" description="The page you were looking for does not exist." action={{ label: "Back to home", href: "/" }} className="w-full max-w-lg" />
    </main>
  );
}
