import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { MY_LAM_AMENITIES } from '../../../data/myLamFacts';
import {
  CURATED_PROJECT_MEDIA,
  MY_LAM_PHOTOS,
  VIN_NEW_HORIZON_LANDSCAPE_GALLERY,
} from '../../../data/myLamPhotos';
import { projectVideos } from '../../../services/videoLibrary';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS, SUBDIVISIONS } from '../../../data/projectData';
import { resolveRouteFromLocation } from '../../../services/routing';
import {
  breadcrumbs,
  cameraAvifSource,
  cameraSource,
  destinations,
  findStop,
  findView,
  flycams,
  flycamUrl,
  mediaLinks,
  views,
  viewsAt,
  walkViews,
  sequence,
  switchRoute,
  kuulaUrl,
  overview,
  stopLink,
  stops,
  tour360Link,
} from './itinerary';

test('Every amenity has one visit reachable from the gate and a path back to the overview', () => {
  const [gate] = destinations(overview);
  assert.equal(gate.id, 'cong-vao');
  const visited = new Set<string>();
  const pending = [gate];
  const amenities: string[] = [];

  while (pending.length) {
    const stop = pending.pop()!;
    assert.ok(!visited.has(stop.id), 'Cyclic or duplicated stop: ' + stop.id);
    visited.add(stop.id);
    if (stop.amenity) amenities.push(stop.amenity.id);
    const path = breadcrumbs(stop);
    assert.equal(path[0], overview);
    assert.equal(path[1], gate);
    assert.equal(path.at(-1), stop);
    assert.equal(path.at(-2)?.id, stop.parent);
    pending.push(...destinations(stop));
  }
  assert.equal(visited.size, stops.length - 1);
  assert.deepEqual(amenities.sort(), MY_LAM_AMENITIES.map((item) => item.id).sort());
});

test('Each tour link resolves to one public stop with a local visual', () => {
  for (const stop of stops) {
    const hash = stopLink(stop);
    assert.equal(findStop(hash), stop);
    assert.equal(resolveRouteFromLocation('/', hash).view, 'public');
    assert.ok(existsSync('.' + stop.image), 'Missing tour image: ' + stop.image);
  }
  assert.equal(findStop('#tham-quan/unknown'), overview);
  assert.equal(findStop('#phan-khu'), overview);
  assert.equal(findStop('#tham-quan'), overview);
});

test('Shared Seiko Onsen links preserve the route through the resort', () => {
  const onsen = findStop('#tham-quan/seiko-onsen');
  assert.deepEqual(
    breadcrumbs(onsen).map((item) => item.id),
    ['toan-canh', 'cong-vao', 'vinpearl', 'seiko-onsen'],
  );
  assert.equal(onsen.amenity?.id, 'am-4');
});

test('The direct 360° entry stays on the public project page and is separate from the illustrations', () => {
  assert.equal(resolveRouteFromLocation('/', tour360Link).view, 'public');
  assert.equal(
    stops.some((stop) => stopLink(stop) === tour360Link),
    false,
  );
});

test('Each stop opens a 360° scene from the project collection', () => {
  for (const stop of stops) {
    assert.match(kuulaUrl(stop), /^https:\/\/kuula\.co\/share\/\w+\/collection\/7dVyd$/);
  }
  assert.equal(kuulaUrl(overview), 'https://kuula.co/share/Lw2xh/collection/7dVyd');
  assert.notEqual(kuulaUrl(findStop('#tham-quan/san-golf')), kuulaUrl(overview));
});

