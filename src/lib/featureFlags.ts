/**
 * Feature flags for staged product capabilities.
 * Forecasting & prediction-market UI stays hidden unless explicitly enabled via
 * `VITE_FEATURE_FORECASTING=true`.
 */
export const FEATURE_FORECASTING =
  import.meta.env["VITE_FEATURE_FORECASTING"] === "true";
