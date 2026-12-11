import JSZip from "jszip";
import { toast } from "@/hooks/use-toast";
import { getShareUrl, type VideoItem } from "@/lib/videoUtils";
import { getPhotoShareUrl } from "@/lib/photoShareUrl";

export type CarouselKind = "brochure" | "products" | "packages" | "testimonies" | "videos";

export interface ShareSingleOptions {
  imageUrl: string;
  filenameHint?: string;
  title?: string;
  text?: string;
  url?: string;
}

export interface ShareAllOptions {
  imageUrls: string[];
  carouselKind: CarouselKind;
  title?: string;
  text?: string;
  url?: string;
}

export interface ShareResult {
  ok: boolean;
  reason?: string;
  /** If true, caller should open the ShareModal */
  showModal?: boolean;
  modalData?: {
    imageUrls: string[];
    publicCardUrl: string;
    title: string;
    text: string;
  };
}

// Check if we're on a mobile device (where native share is preferred)
export function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

// Check if Web Share API supports file sharing
export function canShareFiles(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  );
}

// Use capabilities, not device sniffing: desktops can share files too.
export function shouldUseNativeFileShare(): boolean {
  return canShareFiles();
}

// Keep a small, bounded cache so the share call can run directly on a tap.
const preparedImages = new Map<string, File>();
const preparingImages = new Map<string, Promise<File | null>>();
export function prepareImageForShare(imageUrl: string): Promise<File | null> {
  const cached = preparedImages.get(imageUrl);
  if (cached) return Promise.resolve(cached);
  const pending = preparingImages.get(imageUrl);
  if (pending) return pending;
  const request = (async () => {
    const blob = await fetchImageAsBlob(imageUrl);
    if (!blob || !blob.type.startsWith("image/")) return null;
    // Optimized storage may retain a .png URL while serving JPEG bytes.
    // Match the attachment extension to its real MIME type for share targets.
    const filename = getImageShareFilename(imageUrl, blob.type);
    const file = new File([blob], filename, { type: blob.type });
    while (preparedImages.size >= 10) {
      const oldest = preparedImages.keys().next().value;
      if (oldest === undefined) break;
      preparedImages.delete(oldest);
    }
    preparedImages.set(imageUrl, file);
    return file;
  })().catch(() => null).finally(() => preparingImages.delete(imageUrl));
  preparingImages.set(imageUrl, request);
  return request;
}

/** File-only payloads prevent Messenger from choosing caption/link over attachments.
 * Call with already prepared files from a fresh button tap after a slow fetch.
 */
export async function sharePreparedImages(files: File[]): Promise<ShareResult> {
  if (!files.length || !canShareFiles()) return { ok: false, showModal: true, reason: "files_unavailable" };
  const data: ShareData = { files };
  try {
    if (!navigator.canShare(data)) return { ok: false, showModal: true, reason: "files_unsupported" };
    await navigator.share(data);
    return { ok: true };
  } catch (error) {
    if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return { ok: false, reason: "cancelled" };
    return { ok: false, showModal: true, reason: "file_share_failed" };
  }
}

// Fetch image as blob
async function fetchImageAsBlob(url: string): Promise<Blob | null> {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    return await response.blob();
  } catch (error) {
    console.error("Failed to fetch image:", error);
    return null;
  }
}

// Get filename from URL
function getFilenameFromUrl(url: string, fallback = "image"): string {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split("/");
    const lastPart = pathParts[pathParts.length - 1];
    if (lastPart && lastPart.includes(".")) {
      return lastPart;
    }
  } catch {
    // ignore
  }
  return `${fallback}.jpg`;
}

function getImageShareFilename(url: string, mime: string): string {
  const filename = getFilenameFromUrl(url);
  const extension = ({
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "image/gif": "gif", "image/avif": "avif", "image/heic": "heic",
    "image/heif": "heif", "image/svg+xml": "svg",
  } as Record<string, string>)[mime.toLowerCase().split(";")[0].trim()];
  if (!extension) return filename;
  if (extension === "jpg" && /\.jpe?g$/i.test(filename)) return filename;
  return `${filename.replace(/\.[^.]+$/, "")}.${extension}`;
}

/**
 * Share a single image via native share.
 * If Web Share isn't supported, returns showModal: true so caller can open ShareModal.
 */
export async function shareSingleImage(opts: ShareSingleOptions): Promise<ShareResult> {
  const { imageUrl, title = "Photo", text = "" } = opts;
  let file = preparedImages.get(imageUrl);
  if (!file && canShareFiles()) file = (await prepareImageForShare(imageUrl)) ?? undefined;
  if (file) {
    const result = await sharePreparedImages([file]);
    if (result.ok || result.reason === "cancelled") return result;
  }
  // Never silently replace the selected attachment with a card/caption share.
  return {
    ok: false,
    reason: "file_share_unavailable",
    showModal: true,
    modalData: { imageUrls: [imageUrl], publicCardUrl: imageUrl, title, text },
  };
}

/** Share precisely the selected images in their selected order, or offer a retry/download. */
export async function shareAllImages(opts: ShareAllOptions): Promise<ShareResult> {
  const { imageUrls, title = "Photos", text = "" } = opts;
  if (!imageUrls.length) return { ok: false, reason: "no_images" };
  if (imageUrls.length === 1) return shareSingleImage({ imageUrl: imageUrls[0], title, text });
  if (canShareFiles()) {
    const prepared = await Promise.all(imageUrls.map(prepareImageForShare));
    const files = prepared.filter((file): file is File => file !== null);
    // A partial fetch must not silently omit selected photos.
    if (files.length === imageUrls.length) {
      const result = await sharePreparedImages(files);
      if (result.ok || result.reason === "cancelled") return result;
    }
  }
  return {
    ok: false,
    reason: "file_share_unavailable",
    showModal: true,
    modalData: { imageUrls, publicCardUrl: imageUrls[0], title, text },
  };
}

