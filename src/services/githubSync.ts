import type {
  GitHubApiAsset,
  GitHubApiRelease,
  PackArtifact,
  PlatformArtifact,
  PortalReleaseData,
  SyncSource,
} from '../types/release';

export const GITHUB_REPO = 'doubleD1302/CZN-VH';
export const GITHUB_ROLLING_TAG = 'releases-1.0';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases/latest`;
export const GITHUB_API_TAG_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/tags/${GITHUB_ROLLING_TAG}`;
export const GITHUB_API_LATEST_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const ALLOWED_DOWNLOAD_PREFIX = `https://github.com/${GITHUB_REPO}/releases/download/`;

const CACHE_KEY = 'czn_portal_github_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CachedReleaseRecord {
  etag: string | null;
  fetchedAt: number;
  release: GitHubApiRelease;
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function extractDigestSha256(digest?: string | null): string | null {
  if (!digest) return null;
  const match = digest.match(/^sha256:([a-fA-F0-9]{64})$/);
  return match ? match[1].toLowerCase() : null;
}

export function isTrustedDownloadUrl(url: string): boolean {
  return typeof url === 'string' && url.startsWith(ALLOWED_DOWNLOAD_PREFIX);
}

interface MatchedAsset {
  asset: GitHubApiAsset;
  version: string;
}

export function pickHighestMatchingAsset(
  assets: GitHubApiAsset[],
  pattern: RegExp,
  excludePattern?: RegExp
): MatchedAsset | null {
  const candidates: MatchedAsset[] = [];
  for (const asset of assets) {
    if (!asset || typeof asset.name !== 'string') continue;
    if (excludePattern && excludePattern.test(asset.name)) continue;
    const match = asset.name.match(pattern);
    if (!match) continue;
    if (!isTrustedDownloadUrl(asset.browser_download_url)) continue;
    candidates.push({ asset, version: match[1] });
  }
  candidates.sort((a, b) => compareSemver(b.version, a.version));
  return candidates[0] ?? null;
}

/**
 * Parses a live GitHub Releases API response into structured Windows & Android Local ADB
 * download artifacts, strictly excluding Shizuku APK (`V*_CZN.apk`) from Android Local ADB.
 */
