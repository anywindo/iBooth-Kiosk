export function hasClaimedPreviewOutput({
  printState = 'idle',
  qrStatus = 'idle',
  sessionMedia = null,
} = {}) {
  if (printState === 'printing' || printState === 'printed') return true;
  if (sessionMedia?.hasPrinted) return true;
  if (qrStatus === 'uploading' || qrStatus === 'ready') return true;
  if (sessionMedia?.isUploadingQr) return true;
  if (sessionMedia?.shareInfo?.shareUrl) return true;
  if (sessionMedia?.hasDownloaded) return true;
  return false;
}

export function isPreviewBackToBoothLocked({
  isKioskActive = false,
  printState = 'idle',
  qrStatus = 'idle',
  sessionMedia = null,
} = {}) {
  return Boolean(
    isKioskActive &&
      hasClaimedPreviewOutput({
        printState,
        qrStatus,
        sessionMedia,
      })
  );
}