/**
 * Messenger's Android app rejects photo files shared straight from a web page, so its
 * button sends the selected photo's own public link instead and Messenger renders the
 * picture from that link. The card URL is never substituted for the photo's link.
 */
export async function sharePhotoLinks(imageUrls: string[]): Promise<ShareResult> {
  const selected = imageUrls.filter(Boolean);
  if (!selected.length) return { ok: false, reason: "no_images" };
  const mapped = selected.map(getPhotoShareUrl);
  if (mapped.some((url) => url === null)) return { ok: false, reason: "photo_link_unavailable" };
  const urls = mapped.filter((url): url is string => url !== null);
  const data: ShareData = urls.length === 1 ? { url: urls[0] } : { text: urls.join("\n"), url: urls[0] };
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return { ok: true };
    } catch (error) {
      if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return { ok: false, reason: "cancelled" };
    }
  }
  try {
    await navigator.clipboard.writeText(urls.join("\n"));
    toast({ title: "Photo link copied", description: "The selected photo's link is ready to paste." });
    return { ok: true, reason: "copied" };
  } catch {
    toast({ title: "Couldn't share this photo", description: "Please try again.", variant: "destructive" });
    return { ok: false, reason: "share_failed" };
  }
}

/** Hosted videos share their own public provider URL, never the surrounding card. */
export async function shareSelectedVideo(video: VideoItem): Promise<ShareResult> {
  const url = getShareUrl(video.url);
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ url });
      return { ok: true };
    } catch (error) {
      if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return { ok: false, reason: "cancelled" };
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast({ title: "Video link copied", description: "The selected video's link is ready to paste." });
    return { ok: true, reason: "copied" };
  } catch {
    toast({ title: "Couldn't share this video", description: "Please try again.", variant: "destructive" });
    return { ok: false, reason: "share_failed" };
  }
}

/**
 * Download all images as a ZIP file
 */
function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}

export async function downloadAllAsZip(opts: {
  imageUrls: string[];
  carouselKind: CarouselKind;
}): Promise<ShareResult> {
  const { imageUrls, carouselKind } = opts;

  if (imageUrls.length === 0) {
    return { ok: false, reason: "no_images" };
  }

  try {
    toast({
      title: "Preparing download...",
      description: `Creating ZIP of ${imageUrls.length} images`,
    });

    const zip = new JSZip();
    const folder = zip.folder(carouselKind) || zip;

    // Fetch all images in parallel
    const fetchPromises = imageUrls.map(async (imgUrl, index) => {
      const blob = await fetchImageAsBlob(imgUrl);
      if (blob) {
        const filename = getFilenameFromUrl(imgUrl, `image-${index + 1}`);
        folder.file(filename, blob);
      }
    });

    await Promise.all(fetchPromises);

    // Generate ZIP blob
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const zipFilename = `cardex-${carouselKind}.zip`;

    // Trigger download
    triggerBlobDownload(zipBlob, zipFilename);

    toast({
      title: "Download started!",
      description: `${zipFilename} is being downloaded.`,
    });

    return { ok: true };
  } catch (error) {
    console.error("ZIP download failed:", error);
    toast({
      title: "Download failed",
      description: "Could not create ZIP file. Try downloading images individually.",
      variant: "destructive",
    });
    return { ok: false, reason: "zip_failed" };
  }
}

/**
 * Download a single image
 */
export async function downloadSingleImage(imageUrl: string, filename?: string): Promise<ShareResult> {
  try {
    const blob = await fetchImageAsBlob(imageUrl);
    if (!blob) {
      throw new Error("Failed to fetch image");
    }

    const downloadFilename = filename || (blob.type.startsWith("image/") ? getImageShareFilename(imageUrl, blob.type) : getFilenameFromUrl(imageUrl));
    triggerBlobDownload(blob, downloadFilename);

    return { ok: true };
  } catch (error) {
    console.error("Download failed:", error);
    toast({
      title: "Download failed",
      description: "Could not download image. Please try again.",
      variant: "destructive",
    });
    return { ok: false, reason: "download_failed" };
  }
}

/**
 * Save selected photo(s) to the device and open Messenger so the user can attach from their gallery.
 * Uses an already-prepared file synchronously when available to preserve the tap gesture for window.open.
 */
export async function saveAndOpenMessenger(imageUrls: string[], preparedFiles?: File[]): Promise<ShareResult> {
  const urls = imageUrls.filter(Boolean);
  if (!urls.length) return { ok: false, reason: "no_images" };
  if (urls.length === 1) {
    if (preparedFiles && preparedFiles.length === 1) {
      triggerBlobDownload(preparedFiles[0], preparedFiles[0].name);
    } else {
      const downloadResult = await downloadSingleImage(urls[0]);
      if (!downloadResult.ok) return downloadResult;
    }
  } else {
    const downloadResult = await downloadAllAsZip({ imageUrls: urls, carouselKind: "brochure" });
    if (!downloadResult.ok) return downloadResult;
  }
  window.open("https://m.me/", "_blank", "noopener,noreferrer");
  return { ok: true };
}
