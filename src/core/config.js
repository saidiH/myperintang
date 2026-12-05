// Engine and app configuration per SDDD Table 5. Tunable only against fixture metrics.
export const config = Object.freeze({
  // Conditioning
  targetLongEdge: 1000,
  // Framing pre-check
  minRegionFraction: 0.08,
  maxRegionFraction: 0.60,
  minElongation: 2.5,
  contrastThreshold: 0.10,
  // Localisation
  darkThreshold: 0.45,
  // Segmentation
  scanLineCount: 9,
  bandBodyDistance: 0.12,     // colour distance beyond which a pixel is "band" vs "body"
  // Classification
  confidenceFloor: 0.55,
  ambiguityMargin: 0.12,
  specularValue: 0.92,
  // Decoding / E-series
  eSeriesDeviationWarn: 0.10, // warn when > 10% from every standard series
});
