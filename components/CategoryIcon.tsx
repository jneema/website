import type { IconType } from "react-icons";
import {
  IoBarbellOutline,
  IoBasketOutline,
  IoBedOutline,
  IoBookOutline,
  IoBuildOutline,
  IoCarOutline,
  IoCubeOutline,
  IoDesktopOutline,
  IoFastFoodOutline,
  IoFlowerOutline,
  IoFootballOutline,
  IoGameControllerOutline,
  IoGiftOutline,
  IoHeadsetOutline,
  IoHomeOutline,
  IoLeafOutline,
  IoMedkitOutline,
  IoPawOutline,
  IoPhonePortraitOutline,
  IoRestaurantOutline,
  IoShirtOutline,
  IoSparklesOutline,
  IoWatchOutline,
  IoWaterOutline,
  IoWineOutline,
} from "react-icons/io5";

// Icons a category can use. Admin picks one by name; unknown names fall back to a box.
export const categoryIcons: Record<string, { icon: IconType; label: string }> =
  {
    cube: { icon: IoCubeOutline, label: "Box" },
    restaurant: { icon: IoRestaurantOutline, label: "Kitchen" },
    bed: { icon: IoBedOutline, label: "Bed" },
    home: { icon: IoHomeOutline, label: "Home" },
    water: { icon: IoWaterOutline, label: "Bath" },
    sparkles: { icon: IoSparklesOutline, label: "Beauty" },
    barbell: { icon: IoBarbellOutline, label: "Fitness" },
    football: { icon: IoFootballOutline, label: "Sports" },
    headset: { icon: IoHeadsetOutline, label: "Audio" },
    phone: { icon: IoPhonePortraitOutline, label: "Phones" },
    desktop: { icon: IoDesktopOutline, label: "Computers" },
    game: { icon: IoGameControllerOutline, label: "Gaming" },
    watch: { icon: IoWatchOutline, label: "Watches" },
    shirt: { icon: IoShirtOutline, label: "Clothing" },
    basket: { icon: IoBasketOutline, label: "Groceries" },
    food: { icon: IoFastFoodOutline, label: "Food" },
    wine: { icon: IoWineOutline, label: "Drinks" },
    leaf: { icon: IoLeafOutline, label: "Garden" },
    flower: { icon: IoFlowerOutline, label: "Decor" },
    paw: { icon: IoPawOutline, label: "Pets" },
    medkit: { icon: IoMedkitOutline, label: "Health" },
    book: { icon: IoBookOutline, label: "Books" },
    build: { icon: IoBuildOutline, label: "Tools" },
    car: { icon: IoCarOutline, label: "Auto" },
    gift: { icon: IoGiftOutline, label: "Gifts" },
  };

export function CategoryIcon({
  icon,
  className,
}: {
  icon?: string;
  className?: string;
}) {
  const Icon = categoryIcons[icon ?? ""]?.icon ?? IoCubeOutline;
  return <Icon className={className} aria-hidden />;
}
