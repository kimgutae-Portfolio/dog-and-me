export const HOME_STUDIO_LOCATIONS = ["hero", "gift", "header", "mobile_menu", "mobile_bar", "footer", "quiz"] as const;
export type HomeStudioLocation = (typeof HOME_STUDIO_LOCATIONS)[number];