export function parseGitHubRelease(
  release: GitHubApiRelease,
  baseline: PortalReleaseData | null = null
): PortalReleaseData {
  const assets = Array.isArray(release.assets) ? release.assets : [];

  const winExe =
    pickHighestMatchingAsset(assets, /^CZN_VietHoa_Windows_v?([\d.]+)\.exe$/i) ??
    pickHighestMatchingAsset(
      assets,
      /Windows[_-]?v?([\d.]+)\.exe$/i,
      /Maintainer|Notice_Manager/i
    );

  const winZip = pickHighestMatchingAsset(
    assets,
    /^CZN_Windows_Translation_v?([\d.]+)\.zip$/i
  );

  // Strictly match Local ADB APK only; explicitly exclude Shizuku (V*_CZN.apk)
  const adbApk = pickHighestMatchingAsset(
    assets,
    /^CZN_VietHoa_LocalADB_v?([\d.]+)\.apk$/i,
    /^V[\d.]+_CZN\.apk$/i
  );

  const androidPatch = pickHighestMatchingAsset(
    assets,
    /^CZN_Android_v?([\d.]+)\.cznpatch$/i
  );

  const buildPack = (
    matched: MatchedAsset | null,
    fallback: PackArtifact | null
  ): PackArtifact | null => {
    if (!matched) return fallback;
    const sameAsBaseline = fallback?.fileName === matched.asset.name;
    return {
      version: matched.version,
      code: sameAsBaseline ? fallback.code : null,
      fileName: matched.asset.name,
      downloadUrl: matched.asset.browser_download_url,
      size: matched.asset.size,
      sha256:
        extractDigestSha256(matched.asset.digest) ??
        (sameAsBaseline ? fallback.sha256 : null),
      downloadCount: matched.asset.download_count ?? null,
      updatedAt: matched.asset.updated_at ?? null,
    };
  };

  if (!winExe && !baseline?.windows) {
    throw new Error('Không tìm thấy tệp Windows Launcher (.exe) trong GitHub Release.');
  }
  if (!adbApk && !baseline?.androidLocalAdb) {
    throw new Error('Không tìm thấy tệp Android Local ADB (.apk) trong GitHub Release.');
  }

  const winSameAsBase = Boolean(
    winExe && baseline?.windows && baseline.windows.fileName === winExe.asset.name
  );
  const windows: PlatformArtifact = winExe
    ? {
        platform: 'windows',
        variant: 'Windows PC (STOVE)',
        version: winExe.version,
        code: winSameAsBase ? baseline!.windows.code : null,
        fileName: winExe.asset.name,
        downloadUrl: winExe.asset.browser_download_url,
        size: winExe.asset.size,
        sha256:
          extractDigestSha256(winExe.asset.digest) ??
          (winSameAsBase ? baseline!.windows.sha256 : null),
        downloadCount: winExe.asset.download_count ?? null,
        updatedAt: winExe.asset.updated_at ?? null,
        channelSigned: assets.some((a) => a.name === 'windows-channel.json'),
        translationPack: buildPack(winZip, baseline?.windows.translationPack ?? null),
      }
    : baseline!.windows;

  const adbSameAsBase = Boolean(
    adbApk &&
      baseline?.androidLocalAdb &&
      baseline.androidLocalAdb.fileName === adbApk.asset.name
  );
  const androidLocalAdb: PlatformArtifact = adbApk
    ? {
        platform: 'android-localadb',
        variant: 'Android',
        version: adbApk.version,
        code: adbSameAsBase ? baseline!.androidLocalAdb.code : null,
        minPatcher: adbSameAsBase ? baseline!.androidLocalAdb.minPatcher : null,
        fileName: adbApk.asset.name,
        downloadUrl: adbApk.asset.browser_download_url,
        size: adbApk.asset.size,
        sha256:
          extractDigestSha256(adbApk.asset.digest) ??
          (adbSameAsBase ? baseline!.androidLocalAdb.sha256 : null),
        downloadCount: adbApk.asset.download_count ?? null,
        updatedAt: adbApk.asset.updated_at ?? null,
        channelSigned: assets.some((a) => a.name === 'localadb-channel.json'),
        translationPack: buildPack(
          androidPatch,
          baseline?.androidLocalAdb.translationPack ?? null
        ),
      }
    : baseline!.androidLocalAdb;

  const translationVersion =
    winZip?.version ??
    androidPatch?.version ??
    release.name?.trim() ??
    baseline?.translationVersion ??
    '';

  const activeUpdatedDates = [
    windows.updatedAt,
    windows.translationPack?.updatedAt,
    androidLocalAdb.updatedAt,
    androidLocalAdb.translationPack?.updatedAt,
  ]
    .filter((d): d is string => typeof d === 'string' && !Number.isNaN(Date.parse(d)))
    .sort((a, b) => Date.parse(b) - Date.parse(a));

  const lastUpdatedAt =
    activeUpdatedDates[0] ?? baseline?.lastUpdatedAt ?? release.published_at ?? null;

  const sameTranslationAsSnapshot = Boolean(
    baseline?.snapshotVersion && baseline.snapshotVersion === translationVersion
  );

  return {
    schema: 1,
    repository: GITHUB_REPO,
    tagName: release.tag_name || GITHUB_ROLLING_TAG,
    releaseName: release.name?.trim() || translationVersion,
    htmlUrl: isSafeHttpsUrl(release.html_url) ? release.html_url! : GITHUB_RELEASES_URL,
    publishedAt: release.published_at ?? baseline?.publishedAt ?? null,
    lastUpdatedAt,
    syncedAt: new Date().toISOString(),
    releaseBody:
      typeof release.body === 'string' && release.body.trim().length > 0
        ? release.body
        : baseline?.releaseBody ?? '',
    translationVersion,
    snapshotVersion: baseline?.snapshotVersion ?? null,
    windows,
    androidLocalAdb,
    notice: baseline?.notice ?? null,
    progress: baseline?.progress ?? null,
    translationSnapshotSha256: sameTranslationAsSnapshot
      ? baseline?.translationSnapshotSha256 ?? null
      : null,
  };
}

