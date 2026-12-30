import { DebridProvider, UserSettings } from '../types/media';

export interface ProviderOption {
  id: string;
  label: string;
  region: string;
}

export const TORRENTIO_PROVIDERS: ProviderOption[] = [
  { id: 'yts', label: 'YTS', region: 'Global' },
  { id: 'eztv', label: 'EZTV', region: 'Global TV' },
  { id: 'rarbg', label: 'RARBG', region: 'Global' },
  { id: '1337x', label: '1337x', region: 'Global / Multi' },
  { id: 'thepiratebay', label: 'The Pirate Bay', region: 'Global' },
  { id: 'kickasstorrents', label: 'KickassTorrents', region: 'Global' },
  { id: 'torrentgalaxy', label: 'TorrentGalaxy', region: 'Global / Hindi' },
  { id: 'magnetdl', label: 'MagnetDL', region: 'Global' },
  { id: 'horriblesubs', label: 'HorribleSubs', region: 'Anime' },
  { id: 'nyaasi', label: 'Nyaa.si', region: 'Anime / JP' },
  { id: 'tokyotosho', label: 'TokyoTosho', region: 'Anime / JP' },
  { id: 'anidex', label: 'AniDex', region: 'Anime' },
  { id: 'rutor', label: 'Rutor', region: 'Russian' },
  { id: 'rutracker', label: 'RuTracker', region: 'Russian / Multi' },
  { id: 'comando', label: 'Comando', region: 'Portuguese' },
  { id: 'bludv', label: 'BluDV', region: 'Portuguese' },
  { id: 'micoleaodublado', label: 'MicoLeaoDublado', region: 'Portuguese' },
  { id: 'mejorTorrent', label: 'MejorTorrent', region: 'Spanish' },
  { id: 'wolfmax4k', label: 'Wolfmax4K', region: 'Spanish' },
  { id: 'cinecalidad', label: 'Cinecalidad', region: 'Spanish / Latino' },
];

export interface LanguageOption {
  code: string; // Torrentio / ISO priority code
  label: string;
  native: string;
  flag: string;
  subCode: string; // OpenSubtitles v3 3-letter ISO code
}

