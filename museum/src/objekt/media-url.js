const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const cdnPath = new RegExp(`^/qQuMkbHJ-0s6rwu8vup_5w/${uuid}/(?:original|[1-4]x)$`);
const separateOriginalHost = 'a6056a84169c4302bbb29edd133b91f1.cosmo.fans';

export function isOriginalReference(value, side) {
  if (typeof value !== 'string' || value.length > 300
    || (side !== 'front' && side !== 'back')) return false;
  try {
    const url = new URL(value);
    if (url.href !== value || url.protocol !== 'https:' || url.port || url.username
      || url.password || url.hash || url.search) return false;
    if (url.hostname === 'imagedelivery.net') return cdnPath.test(url.pathname);
    const cdnPrefix = `/images/collection-${side}-image/`;
    if (!url.pathname.startsWith(cdnPrefix)) return false;
    const filename = url.pathname.slice(cdnPrefix.length);
    if (url.hostname === 'resources.cosmo.fans') return /^[1-9]\d{2,4}\/[0-9a-f]{48,52}\.webp$/.test(filename);
    return side === 'front' && url.hostname === separateOriginalHost && /^[0-9a-f]{48,52}\.png$/.test(filename);
  } catch {
    return false;
  }
}