test('Every size of every project photo exists and gallery filters are never empty', () => {
  for (const [key, item] of Object.entries(MY_LAM_PHOTOS)) {
    for (const entry of item.srcSet.split(', ')) {
      const [file] = entry.split(' ');
      assert.ok(existsSync('.' + file), `Missing size for ${key}: ${file}`);
    }
  }
  for (const [key, item] of Object.entries(CURATED_PROJECT_MEDIA)) {
    const diskPath = item.src.startsWith('/assets/') ? './public' + item.src : '.' + item.src;
    assert.ok(existsSync(diskPath), `Missing curated media ${key}: ${item.src}`);
  }
  assert.equal(VIN_NEW_HORIZON_LANDSCAPE_GALLERY.length, 6);
  assert.equal(
    new Set(VIN_NEW_HORIZON_LANDSCAPE_GALLERY.map((item) => item.id)).size,
    VIN_NEW_HORIZON_LANDSCAPE_GALLERY.length,
  );
  for (const item of VIN_NEW_HORIZON_LANDSCAPE_GALLERY) {
    const diskPath = item.src.startsWith('/assets/') ? './public' + item.src : '.' + item.src;
    assert.ok(existsSync(diskPath), `Missing Vin New Horizon landscape photo ${item.id}: ${item.src}`);
  }
  for (const photo of GALLERY_PHOTOS) {
    const diskPath = photo.src.startsWith('/assets/') ? './public' + photo.src : '.' + photo.src;
    assert.ok(existsSync(diskPath), `Missing gallery photo ${photo.id}: ${photo.src}`);
  }
  for (const zone of SUBDIVISIONS) {
    const diskPath = zone.image.startsWith('/assets/') ? './public' + zone.image : '.' + zone.image;
    assert.ok(existsSync(diskPath), `Missing subdivision photo ${zone.id}: ${zone.image}`);
  }
  for (const category of GALLERY_CATEGORIES) {
    assert.ok(GALLERY_PHOTOS.some((item) => item.category === category), 'Empty filter: ' + category);
  }
  assert.equal(new Set(GALLERY_PHOTOS.map((item) => item.id)).size, GALLERY_PHOTOS.length);
  assert.equal(projectVideos.length, 2);
  for (const film of projectVideos) {
    if (film.source.host === 'MP4') {
      if (film.source.open.startsWith('https://')) {
        assert.match(film.source.open, /^https:\/\/.+\.mp4$/i);
      } else {
        assert.ok(existsSync('./public' + film.source.open), `Missing bundled video ${film.title}: ${film.source.open}`);
      }
    }
    if (film.poster) {
      assert.ok(existsSync('./public' + film.poster), `Missing video poster ${film.title}: ${film.poster}`);
    }
  }
});

test('Playback covers all project photos once and preserves a shareable route per angle', () => {
  assert.deepEqual(new Set(views.map((view) => view.image)),
    new Set(Object.values(MY_LAM_PHOTOS).map((photo) => photo.src)));
  assert.equal(new Set(views.map((view) => view.image)).size, views.length);
  assert.deepEqual(stops.flatMap(viewsAt), views);
  for (const stop of stops) {
    const angles = viewsAt(stop);
    assert.equal(angles[0].hash, stopLink(stop));
    assert.equal(angles[0].image, stop.image);
    for (const angle of angles) {
      assert.equal(findView(angle.hash), angle);
      assert.equal(findStop(angle.hash), stop);
      assert.equal(resolveRouteFromLocation('/', angle.hash).view, 'public');
      assert.equal(angle.visual, stop.visual);
    }
  }
  assert.equal(findView('#tham-quan/seiko-onsen/stonePool').image, MY_LAM_PHOTOS.stonePool.src);
  assert.equal(findView('#tham-quan/vinpearl/stonePool').stop, overview);
});

test('Only the four project flight starting points appear in the panorama switcher', () => {
  assert.equal(flycams.length, 4);
  assert.deepEqual(new Set(flycams.map(({ id }) => flycamUrl(id))), new Set(stops.map(kuulaUrl)));
});

