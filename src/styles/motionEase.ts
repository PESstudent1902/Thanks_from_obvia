// Exact cubic-bezier evaluator for GSAP ease functions so CSS and GSAP share identical tokens.
function sampleCurve(a: number, b: number, t: number): number {
  const c = 3 * a;
  const bCoeff = 3 * (b - a) - c;
  const aCoeff = 1 - c - bCoeff;
  return ((aCoeff * t + bCoeff) * t + c) * t;
}

function sampleCurveDerivative(a: number, b: number, t: number): number {
  const c = 3 * a;
  const bCoeff = 3 * (b - a) - c;
  const aCoeff = 1 - c - bCoeff;
  return (3 * aCoeff * t + 2 * bCoeff) * t + c;
}

export function createCubicBezierEase(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (progress: number) => number {
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;

    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const xEst = sampleCurve(x1, x2, t) - x;
      if (Math.abs(xEst) < 1e-5) break;
      const dEst = sampleCurveDerivative(x1, x2, t);
      if (Math.abs(dEst) < 1e-6) break;
      t -= xEst / dEst;
    }

    t = Math.max(0, Math.min(1, t));
    return sampleCurve(y1, y2, t);
  };
}

export const gsapEaseOut = createCubicBezierEase(0.16, 1, 0.3, 1);
export const gsapEaseInOut = createCubicBezierEase(0.76, 0, 0.24, 1);
