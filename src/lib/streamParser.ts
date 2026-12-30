import { ParsedStream, RawTorrentioStream } from '../types/media';
import { DEFAULT_TRACKERS } from './constants';

const LANGUAGE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Hindi', regex: /\b(hindi|hin|bollywood)\b|🇮🇳/i },
  { label: 'English', regex: /\b(english|eng)\b|🇬🇧|🇺🇸/i },
  { label: 'Tamil', regex: /\b(tamil|tam)\b/i },
  { label: 'Telugu', regex: /\b(telugu|tel)\b/i },
  { label: 'Malayalam', regex: /\b(malayalam|mal)\b/i },
  { label: 'Kannada', regex: /\b(kannada|kan)\b/i },
  { label: 'Punjabi', regex: /\b(punjabi|pun)\b/i },
  { label: 'Bengali', regex: /\b(bengali|bangla|ben)\b/i },
  { label: 'Marathi', regex: /\b(marathi|mar)\b/i },
  { label: 'Gujarati', regex: /\b(gujarati|guj)\b/i },
  { label: 'Urdu', regex: /\b(urdu|urd)\b/i },
  { label: 'Japanese', regex: /\b(japanese|jpn|jap)\b|🇯🇵/i },
  { label: 'Korean', regex: /\b(korean|kor)\b|🇰🇷/i },
  { label: 'Chinese', regex: /\b(chinese|chi|mandarin|cantonese)\b|🇨🇳|🇹🇼/i },
  { label: 'Spanish', regex: /\b(spanish|spa|castellano|latino|espanol)\b|🇪🇸|🇲🇽/i },
  { label: 'French', regex: /\b(french|fre|fra|vff|vfq|truefrench)\b|🇫🇷/i },
  { label: 'German', regex: /\b(german|ger|deu|deutsch)\b|🇩🇪/i },
  { label: 'Italian', regex: /\b(italian|ita)\b|🇮🇹/i },
  { label: 'Portuguese', regex: /\b(portuguese|por|dublado|pt-br|brazil)\b|🇧🇷|🇵🇹/i },
  { label: 'Russian', regex: /\b(russian|rus)\b|🇷🇺/i },
  { label: 'Arabic', regex: /\b(arabic|ara)\b|🇸🇦/i },
  { label: 'Turkish', regex: /\b(turkish|tur)\b|🇹🇷/i },
  { label: 'Thai', regex: /\b(thai|tha)\b|🇹🇭/i },
  { label: 'Indonesian', regex: /\b(indonesian|ind)\b|🇮🇩/i },
  { label: 'Vietnamese', regex: /\b(vietnamese|vie)\b|🇻🇳/i },
  { label: 'Dutch', regex: /\b(dutch|dut|nld)\b|🇳🇱/i },
  { label: 'Polish', regex: /\b(polish|pol)\b|🇵🇱/i },
  { label: 'Swedish', regex: /\b(swedish|swe)\b|🇸🇪/i },
  { label: 'Persian', regex: /\b(persian|farsi|per)\b|🇮🇷/i },
  { label: 'Greek', regex: /\b(greek|gre)\b|🇬🇷/i },
  { label: 'Ukrainian', regex: /\b(ukrainian|ukr)\b|🇺🇦/i },
];

function parseSizeToBytes(sizeText: string): number {
  const match = sizeText.match(/([\d.]+)\s*(TB|GB|MB|KB)/i);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === 'TB') return val * 1024 * 1024 * 1024 * 1024;
  if (unit === 'GB') return val * 1024 * 1024 * 1024;
  if (unit === 'MB') return val * 1024 * 1024;
  return val * 1024;
}

export function buildMagnetUrl(infoHash: string, displayName: string): string {
  const trackers = DEFAULT_TRACKERS.map((t) => `&tr=${encodeURIComponent(t)}`).join('');
  return `magnet:?xt=urn:btih:${infoHash}&dn=${encodeURIComponent(displayName)}${trackers}`;
}

