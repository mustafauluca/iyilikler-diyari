import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeMediaUrl,
  extractYouTubeId,
  extractVimeoId,
  resolveMediaSource,
  detectTimeSlotForHour,
  matchesHourRange,
  isScheduleActive,
  filterVideosAndPlaylists,
  normalizeVideoCatalog,
  normalizeTvBroadcast,
  DEFAULT_VIDEO_CATALOG,
} from './mediaCatalogLogic';

test('isSafeMediaUrl allows https, http, and safe relative upload paths while blocking dangerous schemes and traversal', () => {
  assert.equal(isSafeMediaUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);
  assert.equal(isSafeMediaUrl('http://localhost:8080/live.m3u8'), true);
  assert.equal(isSafeMediaUrl('uploads/videolar/ders1.mp4'), true);
  assert.equal(isSafeMediaUrl('./uploads/videolar/ders1.webm'), true);

  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('DATA:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeMediaUrl('//evil.example/video.mp4'), false);
  assert.equal(isSafeMediaUrl('../secrets/config.php'), false);
  assert.equal(isSafeMediaUrl('uploads\\..\\secret.mp4'), false);
  assert.equal(isSafeMediaUrl(''), false);
});

test('extractYouTubeId and extractVimeoId parse standard URL formats', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=AbCdEfGhI12'), 'AbCdEfGhI12');
  assert.equal(extractYouTubeId('https://youtu.be/AbCdEfGhI12'), 'AbCdEfGhI12');
  assert.equal(extractYouTubeId('https://www.youtube.com/shorts/AbCdEfGhI12'), 'AbCdEfGhI12');
  assert.equal(extractYouTubeId('https://www.youtube.com/live/AbCdEfGhI12?feature=share'), 'AbCdEfGhI12');
  assert.equal(extractYouTubeId('https://evil.example/watch?v=AbCdEfGhI12'), null);

  assert.equal(extractVimeoId('https://vimeo.com/123456789'), '123456789');
  assert.equal(extractVimeoId('https://player.vimeo.com/video/987654321'), '987654321');
  assert.equal(extractVimeoId('https://vimeo.com/channels/staffpicks/11223344'), '11223344');
  assert.equal(extractVimeoId('https://example.com/123456789'), null);
});

test('resolveMediaSource classifies YouTube, Vimeo, HLS, server, direct, and invalid URLs', () => {
  const yt = resolveMediaSource('https://youtu.be/AbCdEfGhI12', 'auto');
  assert.equal(yt.kind, 'iframe');
  assert.equal(yt.providerLabel, 'YouTube');
  assert.ok(yt.embedUrl.startsWith('https://www.youtube-nocookie.com/embed/AbCdEfGhI12'));

  const vimeo = resolveMediaSource('https://vimeo.com/123456789', 'vimeo');
  assert.equal(vimeo.kind, 'iframe');
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/123456789');

  const hls = resolveMediaSource('https://cdn.example.com/live/stream.m3u8?token=abc', 'auto');
  assert.equal(hls.kind, 'hls');
  assert.equal(hls.providerLabel, 'HLS Akış');

  const srv = resolveMediaSource('uploads/videolar/elifba.mp4', 'server');
  assert.equal(srv.kind, 'video');
  assert.equal(srv.providerLabel, 'Sunucu');

  const bad = resolveMediaSource('javascript:alert(1)', 'direct');
  assert.equal(bad.kind, 'invalid');
});

test('detectTimeSlotForHour and matchesHourRange handle daytime and overnight windows', () => {
  assert.equal(detectTimeSlotForHour(6), 'sabah');
  assert.equal(detectTimeSlotForHour(11), 'sabah');
  assert.equal(detectTimeSlotForHour(12), 'ogle');
  assert.equal(detectTimeSlotForHour(16), 'ogle');
  assert.equal(detectTimeSlotForHour(17), 'aksam');
  assert.equal(detectTimeSlotForHour(20), 'aksam');
  assert.equal(detectTimeSlotForHour(21), 'gece');
  assert.equal(detectTimeSlotForHour(2), 'gece');

  assert.equal(matchesHourRange(9 * 60 + 30, '09:00', '12:00'), true);
  assert.equal(matchesHourRange(13 * 60, '09:00', '12:00'), false);

  // Overnight wrap 21:00 -> 06:00
  assert.equal(matchesHourRange(23 * 60, '21:00', '06:00'), true);
  assert.equal(matchesHourRange(4 * 60, '21:00', '06:00'), true);
  assert.equal(matchesHourRange(12 * 60, '21:00', '06:00'), false);
});

