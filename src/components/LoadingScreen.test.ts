import { describe, expect, it } from 'vitest';
import {
  computeLoadingTarget,
  describeLoadingStage,
} from './LoadingScreen';

describe('LoadingScreen progress logic', () => {
  it('computes monotonically increasing progress from 14% to 100%', () => {
    const p0 = computeLoadingTarget({ fontsReady: false, heroArtReady: false, dataReady: false });
    const p1 = computeLoadingTarget({ fontsReady: true, heroArtReady: false, dataReady: false });
    const p2 = computeLoadingTarget({ fontsReady: true, heroArtReady: true, dataReady: false });
    const p3 = computeLoadingTarget({ fontsReady: true, heroArtReady: true, dataReady: true });

    expect(p0).toBe(14);
    expect(p1).toBeGreaterThan(p0);
    expect(p2).toBeGreaterThan(p1);
    expect(p3).toBe(100);
  });

  it('produces clean non-tech stage labels free of Shizuku/Local ADB/dev jargon', () => {
    const labels = [
      describeLoadingStage({ fontsReady: false, heroArtReady: false, dataReady: false }),
      describeLoadingStage({ fontsReady: true, heroArtReady: true, dataReady: false }),
      describeLoadingStage({ fontsReady: true, heroArtReady: true, dataReady: true }),
    ];
    expect(labels[2]).toBe('Sẵn sàng');
    for (const label of labels) {
      expect(label).not.toMatch(/shizuku|local\s*adb|api|json|etag|1\s*chạm/i);
    }
  });
});