export const ALL_LANGUAGES: LanguageOption[] = [
  { code: 'hindi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳', subCode: 'hin' },
  { code: 'english', label: 'English', native: 'English', flag: '🇺🇸', subCode: 'eng' },
  { code: 'tamil', label: 'Tamil', native: 'தமிழ்', flag: '🇮🇳', subCode: 'tam' },
  { code: 'telugu', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳', subCode: 'tel' },
  { code: 'malayalam', label: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳', subCode: 'mal' },
  { code: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳', subCode: 'kan' },
  { code: 'punjabi', label: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳', subCode: 'pan' },
  { code: 'bengali', label: 'Bengali', native: 'বাংলা', flag: '🇧🇩', subCode: 'ben' },
  { code: 'marathi', label: 'Marathi', native: 'मराठी', flag: '🇮🇳', subCode: 'mar' },
  { code: 'gujarati', label: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳', subCode: 'guj' },
  { code: 'urdu', label: 'Urdu', native: 'اردو', flag: '🇵🇰', subCode: 'urd' },
  { code: 'japanese', label: 'Japanese', native: '日本語', flag: '🇯🇵', subCode: 'jpn' },
  { code: 'korean', label: 'Korean', native: '한국어', flag: '🇰🇷', subCode: 'kor' },
  { code: 'chinese', label: 'Chinese', native: '中文', flag: '🇨🇳', subCode: 'chi' },
  { code: 'spanish', label: 'Spanish', native: 'Español', flag: '🇪🇸', subCode: 'spa' },
  { code: 'latino', label: 'Latino', native: 'Español (Lat)', flag: '🇲🇽', subCode: 'spl' },
  { code: 'french', label: 'French', native: 'Français', flag: '🇫🇷', subCode: 'fre' },
  { code: 'german', label: 'German', native: 'Deutsch', flag: '🇩🇪', subCode: 'ger' },
  { code: 'italian', label: 'Italian', native: 'Italiano', flag: '🇮🇹', subCode: 'ita' },
  { code: 'portuguese', label: 'Portuguese', native: 'Português', flag: '🇧🇷', subCode: 'por' },
  { code: 'russian', label: 'Russian', native: 'Русский', flag: '🇷🇺', subCode: 'rus' },
  { code: 'arabic', label: 'Arabic', native: 'العربية', flag: '🇸🇦', subCode: 'ara' },
  { code: 'turkish', label: 'Turkish', native: 'Türkçe', flag: '🇹🇷', subCode: 'tur' },
  { code: 'thai', label: 'Thai', native: 'ไทย', flag: '🇹🇭', subCode: 'tha' },
  { code: 'indonesian', label: 'Indonesian', native: 'Bahasa', flag: '🇮🇩', subCode: 'ind' },
  { code: 'vietnamese', label: 'Vietnamese', native: 'Tiếng Việt', flag: '🇻🇳', subCode: 'vie' },
  { code: 'dutch', label: 'Dutch', native: 'Nederlands', flag: '🇳🇱', subCode: 'dut' },
  { code: 'polish', label: 'Polish', native: 'Polski', flag: '🇵🇱', subCode: 'pol' },
  { code: 'swedish', label: 'Swedish', native: 'Svenska', flag: '🇸🇪', subCode: 'swe' },
  { code: 'persian', label: 'Persian', native: 'فارسی', flag: '🇮🇷', subCode: 'per' },
  { code: 'greek', label: 'Greek', native: 'Ελληνικά', flag: '🇬🇷', subCode: 'gre' },
  { code: 'czech', label: 'Czech', native: 'Čeština', flag: '🇨🇿', subCode: 'cze' },
  { code: 'romanian', label: 'Romanian', native: 'Română', flag: '🇷🇴', subCode: 'rum' },
  { code: 'ukrainian', label: 'Ukrainian', native: 'Українська', flag: '🇺🇦', subCode: 'ukr' },
];

export const SUBTITLE_LANG_MAP: Record<string, string> = Object.fromEntries([
  ...ALL_LANGUAGES.map((l) => [l.subCode, `${l.flag} ${l.label}`]),
  ['pob', '🇧🇷 Portuguese (BR)'],
  ['por', '🇵🇹 Portuguese'],
  ['zho', '🇨🇳 Chinese'],
  ['zht', '🇹🇼 Chinese (Trad)'],
  ['spa', '🇪🇸 Spanish'],
  ['eng', '🇺🇸 English'],
  ['hin', '🇮🇳 Hindi'],
  ['kor', '🇰🇷 Korean'],
  ['jpn', '🇯🇵 Japanese'],
  ['fra', '🇫🇷 French'],
  ['deu', '🇩🇪 German'],
  ['ita', '🇮🇹 Italian'],
  ['rus', '🇷🇺 Russian'],
  ['ara', '🇸🇦 Arabic'],
  ['tur', '🇹🇷 Turkish'],
  ['ben', '🇧🇩 Bengali'],
  ['tam', '🇮🇳 Tamil'],
  ['tel', '🇮🇳 Telugu'],
  ['mal', '🇮🇳 Malayalam'],
  ['kan', '🇮🇳 Kannada'],
  ['mar', '🇮🇳 Marathi'],
  ['pan', '🇮🇳 Punjabi'],
  ['urd', '🇵🇰 Urdu'],
  ['ind', '🇮🇩 Indonesian'],
  ['tha', '🇹🇭 Thai'],
  ['vie', '🇻🇳 Vietnamese'],
  ['fas', '🇮🇷 Persian'],
  ['nld', '🇳🇱 Dutch'],
  ['pol', '🇵🇱 Polish'],
  ['swe', '🇸🇪 Swedish'],
  ['nor', '🇳🇴 Norwegian'],
  ['dan', '🇩🇰 Danish'],
  ['fin', '🇫🇮 Finnish'],
  ['heb', '🇮🇱 Hebrew'],
  ['hun', '🇭🇺 Hungarian'],
  ['ell', '🇬🇷 Greek'],
  ['ces', '🇨🇿 Czech'],
  ['ron', '🇷🇴 Romanian'],
  ['ukr', '🇺🇦 Ukrainian'],
  ['fil', '🇵🇭 Filipino'],
  ['msa', '🇲🇾 Malay'],
]);

export const GENRES = [
  'All',
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Sport',
  'Thriller',
  'War',
  'Western',
];

export const QUALITY_FILTERS = [
  { id: 'brremux', label: 'BluRay REMUX' },
  { id: 'hdrall', label: 'HDR / Dolby Vision' },
  { id: 'dolbyvision', label: 'Dolby Vision' },
  { id: '4k', label: '4K / 2160p' },
  { id: '1080p', label: '1080p' },
  { id: '720p', label: '720p' },
  { id: '480p', label: '480p' },
  { id: 'other', label: 'Other' },
  { id: 'scr', label: 'Screener (SCR)' },
  { id: 'cam', label: 'CAM / Telesync' },
  { id: 'unknown', label: 'Unknown' },
];

export const DEBRID_PROVIDERS: Array<{ id: DebridProvider; label: string; keyUrl: string }> = [
  { id: 'none', label: 'None (Magnet / Stremio / VLC)', keyUrl: '' },
  { id: 'realdebrid', label: 'Real-Debrid', keyUrl: 'https://real-debrid.com/apitoken' },
  { id: 'torbox', label: 'TorBox', keyUrl: 'https://torbox.app/settings' },
  { id: 'alldebrid', label: 'AllDebrid', keyUrl: 'https://alldebrid.com/apikeys' },
  { id: 'premiumize', label: 'Premiumize', keyUrl: 'https://www.premiumize.me/account' },
  { id: 'debridlink', label: 'Debrid-Link', keyUrl: 'https://debrid-link.com/webapp/apikey' },
];

export const DEFAULT_SETTINGS: UserSettings = {
  providers: TORRENTIO_PROVIDERS.map((p) => p.id),
  languages: ['all'],
  qualityFilters: ['scr', 'cam'],
  sortBy: 'qualityseeders',
  preferredSubtitleLang: 'eng',
  debridProvider: 'none',
  debridApiKey: '',
  tmdbApiKey: '',
};

export const WORLD_COLLECTIONS = [
  { id: 'bollywood', label: 'Bollywood & Hindi', query: 'Hindi', emoji: '🇮🇳' },
  { id: 'south-indian', label: 'South Indian Cinema', query: 'Tamil Telugu', emoji: '🔥' },
  { id: 'kdrama', label: 'Korean Cinema & K-Drama', query: 'Korean', emoji: '🇰🇷' },
  { id: 'anime', label: 'Anime & Japanese', query: 'Anime', emoji: '🇯🇵' },
  { id: 'spanish', label: 'Spanish & Latino', query: 'Spanish', emoji: '🇪🇸' },
  { id: 'french', label: 'French Cinema', query: 'French', emoji: '🇫🇷' },
];

export const DEFAULT_TRACKERS = [
  'udp://tracker.opentrackr.org:1337/announce',
  'udp://open.stealth.si:80/announce',
  'udp://tracker.torrent.eu.org:451/announce',
  'udp://tracker.bittor.pw:1337/announce',
  'udp://public.popcorn-tracker.org:6969/announce',
  'udp://tracker.dler.org:6969/announce',
  'udp://exodus.desync.com:6969/announce',
  'udp://open.demonii.com:1337/announce',
];
