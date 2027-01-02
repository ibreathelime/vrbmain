export const APP_ENGAGEMENT_EVENT = "vrbania:engagement";

export function notifyAppEngagement() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(APP_ENGAGEMENT_EVENT));
  }
}
