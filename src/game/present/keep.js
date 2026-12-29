/**
 * The film onto her phone. Android and computers take a file as a download; an iPhone puts a film among the photographs only
 * from its own share sheet. What is said afterwards is what is known: that a download began, that the sheet was used, or not.
 */
export const FILE = 'anji.mp4';
/** An iPhone, or an iPad (which calls itself a Mac, and has a touch screen). */
export const isApple = (n = navigator) => /iP(hone|ad|od)/.test(n.userAgent) || (/Mac/.test(n.platform ?? '') && n.maxTouchPoints > 1);
export const shares = (file, n = navigator) => { try { return Boolean(n.share && n.canShare?.({ files: [file] })); } catch { return false; } };

export async function byShare(file, n = navigator) {
  try { await n.share({ files: [file] }); return 'shared'; } catch (e) { return e?.name === 'AbortError' ? 'left' : 'refused'; }
}
export function byDownload(url, doc = document) {
  const a = doc.createElement('a'); a.href = url; a.download = FILE; a.hidden = true; doc.body.append(a); a.click(); a.remove();
  return 'began';
}
/** Has to be called from the press itself. → 'began' | 'shared' | 'left' */
export async function keepFilm(file, url, { n = navigator, doc = document } = {}) {
  if (isApple(n) && shares(file, n)) { const r = await byShare(file, n); if (r !== 'refused') return r; }
  return byDownload(url, doc);
}