test('isScheduleActive and filterVideosAndPlaylists respect age group, time-of-day, playlist, and query', () => {
  const morningNow = new Date(2026, 4, 10, 9, 15, 0);
  const nightNow = new Date(2026, 4, 10, 22, 30, 0);

  const catalog = normalizeVideoCatalog({
    playlists: [
      { id: 'pl-1', title: 'Sabah Listesi', description: 'Elif Ba', emoji: '🌅', ageGroup: '3-5', timeSlot: 'sabah', enabled: true, order: 1 },
      { id: 'pl-2', title: 'Gece Listesi', description: 'Kıssa', emoji: '🌙', ageGroup: '9-12', timeSlot: 'gece', startHour: '21:00', endHour: '06:00', enabled: true, order: 2 },
    ],
    videos: [
      { id: 'v1', title: 'Harfler Şarkısı', description: 'Minikler', sourceType: 'server', url: 'uploads/videolar/harf.mp4', playlistId: 'pl-1', ageGroup: '3-5', timeSlot: 'sabah', enabled: true, order: 1 },
      { id: 'v2', title: 'Gece Duası', description: 'Huzur', sourceType: 'youtube', url: 'https://youtu.be/AbCdEfGhI12', playlistId: 'pl-2', ageGroup: 'tumu', timeSlot: 'gece', startHour: '21:00', endHour: '06:00', enabled: true, order: 2 },
    ],
  });

  assert.equal(isScheduleActive(catalog.videos[0], morningNow), true);
  assert.equal(isScheduleActive(catalog.videos[0], nightNow), false);
  assert.equal(isScheduleActive(catalog.videos[1], nightNow), true);

  const morningFiltered = filterVideosAndPlaylists(catalog, { timeSlot: 'simdi', ageGroup: '3-5' }, morningNow);
  assert.equal(morningFiltered.videos.length, 1);
  assert.equal(morningFiltered.videos[0].id, 'v1');

  const nightFiltered = filterVideosAndPlaylists(catalog, { timeSlot: 'simdi', ageGroup: '9-12' }, nightNow);
  assert.equal(nightFiltered.videos.length, 1);
  assert.equal(nightFiltered.videos[0].id, 'v2');

  const searchFiltered = filterVideosAndPlaylists(catalog, { query: 'duası' }, morningNow);
  assert.equal(searchFiltered.videos.length, 1);
  assert.equal(searchFiltered.videos[0].id, 'v2');
});

test('normalizeVideoCatalog and normalizeTvBroadcast strip unsafe URLs and keep safe defaults', () => {
  const def = normalizeVideoCatalog(null);
  assert.equal(def.playlists.length, DEFAULT_VIDEO_CATALOG.playlists.length);

  const dirty = normalizeVideoCatalog({
    playlists: [],
    videos: [
      {
        id: 'bad1',
        title: 'Kötü Bağlantı',
        description: '',
        sourceType: 'direct',
        url: 'javascript:alert(1)',
        thumbnailUrl: 'data:image/svg+xml,<svg></svg>',
        ageGroup: 'invalid' as any,
        timeSlot: 'invalid' as any,
        enabled: true,
        order: 1,
      },
    ],
  });
  assert.equal(dirty.videos[0].url, '');
  assert.equal(dirty.videos[0].thumbnailUrl, '');
  assert.equal(dirty.videos[0].ageGroup, 'tumu');
  assert.equal(dirty.videos[0].timeSlot, 'tumu');

  const tv = normalizeTvBroadcast({
    enabled: true,
    channelTitle: 'İyilik TV',
    streamUrl: 'https://cdn.example.com/live.m3u8',
    backupUrl: 'javascript:void(0)',
    streamType: 'hls',
  });
  assert.equal(tv.enabled, true);
  assert.equal(tv.streamUrl, 'https://cdn.example.com/live.m3u8');
  assert.equal(tv.backupUrl, '');
  assert.equal(tv.streamType, 'hls');
});
