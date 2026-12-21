import rawDesignSystem from "../../design-system.json";

/**
 * Single source of truth derived from root `design-system.json`.
 * Per user instruction, all displayed brand text is rendered in English:
 * "ChitraSetu" and "Every Face, Every Memory."
 */
export const designSystemConfig = rawDesignSystem;

export const BRAND = {
  name: rawDesignSystem.project.brandName, // "ChitraSetu"
  tagline: "Every Face, Every Memory.",
  productType: rawDesignSystem.project.productType,
} as const;

export const LAYOUT_TOKENS = {
  sidebarExpandedWidth: rawDesignSystem.designSystem.layout.sidebar.expandedWidth, // 252
  sidebarCollapsedWidth: rawDesignSystem.designSystem.layout.sidebar.collapsedWidth, // 76
  cardRadius: rawDesignSystem.designSystem.layout.cardRadius, // 14
  controlRadius: rawDesignSystem.designSystem.layout.controlRadius, // 10
  spacingUnit: rawDesignSystem.designSystem.layout.spacingUnit, // 8
  tabletBreakpoint: rawDesignSystem.designSystem.layout.responsiveBreakpoints.tablet, // 1024
  mobileBreakpoint: rawDesignSystem.designSystem.layout.responsiveBreakpoints.mobile, // 640
} as const;

export const THEME_TOKENS = {
  light: rawDesignSystem.designSystem.themes.light,
  dark: rawDesignSystem.designSystem.themes.dark,
} as const;

export type ThemeMode = "light" | "dark";

export const NAVIGATION_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: "LayoutDashboard" },
  { label: "Events", href: "/dashboard/events", icon: "CalendarDays" },
  { label: "Photo Library", href: "/dashboard/library", icon: "Images" },
  { label: "AI Face Search", href: "/dashboard/face-search", icon: "ScanFace" },
  { label: "Album Selection", href: "/dashboard/albums", icon: "BookImage" },
  { label: "Clients", href: "/dashboard/clients", icon: "Users" },
  { label: "Storage", href: "/dashboard/storage", icon: "HardDrive" },
  { label: "Team", href: "/dashboard/team", icon: "UserCog" },
  { label: "Settings", href: "/dashboard/settings", icon: "Settings" },
] as const;

export type NavIconName = (typeof NAVIGATION_ITEMS)[number]["icon"];
