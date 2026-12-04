import { describe, expect, it } from 'vitest';
import {
  ALLOWED_DOWNLOAD_PREFIX,
  compareSemver,
  extractDigestSha256,
  isSafeHttpsUrl,
  parseGitHubRelease,
  parsePublicNoticeLines,
  parseReleaseNotes,
  syncWithGitHub,
  tokenizeSafeInlineText,
} from './githubSync';
import type { GitHubApiRelease } from '../types/release';

const MOCK_RELEASE: GitHubApiRelease = {
  tag_name: 'releases-1.0',
  name: '2.2',
  html_url: 'https://github.com/doubleD1302/CZN-VH/releases/tag/releases-1.0',
  published_at: '2026-10-15T16:20:31Z',
  body: 'Bản cập nhật Việt hóa 2.2:\n\n- Bản dịch 2.2: Cập nhật đầy đủ Dahlia và Chương 6.\n- Ứng dụng Android 1.9.9 (Local ADB): Giao diện mới.',
  assets: [
    {
      name: 'V1.9.9_CZN.apk',
      size: 127093915,
      download_count: 4,
      updated_at: '2026-12-03T18:52:56Z',
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/V1.9.9_CZN.apk`,
      digest: 'sha256:' + 'a'.repeat(64),
    },
    {
      name: 'CZN_VietHoa_LocalADB_v1.9.9.apk',
      size: 134892371,
      download_count: 8,
      updated_at: '2026-12-03T18:53:25Z',
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_LocalADB_v1.9.9.apk`,
      digest: 'sha256:' + 'b'.repeat(64),
    },
    {
      name: 'CZN_VietHoa_Windows_2.1.27.exe',
      size: 105720832,
      download_count: 4,
      updated_at: '2026-12-03T18:52:26Z',
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_Windows_2.1.27.exe`,
      digest: 'sha256:' + 'c'.repeat(64),
    },
    {
      name: 'CZN_Windows_Translation_v2.2.zip',
      size: 53949525,
      download_count: 4,
      updated_at: '2026-12-03T18:52:09Z',
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_Windows_Translation_v2.2.zip`,
      digest: 'sha256:' + 'd'.repeat(64),
    },
    {
      name: 'CZN_Android_v2.2.cznpatch',
      size: 39546047,
      download_count: 8,
      updated_at: '2026-12-03T18:51:58Z',
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_Android_v2.2.cznpatch`,
      digest: 'sha256:' + 'e'.repeat(64),
    },
    {
      name: 'windows-channel.json',
      size: 5350,
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/windows-channel.json`,
    },
    {
      name: 'localadb-channel.json',
      size: 5302,
      browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/localadb-channel.json`,
    },
  ],
};

describe('githubSync', () => {
  it('compares multi-digit semver correctly', () => {
    expect(compareSemver('2.1.27', '2.1.9')).toBeGreaterThan(0);
    expect(compareSemver('1.10.0', '1.9.9')).toBeGreaterThan(0);
    expect(compareSemver('2.2', '2.2.0')).toBe(0);
  });

  it('extracts valid lowercase SHA-256 digests and rejects invalid formats', () => {
    const valid = 'sha256:' + 'AB'.repeat(32);
    expect(extractDigestSha256(valid)).toBe('ab'.repeat(32));
    expect(extractDigestSha256('sha256:short')).toBeNull();
    expect(extractDigestSha256(undefined)).toBeNull();
  });

  it('selects Windows EXE and Android Local ADB APK while strictly ignoring Shizuku APK', () => {
    const parsed = parseGitHubRelease(MOCK_RELEASE);
    expect(parsed.windows.fileName).toBe('CZN_VietHoa_Windows_2.1.27.exe');
    expect(parsed.windows.version).toBe('2.1.27');
    expect(parsed.windows.sha256).toBe('c'.repeat(64));
    expect(parsed.windows.translationPack?.fileName).toBe('CZN_Windows_Translation_v2.2.zip');

    expect(parsed.androidLocalAdb.fileName).toBe('CZN_VietHoa_LocalADB_v1.9.9.apk');
    expect(parsed.androidLocalAdb.version).toBe('1.9.9');
    expect(parsed.androidLocalAdb.sha256).toBe('b'.repeat(64));
    expect(parsed.androidLocalAdb.fileName).not.toContain('V1.9.9_CZN');
    expect(parsed.androidLocalAdb.translationPack?.fileName).toBe('CZN_Android_v2.2.cznpatch');
  });

  it('throws instead of falling back to Shizuku APK if LocalADB APK is missing', () => {
    const shizukuOnly: GitHubApiRelease = {
      ...MOCK_RELEASE,
      assets: MOCK_RELEASE.assets?.filter((a) => !a.name.includes('LocalADB')),
    };
    expect(() => parseGitHubRelease(shizukuOnly)).toThrow(/Local ADB/i);
  });

  it('picks the highest semver when multiple versions exist in release assets', () => {
    const multi: GitHubApiRelease = {
      ...MOCK_RELEASE,
      assets: [
        ...(MOCK_RELEASE.assets ?? []),
        {
          name: 'CZN_VietHoa_Windows_2.1.30.exe',
          size: 106000000,
          browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_Windows_2.1.30.exe`,
          digest: 'sha256:' + 'f'.repeat(64),
        },
        {
          name: 'CZN_VietHoa_LocalADB_v1.10.0.apk',
          size: 135000000,
          browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_LocalADB_v1.10.0.apk`,
          digest: 'sha256:' + '1'.repeat(64),
        },
      ],
    };
    const parsed = parseGitHubRelease(multi);
    expect(parsed.windows.version).toBe('2.1.30');
    expect(parsed.androidLocalAdb.version).toBe('1.10.0');
  });

  it('rejects untrusted third-party download URLs', () => {
    const spoofed: GitHubApiRelease = {
      ...MOCK_RELEASE,
      assets: MOCK_RELEASE.assets?.map((a) =>
        a.name.includes('LocalADB')
          ? { ...a, browser_download_url: 'https://evil.example.com/CZN_VietHoa_LocalADB_v9.9.9.apk' }
          : a
      ),
    };
    expect(() => parseGitHubRelease(spoofed)).toThrow(/Local ADB/i);
  });

  it('parses release notes safely into intro and labeled bullets while stripping Shizuku/Local ADB labels', () => {
    const rawBody = [
      'Bản cập nhật Việt hóa 2.2:',
      '- Bản dịch 2.2: Cập nhật đầy đủ Dahlia và Chương 6.',
      '- Ứng dụng Android 1.9.10 (Shizuku và Local ADB): Giao diện mới, thu gọn 1 chạm.',
      '- Kết nối Local ADB nhanh: Tự động kết nối lại.',
      '- Vui lòng mở Shizuku và bấm Khởi động lại sau khi cài đặt APK mới.',
    ].join('\n');
    const notes = parseReleaseNotes(rawBody);
    expect(notes.intro).toEqual(['Bản cập nhật Việt hóa 2.2:']);
    expect(notes.bullets).toEqual([
      { label: 'Bản dịch 2.2', text: 'Cập nhật đầy đủ Dahlia và Chương 6.' },
      { label: 'Ứng dụng Android 1.9.10', text: 'Giao diện mới, thu gọn nhanh.' },
      { label: 'Kết nối Gỡ lỗi không dây nhanh', text: 'Tự động kết nối lại.' },
    ]);
    const joined = JSON.stringify(notes);
    expect(joined).not.toMatch(/shizuku|local\s*adb|1\s*chạm/i);

    const noticeLines = parsePublicNoticeLines(
      'Bản 2.2 đã sẵn sàng.\n• Vui lòng mở Shizuku và bấm Khởi động lại.\n• Chọn 日本語 trong game.'
    );
    expect(noticeLines).toEqual(['Bản 2.2 đã sẵn sàng.', '• Chọn 日本語 trong game.']);
  });

  it('uses max active asset updated_at instead of stale rolling release published_at', () => {
    const parsed = parseGitHubRelease(MOCK_RELEASE);
    expect(parsed.publishedAt).toBe('2026-10-15T16:20:31Z');
    expect(parsed.lastUpdatedAt).toBe('2026-12-03T18:53:25Z');
  });

  it('never reuses stale baseline SHA-256 or code when live GitHub asset version changes', () => {
    const baseline = parseGitHubRelease(MOCK_RELEASE);
    baseline.snapshotVersion = '2.2';
    baseline.windows.code = 20127;
    baseline.androidLocalAdb.code = 10909;
    baseline.androidLocalAdb.minPatcher = 10909;
    baseline.translationSnapshotSha256 = '9'.repeat(64);

    const newerRelease: GitHubApiRelease = {
      ...MOCK_RELEASE,
      name: '2.3',
      assets: [
        {
          name: 'CZN_VietHoa_Windows_2.1.28.exe',
          size: 106000000,
          updated_at: '2026-12-10T10:00:00Z',
          browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_Windows_2.1.28.exe`,
          digest: null,
        },
        {
          name: 'CZN_VietHoa_LocalADB_v1.9.10.apk',
          size: 136000000,
          updated_at: '2026-12-10T10:01:00Z',
          browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_VietHoa_LocalADB_v1.9.10.apk`,
          digest: null,
        },
        {
          name: 'CZN_Windows_Translation_v2.3.zip',
          size: 55000000,
          updated_at: '2026-12-10T09:59:00Z',
          browser_download_url: `${ALLOWED_DOWNLOAD_PREFIX}releases-1.0/CZN_Windows_Translation_v2.3.zip`,
          digest: null,
        },
      ],
    };

    const parsed = parseGitHubRelease(newerRelease, baseline);
    expect(parsed.windows.version).toBe('2.1.28');
    expect(parsed.windows.sha256).toBeNull();
    expect(parsed.windows.code).toBeNull();
    expect(parsed.androidLocalAdb.version).toBe('1.9.10');
    expect(parsed.androidLocalAdb.sha256).toBeNull();
    expect(parsed.androidLocalAdb.code).toBeNull();
    expect(parsed.androidLocalAdb.minPatcher).toBeNull();
    expect(parsed.translationSnapshotSha256).toBeNull();
    expect(parsed.snapshotVersion).toBe('2.2');
    expect(parsed.translationVersion).toBe('2.3');
  });

  it('neutralizes XSS payloads and unsafe URL schemes in release/notice text', () => {
    expect(isSafeHttpsUrl('https://github.com/doubleD1302/CZN-VH')).toBe(true);
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpsUrl('http://insecure.example.com')).toBe(false);

    const malicious =
      'Xem [Bấm đây](javascript:alert(1)) hoặc <img src=x onerror=alert(1)> và https://github.com/doubleD1302/CZN-VH/releases/latest.';
    const tokens = tokenizeSafeInlineText(malicious);

    const links = tokens.filter((t) => t.type === 'link');
    expect(links).toHaveLength(1);
    expect(links[0]).toEqual({
      type: 'link',
      label: 'https://github.com/doubleD1302/CZN-VH/releases/latest',
      href: 'https://github.com/doubleD1302/CZN-VH/releases/latest',
    });
    expect(tokens.some((t) => t.type === 'link' && t.href.startsWith('javascript:'))).toBe(false);
  });

  it('syncWithGitHub returns live data on HTTP 200 and falls back to baseline on 403 rate limit or network failure', async () => {
    const baseline = parseGitHubRelease(MOCK_RELEASE);
    const liveRes = await syncWithGitHub(baseline, {
      force: true,
      fetchImpl: async () =>
        new Response(JSON.stringify(MOCK_RELEASE), {
          status: 200,
          headers: { ETag: '"etag-1"', 'Content-Type': 'application/json' },
        }),
    });
    expect(liveRes.source).toBe('live');
    expect(liveRes.data.windows.version).toBe('2.1.27');
    expect(liveRes.data.androidLocalAdb.version).toBe('1.9.9');

    const rateLimited = await syncWithGitHub(baseline, {
      force: true,
      fetchImpl: async () => new Response('rate limit exceeded', { status: 403 }),
    });
    expect(rateLimited.source).toBe('snapshot');
    expect(rateLimited.data.windows.fileName).toBe('CZN_VietHoa_Windows_2.1.27.exe');

    const offline = await syncWithGitHub(baseline, {
      force: true,
      fetchImpl: async () => {
        throw new Error('network offline');
      },
    });
    expect(offline.source).toBe('snapshot');
    expect(offline.data.androidLocalAdb.fileName).toBe('CZN_VietHoa_LocalADB_v1.9.9.apk');
  });
});
