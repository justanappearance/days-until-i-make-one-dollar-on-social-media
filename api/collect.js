import { fetchYoutubeSubscriberCount } from '../lib/youtube.js'
import { fetchInstagramFollowerCount } from '../lib/instagram.js'
import { fetchTiktokFollowerCount } from '../lib/tiktok.js'
import { upsertStat } from '../lib/upsertStat.js'

const COLLECTORS = {
  youtube: fetchYoutubeSubscriberCount,
  youtube2: () => fetchYoutubeSubscriberCount(process.env.YOUTUBE_CHANNEL_HANDLE_2),
  instagram: fetchInstagramFollowerCount,
  tiktok: fetchTiktokFollowerCount,
}

export default async function handler(req, res) {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const results = {}

  for (const [platform, fetchCount] of Object.entries(COLLECTORS)) {
    try {
      const count = await fetchCount()
      await upsertStat(platform, count)
      results[platform] = { ok: true, count }
    } catch (e) {
      results[platform] = { ok: false, error: e.message }
    }
  }

  res.status(200).json(results)
}
