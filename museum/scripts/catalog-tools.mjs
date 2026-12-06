import { createHash } from 'node:crypto';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, readdirSync,
  renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isOriginalReference } from '../src/objekt/media-url.js';

export { isOriginalReference };

const schema = 1;
const feedLimit = 60 * 1024 * 1024;
const metadataTimeout = 55_000;
const kstOffsetMs = 9 * 60 * 60 * 1000;
const artist = 'triples';
const members = [
  ['SeoYeon', '윤서연'], ['HyeRin', '정혜린'], ['JiWoo', '이지우'],
  ['ChaeYeon', '김채연'], ['YooYeon', '김유연'], ['SooMin', '김수민'],
  ['NaKyoung', '김나경'], ['YuBin', '공유빈'], ['Kaede', '카에데'],
  ['DaHyun', '서다현'], ['Kotone', '코토네'], ['YeonJi', '곽연지'],
  ['Nien', '니엔'], ['SoHyun', '박소현'], ['Xinyu', '신위'],
  ['Mayu', '마유'], ['Lynn', '린'], ['JooBin', '주빈'],
  ['HaYeon', '정하연'], ['ShiOn', '박시온'], ['ChaeWon', '김채원'],
  ['Sullin', '설린'], ['SeoAh', '서아'], ['JiYeon', '지연'],
].map(([name, nameKo], index) => {
  const id = `s${String(index + 1).padStart(2, '0')}`;
  return { id, name, nameKo, aliases: [name.toLowerCase(), id] };
});
const group = { id: 'group', name: 'Group', nameKo: '단체', aliases: [] };
const owners = [...members, group];
const memberAliases = new Map(members.flatMap(({ id, aliases }) => aliases.map(alias => [alias, id])));
const memberIds = new Set(members.map(({ id }) => id));
const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const uuidPattern = new RegExp(`^${uuid}$`);
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const namePattern = /^[A-Za-z][A-Za-z0-9 &+()!?∞.×-]{0,49}$/u;
const timePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const seasonPattern = /^[A-Za-z]{3,20}\d{2}$/;
const numberPattern = /^[A-Z]{0,3}\d{3,4}[A-Z]?$/;
const groupPattern = /^[\p{L}\p{N} +()&.!?×'-]{1,60}$/u;

export const fields = Object.freeze([
  'id', 'slug', 'officialCode', 'number', 'seasonIndex', 'classIndex',
  'catalogDate', 'background', 'frontUrl', 'backUrl', 'groupLabel',
  'relatedMemberIds', 'createdAt',
]);
const source = Object.freeze({
  snapshot: 'WAV ARCHIVE / objekt-collection/data/objekt-top.json',
  communityUrl: 'https://objekt.top/?artist=tripleS',
  metadataUrl: 'https://objekt.top/api/v1/collections?artist=triples',
  officialUrl: 'https://www.triplescosmos.com/',
  termsUrl: 'https://static.cosmo.fans/pages/terms.html',
});

function insist(ok, reason) {
  if (!ok) throw new Error(reason);
}

function sorted(values) {
  return [...values].sort(compare);
}

function compare(left, right) {
  return left < right ? -1 : Number(left > right);
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function validDate(value) {
  return typeof value === 'string' && datePattern.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

function validTime(value) {
  return typeof value === 'string' && timePattern.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

function catalogDate(value) {
  return new Date(new Date(value).getTime() + kstOffsetMs).toISOString().slice(0, 10);
}

function canonicalBackground(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  const tuple = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(trimmed);
  if (!tuple) return null;
  const values = tuple.slice(1).map(Number);
  if (values.some(item => item > 255)) return null;
  return `#${values.map(item => item.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Classifies the source's recorded background swatch, without sampling media. */
export function colourBand(hex) {
  if (!hex) return 'unknown';
  const [red, green, blue] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const range = max - min;
  const saturation = max ? range / max : 0;
  if (max < 0.20) return 'black';
  if (max > 0.88 && range < 0.13) return 'white';
  if (saturation < 0.15) return 'monochrome';
  if (max > 0.82 && saturation < 0.37) return 'pastel';
  if (saturation < 0.37) return 'muted';
  const angle = (max === red ? (green - blue) / range
    : max === green ? 2 + (blue - red) / range : 4 + (red - green) / range) * 60;
  const hue = (angle + 360) % 360;
  if (hue < 15 || hue >= 345) return 'red';
  if (hue < 47) return 'orange';
  if (hue < 72) return 'yellow';
  if (hue < 171) return 'green';
  if (hue < 254) return 'blue';
  return hue < 295 ? 'violet' : 'pink';
}


function asRows(payload) {
  insist(payload && Array.isArray(payload.collections), 'Expected an object with a collections array');
  insist(payload.collections.length >= owners.length, 'The catalog is empty or incomplete');
  return payload.collections;
}

function isSlug(value) {
  return typeof value === 'string' && value.length >= 2 && value.length <= 90 && idPattern.test(value);
}

function requiredRecord(value, location) {
  insist(value && typeof value === 'object' && !Array.isArray(value), `${location} is not a record`);
  insist(value.artist === artist, `${location} has an unexpected artist`);
  for (const [property, test] of [
    ['id', text => typeof text === 'string' && uuidPattern.test(text)],
    ['slug', isSlug],
    ['createdAt', validTime],
    ['member', text => typeof text === 'string' && groupPattern.test(text)],
    ['season', text => typeof text === 'string' && seasonPattern.test(text)],
    ['class', text => typeof text === 'string' && namePattern.test(text)],
    ['collectionNo', text => typeof text === 'string' && numberPattern.test(text)],
  ]) {
    insist(test(value[property]), `${location} has an invalid ${property}`);
  }
  insist(value.collectionId === `${value.season} ${value.member} ${value.collectionNo}`,
    `${location} has a collectionId inconsistent with its source fields`);
  insist(Array.isArray(value.members) && value.members.length <= 24
    && value.members.every(entry => typeof entry === 'string' && groupPattern.test(entry)),
  `${location} has invalid related member source labels`);
  const owner = memberAliases.get(value.member.toLowerCase()) ?? group.id;
  const label = owner === group.id ? value.member : null;
  const related = sorted(new Set([
    ...(owner === group.id ? [] : [owner]),
    ...value.members.map(member => memberAliases.get(member.toLowerCase())).filter(Boolean),
  ]));
  return {
    id: value.id,
    slug: value.slug,
    officialCode: value.collectionId,
    number: value.collectionNo,
    season: value.season,
    className: value.class,
    catalogDate: catalogDate(value.createdAt),
    createdAt: value.createdAt,
    background: canonicalBackground(value.backgroundColor),
    frontUrl: isOriginalReference(value.originalFrontImage, 'front') ? value.originalFrontImage : null,
    backUrl: isOriginalReference(value.originalBackImage, 'back') ? value.originalBackImage : null,
    groupLabel: label,
    relatedMemberIds: related,
    memberId: owner,
  };
}

function ensureUnique(row, indexes) {
  for (const property of ['id', 'slug', 'officialCode']) {
    const prior = indexes[property].get(row[property]);
    if (prior) {
      insist(JSON.stringify(prior) === JSON.stringify(row), `Conflicting duplicate ${property} ${row[property]}`);
      return false;
    }
  }
  for (const property of ['id', 'slug', 'officialCode']) indexes[property].set(row[property], row);
  return true;
}

function newIndexes() {
  return { id: new Map(), slug: new Map(), officialCode: new Map() };
}

function moreRecentFirst(left, right) {
  return compare(right.createdAt, left.createdAt) || compare(left.slug, right.slug);
}

function addCount(counts, key) {
  counts[key] = (counts[key] ?? 0) + 1;
}

function orderedCounts(counts) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => compare(a, b)));
}

function computeCounts(rows) {
  const counts = {
    total: rows.length,
    members: Object.fromEntries(owners.map(({ id }) => [id, 0])),
    seasons: {}, classes: {}, colours: {}, front: 0, back: 0,
  };
  for (const row of rows) {
    addCount(counts.members, row.memberId);
    addCount(counts.seasons, row.season);
    addCount(counts.classes, row.className);
    addCount(counts.colours, colourBand(row.background));
    counts.front += Number(Boolean(row.frontUrl));
    counts.back += Number(Boolean(row.backUrl));
  }
  for (const property of ['seasons', 'classes', 'colours']) counts[property] = orderedCounts(counts[property]);
  return counts;
}

function toTuple(row, seasonIndexes, classIndexes) {
  return [
    row.id, row.slug, row.officialCode, row.number, seasonIndexes.get(row.season),
    classIndexes.get(row.className), row.catalogDate, row.background, row.frontUrl,
    row.backUrl, row.groupLabel, row.relatedMemberIds, row.createdAt,
  ];
}

function normalizedManifestDates(rows) {
  const latest = rows[0];
  const oldest = rows.at(-1);
  return {
    oldestCreatedAt: oldest.createdAt,
    latestCreatedAt: latest.createdAt,
    oldestCatalogDate: oldest.catalogDate,
    latestCatalogDate: latest.catalogDate,
    timeZone: 'Asia/Seoul',
    catalogDateBasis: 'source-createdAt',
  };
}

function orderSeasons(rows) {
  const firstBySeason = new Map();
  for (const row of rows) firstBySeason.set(row.season, row.createdAt);
  return [...firstBySeason].sort(([left, a], [right, b]) => compare(a, b) || compare(left, right))
    .map(([season]) => season);
}

function hostCounts(rows, field) {
  const hosts = {};
  const distinct = new Set();
  for (const row of rows) {
    if (!row[field]) continue;
    addCount(hosts, new URL(row[field]).hostname);
    distinct.add(row[field]);
  }
  return { hosts: orderedCounts(hosts), distinct: distinct.size };
}

function originalAudit(rawValue, accepted, counts, side) {
  if (!rawValue) return;
  if (accepted) return;
  counts[side].rejected++;
}

function numberIndex(values) {
  return new Map(values.map((value, index) => [value, index]));
}

function jsonLine(data) {
  return `${JSON.stringify(data)}\n`;
}

function featuredOf(row) {
  return [row.slug, row.officialCode, row.background, row.catalogDate];
}

export function buildSnapshot(payload, options = {}) {
  const rowsInput = asRows(payload);
  const reviewedAt = options.reviewedAt ?? catalogDate(new Date().toISOString());
  insist(validDate(reviewedAt), 'The review date must be a real YYYY-MM-DD date');
  const indexes = newIndexes();
  const rows = [];
  let duplicates = 0;
  const originalAuditCounts = { front: { rejected: 0 }, back: { rejected: 0 } };
  const colours = { trimmed: 0, convertedRgb: 0, unavailable: 0, rejected: 0 };
  for (const [index, input] of rowsInput.entries()) {
    const row = requiredRecord(input, `Input row ${index + 1}`);
    originalAudit(input.originalFrontImage, row.frontUrl, originalAuditCounts, 'front');
    originalAudit(input.originalBackImage, row.backUrl, originalAuditCounts, 'back');
    if (!input.backgroundColor) colours.unavailable++;
    else if (!row.background) colours.rejected++;
    else if (input.backgroundColor.trim().startsWith('rgb')) colours.convertedRgb++;
    else if (input.backgroundColor.trim() !== input.backgroundColor) colours.trimmed++;
    if (ensureUnique(row, indexes)) rows.push(row);
    else duplicates++;
  }
  rows.sort(moreRecentFirst);
  const partitions = Object.fromEntries(owners.map(({ id }) => [id, []]));
  for (const row of rows) partitions[row.memberId].push(row);
  for (const { id } of owners) insist(partitions[id].length > 0, `Catalog omits artwork group ${id}`);
  const seasons = orderSeasons(rows);
  const classes = sorted(new Set(rows.map(row => row.className)));
  const seasonIndexes = numberIndex(seasons);
  const classIndexes = numberIndex(classes);
  const files = {};
  const featured = {};
  const memberManifest = {};
  const shards = {};
  for (const { id, name, nameKo, aliases } of owners) {
    const rowsForOwner = partitions[id];
    const file = `${id}.json`;
    const data = jsonLine(rowsForOwner.map(row => toTuple(row, seasonIndexes, classIndexes)));
    files[file] = data;
    featured[id] = featuredOf(rowsForOwner[0]);
    shards[id] = { file, count: rowsForOwner.length, bytes: Buffer.byteLength(data), sha256: digest(data) };
    memberManifest[id] = { name, nameKo, aliases, ...shards[id] };
  }
  const counts = computeCounts(rows);
  const manifest = {
    schema, artist, reviewedAt, fields, rightsStatus: 'link-only',
    verificationStatus: 'archive-snapshot',
    coloursBasis: 'archive-backgroundColor',
    sources: source,
    input: { origin: options.inputOrigin ?? 'wav-archive-snapshot', sha256: options.inputHash ?? null },
    dates: normalizedManifestDates(rows),
    seasons, classes, counts,
    members: memberManifest,
    aliases: Object.fromEntries(memberAliases),
    shards, featured,
  };
  files['manifest.json'] = jsonLine(manifest);
  const allArchiveGroups = rows.filter(row => row.memberId === 'group');
  const report = {
    reviewedAt,
    input: {
      ...manifest.input,
      rawRows: rowsInput.length,
      exactDuplicateRowsDeduplicated: duplicates,
    },
    dates: manifest.dates,
    counts,
    group: Object.fromEntries(sorted(new Set(allArchiveGroups.map(row => row.groupLabel)))
      .map(label => [label, allArchiveGroups.filter(row => row.groupLabel === label).length])),
    groupWithNamedMembership: allArchiveGroups.filter(row => row.relatedMemberIds.length).length,
    originals: {
      rightsStatus: manifest.rightsStatus,
      front: { ...hostCounts(rows, 'frontUrl'), ...originalAuditCounts.front, missing: counts.total - counts.front },
      back: { ...hostCounts(rows, 'backUrl'), ...originalAuditCounts.back, missing: counts.total - counts.back },
      embeddedMedia: 0,
      upstreamBodiesChecked: 0,
      communityThumbnailFieldsNotExported: ['thumbnailImage', 'frontImage', 'backImage'],
    },
    swatches: colours,
    sizes: {
      files: Object.keys(files).length,
      bytes: Object.values(files).reduce((sum, data) => sum + Buffer.byteLength(data), 0),
      largestShardBytes: Math.max(...Object.values(shards).map(shard => shard.bytes)),
    },
    sources: source,
  };
  return { manifest, files, report, rows, indexes };
}

function decode(row, owner, manifest) {
  insist(Array.isArray(row) && row.length === fields.length, `${owner}: incorrect tuple width`);
  const [
    id, slug, officialCode, number, seasonIndex, classIndex, date, background,
    frontUrl, backUrl, groupLabel, relatedMemberIds, createdAt,
  ] = row;
  const season = manifest.seasons[seasonIndex];
  const className = manifest.classes[classIndex];
  const context = `${owner}/${isSlug(slug) ? slug : 'unknown'}`;
  insist(typeof id === 'string' && uuidPattern.test(id), `${context}: invalid UUID`);
  insist(isSlug(slug), `${context}: invalid slug`);
  insist(typeof number === 'string' && numberPattern.test(number), `${context}: invalid number`);
  insist(Number.isInteger(seasonIndex) && typeof season === 'string' && seasonPattern.test(season),
    `${context}: invalid season index`);
  insist(Number.isInteger(classIndex) && typeof className === 'string' && namePattern.test(className),
    `${context}: invalid class index`);
  insist(validTime(createdAt) && catalogDate(createdAt) === date, `${context}: invalid source or catalog date`);
  insist(background === null || /^#[0-9A-F]{6}$/.test(background), `${context}: invalid background swatch`);
  insist(frontUrl === null || isOriginalReference(frontUrl, 'front'), `${context}: invalid front reference`);
  insist(backUrl === null || isOriginalReference(backUrl, 'back'), `${context}: invalid back reference`);
  insist(Array.isArray(relatedMemberIds) && relatedMemberIds.every(member => memberIds.has(member))
    && JSON.stringify(relatedMemberIds) === JSON.stringify(sorted(new Set(relatedMemberIds))),
  `${context}: invalid related members`);
  const memberStart = season.length + 1;
  const memberLabel = typeof officialCode === 'string' ? officialCode.slice(memberStart, -(number.length + 1)) : '';
  insist(groupPattern.test(memberLabel) && officialCode === `${season} ${memberLabel} ${number}`,
    `${context}: invalid official code`);
  if (owner === group.id) {
    insist(memberLabel === groupLabel && !memberAliases.has(groupLabel.toLowerCase()),
      `${context}: invalid group owner`);
  } else {
    insist(groupLabel === null && relatedMemberIds.includes(owner)
      && memberAliases.get(memberLabel.toLowerCase()) === owner, `${context}: invalid member owner`);
  }
  return {
    id, slug, officialCode, number, season, className, catalogDate: date, createdAt, background,
    frontUrl, backUrl, groupLabel, relatedMemberIds, memberId: owner,
  };
}

function equalData(left, right, message) {
  insist(JSON.stringify(left) === JSON.stringify(right), message);
}

export function ownerForSlug(slug, manifest) {
  if (!isSlug(slug)) return null;
  const owner = slug.split('-').slice(1, -1).join('-');
  return Object.hasOwn(manifest.aliases, owner) ? manifest.aliases[owner] : group.id;
}

export function validateSnapshot(directory) {
  const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
  insist(manifest.schema === schema && manifest.artist === artist, 'Unsupported snapshot manifest');
  insist(validDate(manifest.reviewedAt) && manifest.rightsStatus === 'link-only'
    && manifest.verificationStatus === 'archive-snapshot'
    && manifest.coloursBasis === 'archive-backgroundColor', 'Invalid review, provenance, or rights declaration');
  equalData(manifest.sources, source, 'Unexpected snapshot source references');
  insist(manifest.input && ['wav-archive-snapshot', 'public-metadata-api'].includes(manifest.input.origin)
    && (manifest.input.sha256 === null || /^[0-9a-f]{64}$/.test(manifest.input.sha256)), 'Invalid snapshot input');
  equalData(manifest.fields, fields, 'Unexpected shard fields');
  equalData(manifest.aliases, Object.fromEntries(memberAliases), 'Unexpected member aliases');
  const expectedFiles = sorted(['manifest.json', ...owners.map(({ id }) => `${id}.json`)]);
  equalData(sorted(readdirSync(directory)), expectedFiles, 'Unexpected files or missing artwork shards');
  insist(Array.isArray(manifest.seasons) && Array.isArray(manifest.classes), 'Missing season or class dictionary');
  const indexes = newIndexes();
  const rows = [];
  for (const { id, name, nameKo, aliases } of owners) {
    const entry = manifest.shards?.[id];
    insist(entry?.file === `${id}.json`, `Missing or invalid shard path for ${id}`);
    const bytes = readFileSync(join(directory, entry.file));
    insist(bytes.length === entry.bytes && digest(bytes) === entry.sha256, `Invalid length or checksum for ${id}`);
    const tuples = JSON.parse(bytes);
    insist(Array.isArray(tuples) && tuples.length > 0 && tuples.length === entry.count, `Invalid count for ${id}`);
    const decoded = tuples.map(row => decode(row, id, manifest));
    equalData(manifest.members[id], { name, nameKo, aliases, ...entry }, `Invalid member manifest for ${id}`);
    equalData(manifest.featured[id], featuredOf(decoded[0]), `Featured artwork mismatch for ${id}`);
    for (const [index, row] of decoded.entries()) {
      insist(ensureUnique(row, indexes), `Duplicate artwork ${row.slug}`);
      if (index > 0) insist(moreRecentFirst(decoded[index - 1], row) < 0, `Unsorted artwork shard ${id}`);
      const predictedGroup = ownerForSlug(row.slug, manifest);
      insist(predictedGroup === id || id === group.id, `Artwork slug cannot resolve to owner: ${row.slug}`);
      rows.push(row);
    }
  }
  equalData(sorted(Object.keys(manifest.shards)), sorted(owners.map(({ id }) => id)), 'Unexpected artwork groups');
  equalData(sorted(Object.keys(manifest.members)), sorted(owners.map(({ id }) => id)), 'Unexpected member entries');
  equalData(sorted(Object.keys(manifest.featured)), sorted(owners.map(({ id }) => id)), 'Unexpected featured artworks');
  rows.sort(moreRecentFirst);
  equalData(manifest.seasons, orderSeasons(rows), 'Incorrect season dictionary');
  equalData(manifest.classes, sorted(new Set(rows.map(row => row.className))), 'Incorrect class dictionary');
  equalData(manifest.dates, normalizedManifestDates(rows), 'Incorrect catalog date range');
  equalData(manifest.counts, computeCounts(rows), 'Incorrect catalog counts');
  return { manifest, rows, indexes };
}

export function compareCandidate(previous, next) {
  const oldDate = previous.manifest.dates;
  const newDate = next.manifest.dates;
  insist(next.rows.length >= previous.rows.length, 'Candidate is smaller than the previously verified snapshot');
  insist(newDate.latestCreatedAt >= oldDate.latestCreatedAt, 'Candidate is older than the previously verified snapshot');
  insist(newDate.oldestCreatedAt <= oldDate.oldestCreatedAt, 'Candidate omits the beginning of the previous snapshot');
  insist(next.manifest.counts.front >= previous.manifest.counts.front
    && next.manifest.counts.back >= previous.manifest.counts.back,
  'Candidate loses original media references from the previously verified snapshot');
  let updated = 0;
  for (const row of previous.rows) {
    const candidate = next.indexes.id.get(row.id);
    insist(candidate, `Candidate omits existing artwork ${row.slug}`);
    insist(candidate.slug === row.slug && candidate.officialCode === row.officialCode && candidate.memberId === row.memberId,
      `Candidate changes the stable artwork references for ${row.slug}`);
    insist((!row.frontUrl || candidate.frontUrl) && (!row.backUrl || candidate.backUrl),
      `Candidate removes an original reference from ${row.slug}`);
    if (JSON.stringify(candidate) !== JSON.stringify(row)) updated++;
  }
  return { previous: previous.rows.length, added: next.rows.length - previous.rows.length, updated, removed: 0 };
}

async function publicMetadataBytes() {
  const response = await fetch(source.metadataUrl, {
    signal: AbortSignal.timeout(metadataTimeout),
    redirect: 'error',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'The24thRoomCatalogReview/1.0 (metadata only)',
    },
  });
  insist(response.ok, `Metadata feed returned HTTP ${response.status}`);
  insist(/^application\/(?:[^;]+\+)?json(?:;|$)/i.test(response.headers.get('Content-Type') ?? ''),
    'Metadata feed returned a non-JSON response');
  insist(Number(response.headers.get('Content-Length')) <= feedLimit, 'Metadata feed is too large');
  insist(response.body, 'Metadata feed returned an empty body');
  const chunks = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      insist(size <= feedLimit, 'Metadata feed exceeds the download limit');
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

function parseArgs(args) {
  const flags = {};
  for (let index = 0; index < args.length; index++) {
    const key = args[index];
    const booleanFlag = key === '--from-api' || key === '--help';
    insist(booleanFlag || ['--input', '--output', '--report', '--verify', '--previous', '--reviewed-at'].includes(key),
      `Unknown option ${key}`);
    insist(!Object.hasOwn(flags, key), `Repeated option ${key}`);
    const value = booleanFlag ? true : args[++index];
    insist(value && (booleanFlag || !value.startsWith('--')), `Missing value for ${key}`);
    flags[key] = value;
  }
  return flags;
}

function writeReport(report, path) {
  if (!path) return;
  const target = resolve(path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
}

function anchoredPath(path) {
  const full = resolve(path);
  let anchor = full;
  while (!existsSync(anchor)) anchor = dirname(anchor);
  return join(realpathSync(anchor), relative(anchor, full));
}

function candidatePath(output, previous, reportPath) {
  const target = anchoredPath(output);
  insist(!existsSync(target), 'Output already exists. Select a new candidate directory.');
  if (previous) {
    const protectedDir = realpathSync(previous);
    insist(target !== protectedDir && !target.startsWith(`${protectedDir}${sep}`),
      'Write candidate files outside the previously verified snapshot directory.');
  }
  if (reportPath) {
    const report = anchoredPath(reportPath);
    insist(report !== target && !report.startsWith(`${target}${sep}`), 'Place the audit report outside the public catalog.');
    if (previous) {
      insist(!report.startsWith(`${realpathSync(previous)}${sep}`), 'Place the audit report outside the previous catalog.');
    }
    insist(!existsSync(report), 'Audit report already exists. Select a new path.');
  }
  return target;
}

function writeSnapshot(target, files) {
  mkdirSync(dirname(target), { recursive: true });
  const staging = mkdtempSync(join(dirname(target), `.${basename(target)}-`));
  try {
    for (const [file, data] of Object.entries(files)) writeFileSync(join(staging, file), data);
    validateSnapshot(staging);
    insist(!existsSync(target), 'Output appeared while the candidate was being validated.');
    chmodSync(staging, 0o755);
    renameSync(staging, target);
  } finally {
    rmSync(staging, { force: true, recursive: true });
  }
}

const help = `Usage:
  node catalog-tools.mjs --input archive.json --output new-candidate [--report audit.json]
  node catalog-tools.mjs --input archive.json --previous public-catalog --output new-candidate
  node catalog-tools.mjs --from-api --previous public-catalog --output new-candidate [--report audit.json]
  node catalog-tools.mjs --verify public-catalog [--report verification.json]

Use --reviewed-at YYYY-MM-DD to make an audit reproducible. The output and
report must be new paths. API mode pulls catalog JSON only and requires an
existing verified catalog. Publication is always a separate review step.`;

async function main(args) {
  const flags = parseArgs(args);
  if (flags['--help'] || args.length === 0) {
    console.log(help);
    return;
  }
  const reportPath = flags['--report'];
  if (flags['--verify']) {
    const directory = realpathSync(flags['--verify']);
    insist(!flags['--input'] && !flags['--output'] && !flags['--previous'] && !flags['--from-api']
      && !flags['--reviewed-at'], 'Verification accepts only --verify and --report');
    insist(!reportPath || !anchoredPath(reportPath).startsWith(`${directory}${sep}`),
      'Place the verification report outside the public catalog.');
    const { manifest } = validateSnapshot(directory);
    const result = { valid: true, files: 1 + Object.keys(manifest.shards).length, counts: manifest.counts, dates: manifest.dates };
    writeReport(result, reportPath);
    console.log(`Verified ${result.counts.total} unique artworks across ${result.files - 1} shards.`);
    return;
  }
  const input = flags['--input'];
  const api = flags['--from-api'];
  const previousDir = flags['--previous'];
  insist(Boolean(input) !== Boolean(api) && flags['--output'], 'Choose one input source and a fresh output path');
  insist(!api || previousDir, 'API mode requires an existing verified catalog via --previous');
  const target = candidatePath(flags['--output'], previousDir, reportPath);
  const previous = previousDir ? validateSnapshot(previousDir) : null;
  const bytes = api ? await publicMetadataBytes() : readFileSync(input);
  insist(bytes.length <= feedLimit, 'Input exceeds the catalog size limit');
  const candidate = buildSnapshot(JSON.parse(bytes), {
    reviewedAt: flags['--reviewed-at'],
    inputHash: digest(bytes),
    inputOrigin: api ? 'public-metadata-api' : 'wav-archive-snapshot',
  });
  if (previous) candidate.report.comparison = compareCandidate(previous, candidate);
  writeSnapshot(target, candidate.files);
  writeReport(candidate.report, reportPath);
  console.log(`Prepared a candidate with ${candidate.manifest.counts.total} unique artworks. Review required before publication.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
