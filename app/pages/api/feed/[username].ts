import { NextApiRequest, NextApiResponse } from 'next';
import {
  FEED_PAGE_SIZE,
  constructorFeed,
  feedPage,
} from '../../../lib/constructorFeed.js';
import { validate } from '../../../lib/constructorPage.js';
import { getCollection } from '../../../lib/firebaseAdminWrapper.js';
import { paginatedPuzzles } from '../../../lib/paginatedPuzzles.js';
import { getStorageUrl } from '../../../lib/serverOnly.js';

export default async function constructorFeedHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { username } = req.query;
  if (Array.isArray(username) || !username) {
    res.status(404).json({ statusCode: 404, message: 'bad params' });
    return;
  }
  let dbres;
  try {
    dbres = await getCollection('cp').doc(username.toLowerCase()).get();
  } catch {
    res
      .status(404)
      .json({ statusCode: 404, message: 'error loading constructor' });
    return;
  }
  if (!dbres.exists) {
    res
      .status(404)
      .json({ statusCode: 404, message: 'constructor does not exist' });
    return;
  }

  const cp = validate(dbres.data(), username.toLowerCase());
  if (!cp) {
    res.status(404).json({ statusCode: 404, message: 'invalid constructor' });
    return;
  }

  const page = feedPage(req.query.page);
  const [puzzles] = await paginatedPuzzles(page, FEED_PAGE_SIZE, 'a', cp.u);

  const avatar = await getStorageUrl(`users/${cp.u}/profile.jpg`);

  const xml = constructorFeed({ cp, puzzles, page, avatar });

  res.setHeader('Cache-Control', 'public, max-age=1800, s-maxage=3600');
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/xml; charset=utf-8');
  res.end(xml);
}