export function parseTorrentioStream(
  raw: RawTorrentioStream,
  index: number,
  imdbId: string,
  mediaType: 'movie' | 'series'
): ParsedStream {
  const rawName = (raw.name || '').replace(/\n/g, ' ').trim();
  const rawTitle = raw.title || raw.description || '';
  const combined = `${rawName} ${rawTitle} ${raw.behaviorHints?.filename || ''}`;
  const lines = rawTitle.split('\n').map((l) => l.trim()).filter(Boolean);
  const filename = raw.behaviorHints?.filename || lines[0] || rawName || `Stream ${index + 1}`;

  // Resolution
  let resolution: ParsedStream['resolution'] = 'Unknown';
  let resolutionRank = 1;
  if (/\b(2160p|4k|uhd)\b/i.test(combined)) {
    resolution = '4K';
    resolutionRank = 5;
  } else if (/\b1080p\b/i.test(combined)) {
    resolution = '1080p';
    resolutionRank = 4;
  } else if (/\b720p\b/i.test(combined)) {
    resolution = '720p';
    resolutionRank = 3;
  } else if (/\b(480p|576p|sd)\b/i.test(combined)) {
    resolution = '480p';
    resolutionRank = 2;
  } else if (/\b(cam|hdcam|ts|telesync|hdts|scr)\b/i.test(combined)) {
    resolution = 'CAM';
    resolutionRank = 0;
  }

  // Quality source
  let quality = 'WEB';
  if (/\bremux\b/i.test(combined)) quality = 'REMUX';
  else if (/\b(bluray|bdrip|brrip|bdremux)\b/i.test(combined)) quality = 'BluRay';
  else if (/\bweb-?dl\b/i.test(combined)) quality = 'WEB-DL';
  else if (/\bwebrip\b/i.test(combined)) quality = 'WEBRip';
  else if (/\bhdrip\b/i.test(combined)) quality = 'HDRip';
  else if (/\bhdtv\b/i.test(combined)) quality = 'HDTV';
  else if (/\bdvdrip\b/i.test(combined)) quality = 'DVDRip';

  // HDR tags
  const hdr: string[] = [];
  if (/\b(dolby[\s.-]?vision|dovi|\bdv\b)\b/i.test(combined)) hdr.push('DV');
  if (/\bhdr10\+/i.test(combined)) hdr.push('HDR10+');
  else if (/\bhdr10\b/i.test(combined)) hdr.push('HDR10');
  else if (/\bhdr\b/i.test(combined)) hdr.push('HDR');
  if (/\b10bit\b/i.test(combined)) hdr.push('10-bit');

  // Codec
  let codec = '';
  if (/\bav1\b/i.test(combined)) codec = 'AV1';
  else if (/\b(hevc|x265|h\.?265)\b/i.test(combined)) codec = 'HEVC';
  else if (/\b(x264|h\.?264|avc)\b/i.test(combined)) codec = 'x264';

  // Audio
  let audio = '';
  if (/\batmos\b/i.test(combined)) audio = 'Atmos';
  else if (/\btruehd\b/i.test(combined)) audio = 'TrueHD';
  else if (/\bdts-?hd\b/i.test(combined)) audio = 'DTS-HD';
  else if (/\b(ddp|dd\+|eac3|e-ac3)\b/i.test(combined)) audio = 'DD+ 5.1';
  else if (/\b(5\.1|dd5\.1|ac3)\b/i.test(combined)) audio = '5.1';
  else if (/\b7\.1\b/i.test(combined)) audio = '7.1';
  else if (/\baac\b/i.test(combined)) audio = 'AAC';

  // Seeders
  const seederMatch = rawTitle.match(/👤\s*(\d+)/);
  const seeders = seederMatch ? parseInt(seederMatch[1], 10) : 0;

  // Size
  const sizeMatch = rawTitle.match(/💾\s*([\d.]+\s*(?:TB|GB|MB|KB))/i);
  const sizeText = sizeMatch ? sizeMatch[1].replace(/\s+/, ' ') : '';
  const sizeBytes = raw.behaviorHints?.videoSize || parseSizeToBytes(sizeText);

  // Provider (after ⚙️ emoji or fallback from rawName)
  const providerMatch = rawTitle.match(/⚙️\s*([^\n]+)/);
  const provider = (providerMatch ? providerMatch[1].trim() : rawName.replace(/^\[[^\]]+\]\s*/, '').replace(/\d+p|4k/i, '').trim()) || 'Torrentio';

  // Debrid cached tag e.g. [RD+], [TB+], [AD+]
  const debridMatch = rawName.match(/\[([A-Z]{2,3}\+?)\]/);
  const debridTag = debridMatch ? debridMatch[1] : undefined;
  const isCached = Boolean(raw.url || (debridTag && debridTag.includes('+')));

  // Languages
  const detectedLangs = new Set<string>();
  const isMultiAudio = /\b(multi|dual[\s.-]?audio|dual)\b/i.test(combined);
  for (const lp of LANGUAGE_PATTERNS) {
    if (lp.regex.test(combined)) {
      detectedLangs.add(lp.label);
    }
  }
  const languages = Array.from(detectedLangs);

  const infoHash = raw.infoHash;
  const magnetUrl = infoHash ? buildMagnetUrl(infoHash, filename) : undefined;
  const stremioUrl = `stremio:///detail/${mediaType}/${imdbId}`;
  const vlcUrl = raw.url ? `vlc://${raw.url}` : magnetUrl ? `vlc://${magnetUrl}` : undefined;

  return {
    id: `${infoHash || raw.url || index}-${raw.fileIdx ?? index}`,
    rawName,
    rawTitle,
    filename,
    provider,
    resolution,
    resolutionRank,
    quality,
    hdr,
    codec,
    audio,
    seeders,
    sizeText,
    sizeBytes,
    languages,
    isMultiAudio,
    isCached,
    debridTag,
    infoHash,
    fileIdx: raw.fileIdx,
    url: raw.url,
    magnetUrl,
    stremioUrl,
    vlcUrl,
  };
}
