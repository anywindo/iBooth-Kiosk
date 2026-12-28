const ALLOWED_PPI = new Set([150, 300, 600]);

export function resolveBleedPixels({ includeBleed, bleedMm, ppi } = {}) {
  if (!includeBleed) return 0;
  const mm = Number(bleedMm);
  const resolution = Number(ppi) || 300;
  if (!Number.isFinite(mm) || mm <= 0 || !Number.isFinite(resolution) || resolution <= 0) {
    return 0;
  }
  return Math.max(0, Math.round((mm / 25.4) * resolution));
}

export function resolveExportPixelSize({
  width,
  height,
  dpi,
  ppi,
  includeBleed,
  bleedMm,
} = {}) {
  const sourceDpi = Number(dpi) || 300;
  const outputPpi = Number(ppi) || sourceDpi;
  const scale = outputPpi / sourceDpi;
  const imageWidth = Math.max(1, Math.round((Number(width) || 0) * scale));
  const imageHeight = Math.max(1, Math.round((Number(height) || 0) * scale));
  const bleedPixels = resolveBleedPixels({ includeBleed, bleedMm, ppi: outputPpi });
  return {
    imageWidth,
    imageHeight,
    bleedPixels,
    exportWidth: imageWidth + 2 * bleedPixels,
    exportHeight: imageHeight + 2 * bleedPixels,
  };
}

export function resolveActiveExportSettings(exportSettings, fallback = {}) {
  const src = exportSettings && typeof exportSettings === 'object' ? exportSettings : {};
  const parsedPpi = Number(src.ppi);
  const parsedBleed = Number(src.bleed);
  return {
    format: src.format === 'jpeg' || src.format === 'png' ? src.format : fallback.format || 'png',
    ppi: ALLOWED_PPI.has(parsedPpi) ? parsedPpi : Number(fallback.ppi) || 300,
    colorMode: src.colorMode === 'cmyk' || src.colorMode === 'rgb' ? src.colorMode : fallback.colorMode || 'rgb',
    includeBleed:
      typeof src.includeBleed === 'boolean' ? src.includeBleed : Boolean(fallback.includeBleed),
    bleed: Number.isFinite(parsedBleed) ? parsedBleed : Number(fallback.bleed ?? 2),
    bleedColor:
      typeof src.bleedColor === 'string' && src.bleedColor.trim()
        ? src.bleedColor.trim()
        : fallback.bleedColor || '#ffffff',
  };
}

export function loadExportImage(src) {
  return new Promise((resolve, reject) => {
    if (!src) {
      reject(new Error('Missing export image'));
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load export image'));
    image.src = src;
  });
}

export function composeExportCanvas({
  image,
  width,
  height,
  dpi,
  ppi,
  includeBleed,
  bleedMm,
  bleedColor,
  format,
} = {}) {
  const size = resolveExportPixelSize({ width, height, dpi, ppi, includeBleed, bleedMm });
  const canvas = document.createElement('canvas');
  canvas.width = size.exportWidth;
  canvas.height = size.exportHeight;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size.exportWidth, size.exportHeight);

  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(size.bleedPixels, size.bleedPixels, size.imageWidth, size.imageHeight);
  }

  if (size.bleedPixels > 0) {
    ctx.fillStyle = bleedColor || '#ffffff';
    ctx.fillRect(0, 0, size.exportWidth, size.bleedPixels);
    ctx.fillRect(0, size.exportHeight - size.bleedPixels, size.exportWidth, size.bleedPixels);
    ctx.fillRect(0, size.bleedPixels, size.bleedPixels, size.exportHeight - 2 * size.bleedPixels);
    ctx.fillRect(
      size.exportWidth - size.bleedPixels,
      size.bleedPixels,
      size.bleedPixels,
      size.exportHeight - 2 * size.bleedPixels
    );
  }

  ctx.drawImage(image, size.bleedPixels, size.bleedPixels, size.imageWidth, size.imageHeight);
  return { canvas, ...size };
}

export function applyBleedToCanvas(sourceCanvas, {
  includeBleed,
  bleedMm,
  ppi,
  bleedColor,
} = {}) {
  const bleedPixels = resolveBleedPixels({ includeBleed, bleedMm, ppi });
  if (!sourceCanvas || bleedPixels <= 0) {
    return { canvas: sourceCanvas, bleedPixels: 0 };
  }

  const canvas = document.createElement('canvas');
  canvas.width = sourceCanvas.width + 2 * bleedPixels;
  canvas.height = sourceCanvas.height + 2 * bleedPixels;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bleedColor || '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sourceCanvas, bleedPixels, bleedPixels);
  return { canvas, bleedPixels };
}

export function doubleStripCanvas(sourceCanvas, bleedPixels = 0) {
  const bPixels = Math.max(0, Number(bleedPixels) || 0);
  const stripInnerWidth = Math.max(1, sourceCanvas.width - 2 * bPixels);
  const doubleCanvas = document.createElement('canvas');
  doubleCanvas.width = stripInnerWidth * 2 + 2 * bPixels;
  doubleCanvas.height = sourceCanvas.height;
  const ctx = doubleCanvas.getContext('2d');
  ctx.drawImage(
    sourceCanvas,
    0, 0, bPixels + stripInnerWidth, sourceCanvas.height,
    0, 0, bPixels + stripInnerWidth, sourceCanvas.height
  );
  ctx.drawImage(
    sourceCanvas,
    bPixels, 0, stripInnerWidth + bPixels, sourceCanvas.height,
    bPixels + stripInnerWidth, 0, stripInnerWidth + bPixels, sourceCanvas.height
  );
  return doubleCanvas;
}
