import type { IconType } from "react-icons";
import {
  IoBarbellOutline,
  IoBedOutline,
  IoCubeOutline,
  IoHeadsetOutline,
  IoRestaurantOutline,
  IoWaterOutline,
} from "react-icons/io5";

const icons: Record<string, IconType> = {
  kitchen: IoRestaurantOutline,
  home: IoBedOutline,
  bath: IoWaterOutline,
  fitness: IoBarbellOutline,
  electronics: IoHeadsetOutline,
};

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = icons[slug] ?? IoCubeOutline;
  return <Icon className={className} aria-hidden />;
}
