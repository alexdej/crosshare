import { Feed } from 'feed';
import { toHtml } from 'hast-util-to-html';
import type { LinkablePuzzle } from '../components/PuzzleLink.js';
import type { ConstructorPageT } from './constructorPage.js';
import { markdownToHast } from './markdown/markdown.js';
import { slugify } from './utils.js';

/** Namespace for the Crosshare-specific elements in constructor feeds. */
const CROSSHARE_FEED_NS = 'https://crosshare.org/ns/feed';

/** Puzzles per page of a constructor feed. */
export const FEED_PAGE_SIZE = 10;

/** The `?page=` query param as a page number: 0 when missing or invalid. */
export function feedPage(param: string | string[] | undefined): number {
  if (typeof param !== 'string') {
    return 0;
  }
  const page = parseInt(param, 10);
  return Number.isFinite(page) && page > 0 ? page : 0;
}

interface ConstructorFeedProps {
  cp: Pick<ConstructorPageT, 'i' | 'n' | 'u' | 'b'>;
  puzzles: Pick<
    LinkablePuzzle,
    | 'id'
    | 'title'
    | 'authorId'
    | 'guestConstructor'
    | 'isPrivateUntil'
    | 'publishTime'
    | 'blogPost'
    | 'size'
  >[];
  /** Which page of the constructor's puzzles, newest first (`?page=`). */
  page: number;
  avatar: string | null;
}

/** The RSS feed for a page of a constructor's puzzles. */
export function constructorFeed({
  cp,
  puzzles,
  page,
  avatar,
}: ConstructorFeedProps): string {
  const feedUrl = `https://crosshare.org/api/feed/${cp.i}`;
  const feed = new Feed({
    id: `https://crosshare.org/${cp.i}`,
    link: `https://crosshare.org/${cp.i}`,
    feed: page ? `${feedUrl}?page=${page}` : feedUrl,
    title: `${cp.n} (@${cp.i}) | Crosshare crossword puzzles`,
    copyright: `All rights reserved, ${cp.n} and Crosshare.org`,
    description: `The latest crossword puzzles from ${cp.n}`,
    generator: 'crosshare',
    author: {
      name: cp.n,
      link: `https://crosshare.org/${cp.i}`,
    },
  });

  feed.addExtension({
    name: 'byline:contributors',
    objects: {
      'byline:person': {
        _attributes: {
          id: cp.u,
        },
        'byline:name': {
          _text: cp.n,
        },
        'byline:context': {
          _text: cp.b,
        },
        'byline:url': {
          _text: `https://crosshare.org/${cp.i}`,
        },
        ...(avatar && {
          'byline:avatar': {
            _text: avatar,
          },
        }),
      },
    },
  });

  puzzles.forEach((p) => {
    const link = `https://crosshare.org/crosswords/${p.id}/${slugify(p.title)}`;
    const bylineAuthor = p.guestConstructor
      ? [
          {
            name: 'byline:author',
            objects: {
              'byline:person': {
                _attributes: {
                  id: `guest-${p.id}`,
                },
                'byline:name': {
                  _text: p.guestConstructor,
                },
              },
            },
          },
          {
            name: 'byline:role',
            objects: {
              _text: 'guest',
            },
          },
        ]
      : [
          {
            name: 'byline:author',
            objects: {
              _attributes: {
                ref: p.authorId,
              },
            },
          },
        ];
    feed.addItem({
      title: p.title,
      id: link,
      link: link,
      date: new Date(p.isPrivateUntil ?? p.publishTime),
      extensions: [
        ...bylineAuthor,
        {
          name: 'crosshare:size',
          objects: {
            _attributes: {
              rows: p.size.rows,
              cols: p.size.cols,
            },
          },
        },
      ],
      enclosure: {
        url: `https://crosshare.org/api/puz/${p.id}`,
        type: 'application/x-crossword',
      },
      description: p.blogPost
        ? toHtml(
            markdownToHast({
              text: p.blogPost + `\n\n[Solve on Crosshare](${link})`,
            })
          )
        : `<a href='${link}'>Solve on Crosshare</a>`,
    });
  });

  return feed
    .rss2()
    .replace(
      '<rss ',
      `<rss xmlns:byline="https://bylinespec.org/1.0" xmlns:crosshare="${CROSSHARE_FEED_NS}" `
    );
}
