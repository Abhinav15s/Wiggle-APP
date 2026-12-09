/**
 * Tactile Haptic Feedback Utility for Mobile Devices
 * Uses navigator.vibrate with sensible fallbacks and micro-durations.
 */
export const triggerHaptic = (style = "light") => {
  if (typeof window === "undefined" || !("vibrate" in navigator)) return;
  // Prevent Chrome user activation intervention if user hasn't interacted with frame yet
  if ("userActivation" in navigator && !navigator.userActivation?.hasBeenActive) {
    return;
  }
  try {
    switch (style) {
      case "selection":
      case "light":
        // Crisp 8ms micro-tap for tab switching, card tap, carousel slide
        navigator.vibrate(8);
        break;
      case "medium":
        // 18ms tactile pulse for saving bookmarks, audio toggles
        navigator.vibrate(18);
        break;
      case "heavy":
        // 35ms authoritative impact for modal open/close, category switch
        navigator.vibrate(35);
        break;
      case "success":
        // Double micro-pulse [10ms, 40ms pause, 12ms]
        navigator.vibrate([10, 40, 12]);
        break;
      case "warning":
        // [20ms, 60ms pause, 20ms]
        navigator.vibrate([20, 60, 20]);
        break;
      case "error":
        // Triple alert pulse
        navigator.vibrate([30, 50, 30, 50, 30]);
        break;
      default:
        navigator.vibrate(10);
    }
  } catch {
    // Graceful ignore if unsupported or blocked by browser policy
  }
};
