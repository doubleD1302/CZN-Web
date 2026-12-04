export interface PackArtifact {
  version: string;
  code: number | null;
  fileName: string;
  downloadUrl: string;
  size: number;
  sha256: string | null;
  downloadCount: number | null;
  updatedAt: string | null;
}

export interface PlatformArtifact {
  platform: 'windows' | 'android-localadb';
  variant: string;
  version: string;
  code: number | null;
  minPatcher?: number | null;
  fileName: string;
  downloadUrl: string;
  size: number;
  sha256: string | null;
  downloadCount: number | null;
  updatedAt: string | null;
  channelSigned: boolean;
  translationPack: PackArtifact | null;
}

export interface CommunityNotice {
  enabled: boolean;
  id: string;
  title: string;
  body: string;
  updatedAt: string | null;
}

export interface TranslationProgress {
  textApplied: number;
  storyApplied: number;
  sourceNeedsReview: number;
}

export interface PortalReleaseData {
  schema: number;
  repository: string;
  tagName: string;
  releaseName: string;
  htmlUrl: string;
  publishedAt: string | null;
  lastUpdatedAt: string | null;
  syncedAt: string;
  releaseBody: string;
  translationVersion: string;
  snapshotVersion: string | null;
  windows: PlatformArtifact;
  androidLocalAdb: PlatformArtifact;
  notice: CommunityNotice | null;
  progress: TranslationProgress | null;
  translationSnapshotSha256: string | null;
}

export type SyncSource = 'live' | 'cached' | 'snapshot';

export interface SyncState {
  status: 'loading' | 'ready' | 'error';
  source: SyncSource;
  syncing: boolean;
  data: PortalReleaseData | null;
  lastCheckedAt: string | null;
  errorMessage: string | null;
  notModified: boolean;
}

export interface GitHubApiAsset {
  name: string;
  size: number;
  download_count?: number;
  updated_at?: string;
  browser_download_url: string;
  digest?: string | null;
}

export interface GitHubApiRelease {
  tag_name: string;
  name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  assets?: GitHubApiAsset[];
}
