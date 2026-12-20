import {
  Backpack,
  BatteryCharging,
  Cable,
  Camera,
  Gamepad2,
  Headphones,
  House,
  Keyboard,
  type LucideIcon,
  type LucideProps,
  Package,
  Plug,
  Smartphone,
  Speaker,
  Tv,
  Watch,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Headphones,
  Watch,
  BatteryCharging,
  Plug,
  Speaker,
  Keyboard,
  House,
  Camera,
  Backpack,
  Cable,
  Gamepad2,
  Tv,
  Package,
};

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = CATEGORY_ICONS[name] ?? Package;
  return <Icon {...props} />;
}