export function isSafeHttpsUrl(url?: string | null): boolean {
  if (typeof url !== 'string' || url.trim().length === 0) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export type SafeInlineToken =
  | { type: 'text'; text: string }
  | { type: 'link'; label: string; href: string };

/**
 * Safely splits plain text containing Markdown `[label](url)` or bare `https://...` URLs
 * into text and verified `https://` link tokens. Rejects `javascript:`, `data:`, and raw HTML.
 */
export function tokenizeSafeInlineText(input: string): SafeInlineToken[] {
  const tokens: SafeInlineToken[] = [];
  const regex = /\[([^\]]+)\]\(([^)\s]+)\)|(https:\/\/[^\s<>()]+[^\s<>().,;!?])/g;
  let lastIndex = 0;

  for (const match of input.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: 'text', text: input.slice(lastIndex, start) });
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1];
      const href = match[2];
      if (isSafeHttpsUrl(href)) {
        tokens.push({ type: 'link', label, href });
      } else {
        // Unsafe scheme (e.g. javascript:, data:) degraded to harmless plain text
        tokens.push({ type: 'text', text: label });
      }
    } else if (match[3] !== undefined) {
      const href = match[3];
      if (isSafeHttpsUrl(href)) {
        tokens.push({ type: 'link', label: href, href });
      } else {
        tokens.push({ type: 'text', text: href });
      }
    }
    lastIndex = start + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', text: input.slice(lastIndex) });
  }
  return tokens;
}

export interface ParsedReleaseNotes {
  intro: string[];
  bullets: Array<{ label: string | null; text: string }>;
}

/**
 * Cleans repository-wide Android variant mentions (Shizuku / Local ADB) for
 * public display on this portal, without changing underlying asset selection.
 */
