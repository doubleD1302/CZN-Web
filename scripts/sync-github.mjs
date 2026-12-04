/**
 * Build-time / CI sync script for Chaos Zero Nightmare Viet Hoa Web Portal.
 *
 * Fetches live release metadata from GitHub Releases (`doubleD1302/CZN-VH`),
 * decodes signed `windows-channel.json` and `localadb-channel.json` payloads,
 * cross-checks SHA-256 digests against GitHub Release API assets, and writes
 * `public/data/github-snapshot.json` for zero-flicker initial load + offline fallback.
 *
 * Note: At runtime in the browser, the web app ALWAYS live-syncs directly against
 * the GitHub Releases API (`releases-1.0` / `latest`) so new versions appear
 * automatically without rebuilding the site.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(WEB_ROOT, 'public', 'data', 'github-snapshot.json');

const REPO = 'doubleD1302/CZN-VH';
const TAG = 'releases-1.0';
const API_TAG_URL = `https://api.github.com/repos/${REPO}/releases/tags/${TAG}`;
const API_LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const ALLOWED_DOWNLOAD_PREFIX = `https://github.com/${REPO}/releases/download/`;

const HEADERS = {
  'User-Agent': 'CZN-VietHoa-Web-Portal-Sync/1.0',
  Accept: 'application/vnd.github+json',
};

// Optional token (GitHub Actions passes secrets.GITHUB_TOKEN) to avoid the
// 60 req/hour unauthenticated limit on shared runners. Only ever sent to
// api.github.com, never to release download hosts.
const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();

function headersFor(url) {
  const isApi = (() => {
    try {
      return new URL(url).hostname === 'api.github.com';
    } catch {
      return false;
    }
  })();
  if (isApi && GITHUB_TOKEN) {
    return { ...HEADERS, Authorization: `Bearer ${GITHUB_TOKEN}` };
  }
  return HEADERS;
}

function compareSemver(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function extractDigestSha256(digest) {
  if (typeof digest !== 'string') return null;
  const m = digest.match(/^sha256:([a-fA-F0-9]{64})$/);
  return m ? m[1].toLowerCase() : null;
}

function pickBestAsset(assets, regex) {
  const matched = [];
  for (const asset of assets || []) {
    if (!asset || typeof asset.name !== 'string') continue;
    const m = asset.name.match(regex);
    if (!m) continue;
    const url = asset.browser_download_url;
    if (typeof url !== 'string' || !url.startsWith(ALLOWED_DOWNLOAD_PREFIX)) continue;
    matched.push({ asset, version: m[1] });
  }
  matched.sort((x, y) => compareSemver(y.version, x.version));
  return matched[0] || null;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: headersFor(url), redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

function decodeSignedEnvelope(envelope, label) {
  if (!envelope || typeof envelope.signed !== 'string') {
    throw new Error(`${label}: missing signed base64 payload`);
  }
  const raw = Buffer.from(envelope.signed, 'base64').toString('utf8');
  return {
    keyId: envelope.key_id || null,
    hasSignature: typeof envelope.signature === 'string' && envelope.signature.length > 32,
    payload: JSON.parse(raw),
  };
}

async function fetchRelease() {
  try {
    return await fetchJson(API_TAG_URL);
  } catch (err) {
    console.warn(`Primary tag ${TAG} failed (${err.message}), trying /releases/latest...`);
    return await fetchJson(API_LATEST_URL);
  }
}

async function main() {
  const release = await fetchRelease();
  const assets = Array.isArray(release.assets) ? release.assets : [];

  const winExe = pickBestAsset(assets, /^CZN_VietHoa_Windows_v?([\d.]+)\.exe$/i);
  const winZip = pickBestAsset(assets, /^CZN_Windows_Translation_v?([\d.]+)\.zip$/i);
  const adbApk = pickBestAsset(assets, /^CZN_VietHoa_LocalADB_v?([\d.]+)\.apk$/i);
  const androidPatch = pickBestAsset(assets, /^CZN_Android_v?([\d.]+)\.cznpatch$/i);

  if (!winExe) throw new Error('Could not find Windows Launcher .exe asset in GitHub release.');
  if (!adbApk) throw new Error('Could not find Android Local ADB .apk asset in GitHub release.');

  // Strictly guarantee Shizuku APK is never selected
  if (!/LocalADB/i.test(adbApk.asset.name)) {
    throw new Error(`Safety guard failed: Android asset is not LocalADB (${adbApk.asset.name})`);
  }

  let winChannel = null;
  let adbChannel = null;

  const winChannelAsset = assets.find((a) => a.name === 'windows-channel.json');
  const adbChannelAsset = assets.find((a) => a.name === 'localadb-channel.json');

  if (winChannelAsset?.browser_download_url) {
    const rawEnv = await fetchJson(winChannelAsset.browser_download_url);
    winChannel = decodeSignedEnvelope(rawEnv, 'windows-channel.json');
  }
  if (adbChannelAsset?.browser_download_url) {
    const rawEnv = await fetchJson(adbChannelAsset.browser_download_url);
    adbChannel = decodeSignedEnvelope(rawEnv, 'localadb-channel.json');
  }

  // Cross-check SHA-256 & version consistency between GitHub Release API and signed channels
  const winApiSha = extractDigestSha256(winExe.asset.digest);
  const winChannelMatches =
    winChannel?.payload?.launcher?.version === winExe.version &&
    typeof winChannel?.payload?.launcher?.url === 'string' &&
    winChannel.payload.launcher.url.endsWith(`/${winExe.asset.name}`);
  const winChSha = winChannelMatches ? winChannel.payload.launcher.sha256 || null : null;
  if (winApiSha && winChSha && winApiSha !== winChSha) {
    console.warn(`WARN: Windows SHA-256 mismatch (API=${winApiSha} vs channel=${winChSha}); preferring live API.`);
  }

  const adbApiSha = extractDigestSha256(adbApk.asset.digest);
  const adbChannelMatches =
    adbChannel?.payload?.app_version === adbApk.version &&
    typeof adbChannel?.payload?.app_url === 'string' &&
    adbChannel.payload.app_url.endsWith(`/${adbApk.asset.name}`);
  const adbChSha = adbChannelMatches ? adbChannel.payload.app_sha256 || null : null;
  if (adbApiSha && adbChSha && adbApiSha !== adbChSha) {
    console.warn(`WARN: LocalADB SHA-256 mismatch (API=${adbApiSha} vs channel=${adbChSha}); preferring live API.`);
  }

  const winZipMatches = Boolean(
    winZip && winChannel?.payload?.translation?.version === winZip.version
  );
  const androidPatchMatches = Boolean(
    androidPatch && adbChannel?.payload?.patch_version === androidPatch.version
  );

  const notice = winChannel?.payload?.notice || adbChannel?.payload?.notice || null;
  const progress = winChannel?.payload?.progress || adbChannel?.payload?.progress || null;

  const activeDates = [
    winExe.asset.updated_at,
    winZip?.asset.updated_at,
    adbApk.asset.updated_at,
    androidPatch?.asset.updated_at,
  ]
    .filter((d) => typeof d === 'string' && !Number.isNaN(Date.parse(d)))
    .sort((a, b) => Date.parse(b) - Date.parse(a));
  const lastUpdatedAt = activeDates[0] || release.published_at || null;

  const translationVersion =
    winZip?.version ||
    androidPatch?.version ||
    winChannel?.payload?.translation?.version ||
    adbChannel?.payload?.patch_version ||
    release.name ||
    '';

  const snapshot = {
    schema: 1,
    repository: REPO,
    tagName: release.tag_name || TAG,
    releaseName: release.name || translationVersion,
    htmlUrl: release.html_url || `https://github.com/${REPO}/releases/tag/${TAG}`,
    publishedAt: release.published_at || null,
    lastUpdatedAt,
    syncedAt: new Date().toISOString(),
    releaseBody: typeof release.body === 'string' ? release.body : '',
    translationVersion,
    snapshotVersion: translationVersion,
    windows: {
      platform: 'windows',
      variant: 'Windows PC',
      version: winExe.version,
      code: winChannelMatches ? (winChannel?.payload?.launcher?.code ?? null) : null,
      fileName: winExe.asset.name,
      downloadUrl: winExe.asset.browser_download_url,
      size: winExe.asset.size,
      sha256: winApiSha || winChSha || null,
      downloadCount: winExe.asset.download_count ?? null,
      updatedAt: winExe.asset.updated_at || null,
      channelSigned: Boolean(winChannel?.hasSignature && winChannelMatches),
      translationPack: winZip
        ? {
            version: winZip.version,
            code: winZipMatches ? (winChannel?.payload?.translation?.code ?? null) : null,
            fileName: winZip.asset.name,
            downloadUrl: winZip.asset.browser_download_url,
            size: winZip.asset.size,
            sha256:
              extractDigestSha256(winZip.asset.digest) ||
              (winZipMatches ? winChannel?.payload?.translation?.sha256 : null) ||
              null,
            downloadCount: winZip.asset.download_count ?? null,
            updatedAt: winZip.asset.updated_at || null,
          }
        : null,
    },
    androidLocalAdb: {
      platform: 'android-localadb',
      variant: 'Android',
      version: adbApk.version,
      code: adbChannelMatches ? (adbChannel?.payload?.app_code ?? null) : null,
      minPatcher: adbChannelMatches ? (adbChannel?.payload?.min_patcher ?? null) : null,
      fileName: adbApk.asset.name,
      downloadUrl: adbApk.asset.browser_download_url,
      size: adbApk.asset.size,
      sha256: adbApiSha || adbChSha || null,
      downloadCount: adbApk.asset.download_count ?? null,
      updatedAt: adbApk.asset.updated_at || null,
      channelSigned: Boolean(adbChannel?.hasSignature && adbChannelMatches),
      translationPack: androidPatch
        ? {
            version: androidPatch.version,
            code: androidPatchMatches ? (adbChannel?.payload?.patch_code ?? null) : null,
            fileName: androidPatch.asset.name,
            downloadUrl: androidPatch.asset.browser_download_url,
            size: androidPatch.asset.size,
            sha256:
              extractDigestSha256(androidPatch.asset.digest) ||
              (androidPatchMatches ? adbChannel?.payload?.patch_sha256 : null) ||
              null,
            downloadCount: androidPatch.asset.download_count ?? null,
            updatedAt: androidPatch.asset.updated_at || null,
          }
        : null,
    },
    notice: notice
      ? {
          enabled: Boolean(notice.enabled),
          id: notice.id || '',
          title: notice.title || '',
          body: notice.body || '',
          updatedAt: notice.updated_at || null,
        }
      : null,
    progress: progress
      ? {
          textApplied: Number(progress.text_applied) || 0,
          storyApplied: Number(progress.story_applied) || 0,
          sourceNeedsReview: Number(progress.source_needs_review) || 0,
        }
      : null,
    translationSnapshotSha256:
      winChannel?.payload?.translation_snapshot_sha256 ||
      adbChannel?.payload?.translation_snapshot_sha256 ||
      null,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

  console.log(`Synced GitHub release ${snapshot.releaseName} (${snapshot.tagName}) -> ${OUTPUT_PATH}`);
  console.log(`  Windows : ${snapshot.windows.fileName} (v${snapshot.windows.version}, ${snapshot.windows.size} B)`);
  console.log(`  LocalADB: ${snapshot.androidLocalAdb.fileName} (v${snapshot.androidLocalAdb.version}, ${snapshot.androidLocalAdb.size} B)`);
  console.log(`  Progress: text=${snapshot.progress?.textApplied ?? 'n/a'}, story=${snapshot.progress?.storyApplied ?? 'n/a'}`);
}

main().catch((err) => {
  console.error('GitHub sync failed:', err);
  process.exit(1);
});
