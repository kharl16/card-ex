import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Link, Loader2, Mail, Share2 } from "lucide-react";
import { SiMessenger, SiFacebook, SiWhatsapp, SiTelegram, SiX, SiViber } from "react-icons/si";
import { toast } from "sonner";
import { canShareFiles, prepareImageForShare, sharePreparedImages, sharePhotoLinks, saveAndOpenMessenger, downloadSingleImage, downloadAllAsZip } from "@/lib/share";
import { getPhotoShareUrl, isBrandedPhotoAvailable } from "@/lib/photoShareUrl";

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrls: string[];
  publicCardUrl: string;
  title: string;
  text?: string;
  thumbnailUrl?: string;
  onShareSuccess?: () => void;
}

export default function ShareModal({ open, onOpenChange, imageUrls, title, thumbnailUrl, onShareSuccess }: ShareModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const selectionKey = JSON.stringify(imageUrls);
  const photoLinks = imageUrls.map(getPhotoShareUrl).filter((url): url is string => url !== null);
  const needsProxy = imageUrls.some((url) => getPhotoShareUrl(url) !== url);
  const [verifiedSelection, setVerifiedSelection] = useState("");
  const [linksFailed, setLinksFailed] = useState(false);
  const linksReady = photoLinks.length === imageUrls.length && (!needsProxy || verifiedSelection === selectionKey);
  useEffect(() => {
    if (!open || !needsProxy) return;
    let active = true;
    setVerifiedSelection("");
    setLinksFailed(false);
    const originals: string[] = JSON.parse(selectionKey);
    const links = originals.map(getPhotoShareUrl);
    Promise.all(links.map((url) => url ? isBrandedPhotoAvailable(url) : Promise.resolve(false))).then((results) => {
      if (!active) return;
      if (results.every(Boolean)) setVerifiedSelection(selectionKey);
      else setLinksFailed(true);
    });
    return () => { active = false; };
  }, [open, needsProxy, selectionKey, retry]);
  useEffect(() => {
    if (!open || !canShareFiles()) return;
    let active = true;
    setFiles([]);
    setFailed(false);
    setPreparing(true);
    const urls: string[] = JSON.parse(selectionKey);
    Promise.all(urls.map(prepareImageForShare)).then((prepared) => {
      if (!active) return;
      const ready = prepared.filter((file): file is File => file !== null);
      setFiles(ready.length === urls.length ? ready : []);
      setFailed(ready.length !== urls.length);
      setPreparing(false);
    });
    return () => { active = false; };
  }, [open, selectionKey, retry]);

  const multiple = imageUrls.length > 1;
  const share = async () => {
    setBusy(true);
    // Files are ready before this tap, preserving the browser's share permission.
    const result = await sharePreparedImages(files);
    setBusy(false);
    if (result.ok) {
      onShareSuccess?.();
      onOpenChange(false);
    } else if (result.reason !== "cancelled") {
      toast.error("This browser couldn't attach the photos. Download them and attach them in Messenger.");
    }
  };
  // Messenger's Android app rejects web-shared photo files, so this sends the photo's link.
  const shareViaMessenger = async () => {
    if (!linksReady) return;
    setBusy(true);
    const result = await sharePhotoLinks(photoLinks);
    setBusy(false);
    if (result.ok) {
      onShareSuccess?.();
      onOpenChange(false);
    } else if (result.reason !== "cancelled") toast.error("This browser couldn't share the photo link. Copy it and paste it in Messenger.");
  };
  const handleSaveAndOpenMessenger = async () => {
    setBusy(true);
    const result = await saveAndOpenMessenger(imageUrls, files);
    setBusy(false);
    if (result.ok) {
      toast.success(multiple ? "Photos saved. Opening Messenger — attach them from your files." : "Photo saved to your gallery. Opening Messenger — tap the gallery icon to attach it.");
      onShareSuccess?.();
      onOpenChange(false);
    }
  };
  const download = async () => {
    setBusy(true);
    const result = multiple
      ? await downloadAllAsZip({ imageUrls, carouselKind: "brochure" })
      : await downloadSingleImage(imageUrls[0]);
    setBusy(false);
    if (result.ok) toast.success(multiple ? "Photos downloaded as a ZIP. Extract them to attach in Messenger." : "Photo downloaded. Attach it in Messenger.");
  };
  const copyLinks = async () => {
    if (!linksReady) return;
    try {
      await navigator.clipboard.writeText(photoLinks.join("\n"));
      toast.success(multiple ? "Selected photo links copied" : "Photo link copied");
    } catch { toast.error("Couldn't copy the photo link"); }
  };
  const photoUrl = photoLinks[0] || "";
  const encodedUrl = encodeURIComponent(photoUrl);
  const encodedLinks = encodeURIComponent(photoLinks.join("\n"));
  const linkActions = [
    { name: "Facebook", icon: SiFacebook, url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, singleOnly: true },
    { name: "WhatsApp", icon: SiWhatsapp, url: `https://wa.me/?text=${encodedLinks}` },
    { name: "Telegram", icon: SiTelegram, url: `https://t.me/share/url?url=${encodedUrl}&text=${multiple ? encodedLinks : encodeURIComponent(title)}` },
    { name: "X", icon: SiX, url: `https://twitter.com/intent/tweet?text=${encodedLinks}` },
    { name: "Viber", icon: SiViber, url: `viber://forward?text=${encodedLinks}` },
    { name: "Email", icon: Mail, url: `mailto:?subject=${encodeURIComponent(title)}&body=${encodedLinks}` },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto rounded-xl !animate-none sm:max-w-md">
        <DialogHeader><DialogTitle>Share {multiple ? `${imageUrls.length} photos` : "photo"}</DialogTitle></DialogHeader>
        {(imageUrls[0] || thumbnailUrl) && (
          <div className="flex justify-center">
            <div className="relative h-32 w-32 overflow-hidden rounded-lg bg-muted">
              <img src={imageUrls[0] || thumbnailUrl} alt={title} className="h-full w-full object-contain" />
              {multiple && <span className="absolute bottom-1 right-1 rounded bg-background/90 px-2 text-xs text-foreground">+{imageUrls.length - 1}</span>}
            </div>
          </div>
        )}
        {preparing && <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Preparing photos…</p>}
        {failed && <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Retry preparing photos</Button>}
        {linksFailed && <p role="status" className="text-sm text-muted-foreground">Photo links are unavailable. You can still download or share photo attachments.</p>}
        {linksFailed && <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Retry photo links</Button>}
        <div className="grid gap-2.5">
          <Button onClick={shareViaMessenger} disabled={busy || !imageUrls.length || !linksReady} className="min-h-11 gap-2">
            <SiMessenger className="h-4 w-4 shrink-0" />Messenger
          </Button>
          <Button variant="outline" onClick={handleSaveAndOpenMessenger} disabled={busy || !imageUrls.length} className="min-h-11 gap-2">
            <Download className="h-4 w-4 shrink-0" />Save &amp; Open Messenger
          </Button>
          {canShareFiles() && (
            <Button variant="outline" onClick={share} disabled={!files.length || preparing || busy} className="min-h-11 gap-2">
              <Share2 className="h-4 w-4 shrink-0" />Share to Other Apps
            </Button>
          )}
        </div>
        <Button variant="outline" onClick={download} disabled={busy || !imageUrls.length} className="min-h-11 gap-2"><Download className="h-4 w-4" />{multiple ? "Download photos (ZIP)" : "Download photo"}</Button>
        <Button variant="ghost" onClick={copyLinks} disabled={!imageUrls.length || !linksReady} className="min-h-11 gap-2"><Link className="h-4 w-4" />{multiple ? "Copy selected photo links" : "Copy photo link"}</Button>
        <div className="grid grid-cols-3 gap-2">
          {linkActions.filter((action) => !multiple || !action.singleOnly).map((action) => (
            <Button key={action.name} disabled={!linksReady} variant="outline" className="min-h-11 gap-1.5 px-2 text-xs" aria-label={`Share photo links via ${action.name}`} onClick={() => window.open(action.url, "_blank", "noopener,noreferrer")}>
              <action.icon className="h-4 w-4 shrink-0" />{action.name}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