export function stripAndroidVariantJargon(text: string): string {
  return text
    .replace(/\s*\((?:Shizuku\s*(?:&|và)\s*Local\s*ADB|Local\s*ADB\s*(?:&|và)\s*Shizuku|Shizuku|Local\s*ADB)\)/gi, '')
    .replace(/\bLocal\s*ADB\b/gi, 'Gỡ lỗi không dây')
    .replace(/\b(?:tự\s+động\s+)?(?:1|một)\s*chạm\b/gi, 'nhanh')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function isShizukuOnlyInstruction(line: string): boolean {
  return /shizuku/i.test(line);
}

/**
 * Pure text parser for GitHub Release body (zero HTML injection / XSS safe).
 * Strips Shizuku-only restart reminders and parenthetical variant labels so
 * readers on this site only see notes relevant to the builds offered here.
 */
export function parseReleaseNotes(body: string): ParsedReleaseNotes {
  const intro: string[] = [];
  const bullets: Array<{ label: string | null; text: string }> = [];

  const lines = (body || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const line of lines) {
    if (/^[-*•]\s+/.test(line)) {
      const cleaned = stripAndroidVariantJargon(
        line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '')
      );
      if (!cleaned || isShizukuOnlyInstruction(cleaned)) continue;
      const colonIdx = cleaned.indexOf(':');
      if (colonIdx > 0 && colonIdx <= 48) {
        bullets.push({
          label: cleaned.slice(0, colonIdx).trim(),
          text: cleaned.slice(colonIdx + 1).trim(),
        });
      } else {
        bullets.push({ label: null, text: cleaned });
      }
    } else {
      const cleaned = stripAndroidVariantJargon(
        line.replace(/^#+\s*/, '').replace(/\*\*/g, '')
      );
      if (!cleaned || isShizukuOnlyInstruction(cleaned)) continue;
      intro.push(cleaned);
    }
  }

  return { intro, bullets };
}

/**
 * Filters community notice lines cleanly, removing Shizuku-only notes while
 * preserving the rest of the maintainer's message verbatim.
 */
export function parsePublicNoticeLines(body: string): string[] {
  return (body || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => stripAndroidVariantJargon(line.trim()))
    .filter((line) => line.length > 0 && !isShizukuOnlyInstruction(line));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return `${mb.toFixed(1)} MB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatViNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('vi-VN').format(value);
}

export function formatViDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function detectVisitorPlatform(): 'windows' | 'android' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows/i.test(ua)) return 'windows';
  return 'other';
}

function readCache(): CachedReleaseRecord | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleaseRecord;
    if (!parsed || typeof parsed.fetchedAt !== 'number' || !parsed.release) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(record: CachedReleaseRecord): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

export async function loadBaselineSnapshot(): Promise<PortalReleaseData | null> {
  try {
    const res = await fetch('./data/github-snapshot.json', { cache: 'no-cache' });
    if (!res.ok) return null;
    return (await res.json()) as PortalReleaseData;
  } catch {
    return null;
  }
}

export interface LiveSyncResult {
  data: PortalReleaseData;
  source: SyncSource;
  notModified: boolean;
  checkedAt: string;
}

/**
 * Syncs directly with GitHub Releases API in the browser using ETag conditional requests
 * so 304 responses preserve rate limits, falling back cleanly to localStorage cache or
 * the build-time snapshot when offline or rate-limited.
 */
export async function syncWithGitHub(
  baseline: PortalReleaseData | null,
  options: { force?: boolean; fetchImpl?: typeof fetch } = {}
): Promise<LiveSyncResult> {
  const fetchFn = options.fetchImpl ?? fetch;
  const cached = typeof window !== 'undefined' ? readCache() : null;
  const now = Date.now();
  const checkedAt = new Date(now).toISOString();

  // If cached WITHOUT an ETag and within TTL, avoid burning rate limit
  if (!options.force && cached && !cached.etag && now - cached.fetchedAt < CACHE_TTL_MS) {
    return {
      data: parseGitHubRelease(cached.release, baseline),
      source: 'cached',
      notModified: true,
      checkedAt: new Date(cached.fetchedAt).toISOString(),
    };
  }

  const requestHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (cached?.etag) {
    requestHeaders['If-None-Match'] = cached.etag;
  }

  const endpoints = [GITHUB_API_TAG_URL, GITHUB_API_LATEST_URL];
  let lastError: Error | null = null;

  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      let res: Response;
      try {
        res = await fetchFn(endpoint, {
          headers: requestHeaders,
          signal: controller.signal,
          cache: 'no-store',
        });
      } finally {
        clearTimeout(timer);
      }

      if (res.status === 304 && cached) {
        writeCache({ ...cached, fetchedAt: now });
        return {
          data: parseGitHubRelease(cached.release, baseline),
          source: 'live',
          notModified: true,
          checkedAt,
        };
      }

      if (res.ok) {
        const release = (await res.json()) as GitHubApiRelease;
        const parsed = parseGitHubRelease(release, baseline);
        const etag = res.headers.get('ETag') ?? res.headers.get('etag');
        if (typeof window !== 'undefined') {
          writeCache({ etag, fetchedAt: now, release });
        }
        return {
          data: parsed,
          source: 'live',
          notModified: false,
          checkedAt,
        };
      }

      lastError = new Error(`GitHub API HTTP ${res.status}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  if (cached) {
    return {
      data: parseGitHubRelease(cached.release, baseline),
      source: 'cached',
      notModified: false,
      checkedAt: new Date(cached.fetchedAt).toISOString(),
    };
  }

  if (baseline) {
    return {
      data: baseline,
      source: 'snapshot',
      notModified: false,
      checkedAt: baseline.syncedAt,
    };
  }

  throw lastError ?? new Error('Không thể đồng bộ dữ liệu phiên bản từ GitHub.');
}