test('Map and video searches include the destination and province, with area fallback for illustrative stops', () => {
  for (const stop of stops) {
    const { maps, directions, youtube } = mediaLinks(stop);
    const query = new URL(maps).searchParams.get('query');
    assert.ok(query && query.endsWith('Mỹ Lâm Tuyên Quang'));
    assert.equal(new URL(maps).origin, 'https://www.google.com');
    assert.equal(new URL(maps).searchParams.get('api'), '1');
    assert.equal(new URL(directions).searchParams.get('destination'), query);
    assert.equal(new URL(youtube).origin, 'https://www.youtube.com');
    assert.ok(new URL(youtube).searchParams.get('search_query')?.includes(query));
  }
  assert.deepEqual(mediaLinks(findStop('#tham-quan/cong-vien')), mediaLinks(overview));
  assert.deepEqual(mediaLinks(findStop('#tham-quan/cong-vao')), mediaLinks(findStop('#tham-quan/vinpearl')));
});

test('Walking mode keeps the ground-level photo on entry and exit and has its own playback sequence', () => {
  assert.equal(walkViews[0].stop.id, 'cong-vao');
  assert.equal(walkViews.at(-1)?.stop.id, 'j-town');
  assert.equal(new Set(walkViews.map((view) => view.hash)).size, 7);
  for (const view of walkViews) {
    assert.equal(view.visual, 'anh-chup');
    assert.equal(findView(view.hash), view);
    assert.equal(sequence(view), walkViews);
    const regular = switchRoute(view);
    assert.equal(regular.image, view.image);
    assert.equal(regular.stop, view.stop);
    assert.equal(sequence(regular), views);
    assert.equal(switchRoute(regular), view);
  }
  assert.equal(switchRoute(findView('#tham-quan/vinwonders')).image, MY_LAM_PHOTOS.redBridge.src);
  assert.equal(switchRoute(findView('#tham-quan/san-golf')), walkViews[0]);
});

test('Optional verified media use fixed YouTube and Maps destinations and retain the searches', () => {
  const basic = mediaLinks(overview);
  assert.equal(basic.video, undefined);
  assert.equal(basic.streetView, undefined);
  const direct = mediaLinks(overview, { videoId: ' test-id_123 ', gatePanoId: 'abcXYZ_-123' });
  assert.equal(direct.video, 'https://www.youtube.com/watch?v=test-id_123');
  assert.equal(direct.streetView, 'https://www.google.com/maps/@?api=1&map_action=pano&pano=abcXYZ_-123');
  assert.equal(direct.youtube, basic.youtube);
  assert.equal(direct.maps, basic.maps);
  assert.deepEqual(mediaLinks(overview, { videoId: 'invalid', gatePanoId: 'id&query=other' }), basic);
});

test('The camera and preloader use responsive crops, with a small local choice on metered connections', () => {
  for (const view of [...views, ...walkViews]) {
    const source = cameraSource(view, false);
    assert.equal(source.src, view.image);
    assert.ok(source.sizes?.includes('svh'));
    assert.ok(source.srcSet?.includes(view.image));
    const small = cameraSource(view, true);
    assert.match(small.src, /-800.webp$/);
    assert.ok(existsSync('.' + small.src));
    assert.equal(small.srcSet, undefined);
    assert.deepEqual(cameraSource(view, true, true), small);
  }
});

test('The opening AVIF set mirrors the WebP sizes, with no extra requests on other stops or metered data', () => {
  const first = views[0];
  const avif = cameraAvifSource(first, false);
  assert.ok(avif);
  assert.equal(avif.replaceAll('.avif', '.webp'), cameraSource(first, false).srcSet);
  for (const entry of avif.split(', ')) {
    const [url] = entry.split(' ');
    assert.match(url, /\.avif$/);
    assert.ok(existsSync('.' + url), 'Missing panorama: ' + url);
  }
  assert.equal(cameraAvifSource(first, true), undefined);
  for (const view of [...views.slice(1), ...walkViews]) {
    assert.equal(cameraAvifSource(view, false), undefined);
  }
});
