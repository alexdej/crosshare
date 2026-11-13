import { constructorFeed, feedPage } from '../lib/constructorFeed.js';

const cp = { i: 'Example', n: 'Example Paper', u: 'exampleUid', b: 'A bio' };

const puzzle = {
  id: 'puzzle1',
  title: 'November 11, 2026 Crossword: Example',
  authorId: 'exampleUid',
  guestConstructor: 'Guest Constructor',
  isPrivateUntil: Date.UTC(2026, 10, 9, 12),
  publishTime: Date.UTC(2026, 10, 2, 12),
  blogPost: null,
  size: { rows: 15, cols: 13 },
};

test('feedPage', () => {
  expect(feedPage(undefined)).toBe(0);
  expect(feedPage('2')).toBe(2);
  expect(feedPage('0')).toBe(0);
  expect(feedPage('-3')).toBe(0);
  expect(feedPage('abc')).toBe(0);
  expect(feedPage(['1', '2'])).toBe(0);
});

test('items carry the grid size', () => {
  const xml = constructorFeed({ cp, puzzles: [puzzle], page: 0, avatar: null });
  expect(xml).toContain('xmlns:crosshare="https://crosshare.org/ns/feed"');
  expect(xml).toContain('<crosshare:size rows="15" cols="13"/>');
  expect(xml).toContain('<pubDate>Mon, 09 Nov 2026 12:00:00 GMT</pubDate>');
  expect(xml).toContain('<byline:name>Guest Constructor</byline:name>');
  expect(xml).toContain(
    '<atom:link href="https://crosshare.org/api/feed/Example" rel="self" type="application/rss+xml"/>'
  );
});

test('a later page links to itself', () => {
  const xml = constructorFeed({ cp, puzzles: [puzzle], page: 2, avatar: null });
  expect(xml).toContain(
    '<atom:link href="https://crosshare.org/api/feed/Example?page=2" rel="self" type="application/rss+xml"/>'
  );
});
