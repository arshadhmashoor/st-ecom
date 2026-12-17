import {
  BatteryChargingIcon,
  CameraIcon,
  HeadphonesIcon,
  KeyboardIcon,
  type LucideIcon,
  MemoryStickIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  WatchIcon,
} from "lucide-react"

import type { DepartmentSlug } from "@/config/categories"

export const departmentIcons: Record<DepartmentSlug, LucideIcon> = {
  "phones-tablets": SmartphoneIcon,
  audio: HeadphonesIcon,
  "charging-power": BatteryChargingIcon,
  "cases-protection": ShieldCheckIcon,
  "computer-gaming": KeyboardIcon,
  wearables: WatchIcon,
  storage: MemoryStickIcon,
  "mounts-creator": CameraIcon,
}
