import type * as Files from "./files";

const web: typeof Files = {
  canDownload: false,
  scanDownloads: () => {},
  localFile: () => null,
  download: () => {},
  cancel: () => {},
  cancelAll: () => {},
  remove: () => {},
};

export const { canDownload, scanDownloads, localFile, download, cancel, cancelAll, remove } = web;
