import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('.archive-dist/data');
const ACTIVITY_DIR = path.join(DATA_DIR, 'activity');

function extractTargetPerson(title) {
  if (!title || typeof title !== 'string') return null;
  // Exclude self-interactions ("his own", "her own", "their own")
  if (/\b(his|her|their)\s+own\b/i.test(title)) return null;

  const match = title.match(
    /(?:reacted to|liked|commented on|replied to)\s+(.+?)(?:'s|\u2019s)\s+(?:post|photo|video|comment|link|status|album|story|note|reel|event|poll|live video|memory)/i
  );
  if (!match) return null;
  const name = match[1].trim();
  if (!name || name.length > 80) return null;
  if (/^(a|an|the|this|that|your|his|her|their)$/i.test(name)) return null;
  return name;
}

function isOwnPostComment(title) {
  if (!title || typeof title !== 'string') return false;
  return /\b(his|her|their)\s+own\s+(post|photo|video|comment|link|status|album|reel|memory)\b/i.test(
    title
  );
}

function readPagedJson(prefix) {
  if (!fs.existsSync(ACTIVITY_DIR)) return [];
  const files = fs
    .readdirSync(ACTIVITY_DIR)
    .filter(f => f.startsWith(prefix) && f.endsWith('.json'))
    .sort((a, b) => {
      const na = Number(a.match(/(\d+)\.json$/)?.[1] || 0);
      const nb = Number(b.match(/(\d+)\.json$/)?.[1] || 0);
      return na - nb;
    });

  const all = [];
  for (const file of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(ACTIVITY_DIR, file), 'utf8'));
      if (Array.isArray(parsed)) all.push(...parsed);
    } catch {
      // Skip malformed file
    }
  }
  return all;
}

function run() {
  if (!fs.existsSync(ACTIVITY_DIR)) {
    console.error('Activity directory not found:', ACTIVITY_DIR);
    process.exit(1);
  }

  const comments = readPagedJson('comments-page-');
  const reactions = readPagedJson('reactions-page-');

  const peopleMap = new Map();
  const yearMap = new Map();
  const reactionBreakdown = {};
  const ownComments = [];
  const commentsOnThisDay = {};

  const ensurePerson = name => {
    let p = peopleMap.get(name);
    if (!p) {
      p = {
        name,
        total: 0,
        reactions: 0,
        comments: 0,
        reactionTypes: {},
      };
      peopleMap.set(name, p);
    }
    return p;
  };

  const ensureYear = year => {
    let y = yearMap.get(year);
    if (!y) {
      y = { year, comments: 0, reactions: 0 };
      yearMap.set(year, y);
    }
    return y;
  };

  // Process comments
  for (const c of comments) {
    const ts = Number(c.timestamp || 0);
    if (ts > 1) {
      const d = new Date(ts * 1000);
      const yr = d.getUTCFullYear();
      if (yr >= 2004 && yr <= 2035) {
        ensureYear(yr).comments += 1;
      }
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const key = `${mm}-${dd}`;
      if (!commentsOnThisDay[key]) commentsOnThisDay[key] = [];
      commentsOnThisDay[key].push({
        id: c.id,
        timestamp: ts,
        title: c.title || '',
        text: c.text || '',
        author: c.author || '',
      });
    }

    if (isOwnPostComment(c.title)) {
      ownComments.push({
        id: c.id,
        timestamp: ts,
        title: c.title || '',
        text: c.text || '',
      });
    }

    const person = extractTargetPerson(c.title);
    if (person) {
      const p = ensurePerson(person);
      p.comments += 1;
      p.total += 1;
    }
  }

  // Process reactions
  for (const r of reactions) {
    const ts = Number(r.timestamp || 0);
    const type = r.reaction || 'LIKE';
    reactionBreakdown[type] = (reactionBreakdown[type] || 0) + 1;

    if (ts > 1) {
      const yr = new Date(ts * 1000).getUTCFullYear();
      if (yr >= 2004 && yr <= 2035) {
        ensureYear(yr).reactions += 1;
      }
    }

    const person = extractTargetPerson(r.title);
    if (person) {
      const p = ensurePerson(person);
      p.reactions += 1;
      p.total += 1;
      p.reactionTypes[type] = (p.reactionTypes[type] || 0) + 1;
    }
  }

  // Sort ownComments ascending by timestamp for O(log N) binary search
  ownComments.sort((a, b) => a.timestamp - b.timestamp);

  // Sort each day's comments newest-first
  for (const key of Object.keys(commentsOnThisDay)) {
    commentsOnThisDay[key].sort((a, b) => b.timestamp - a.timestamp);
  }

  const topPeople = Array.from(peopleMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 30)
    .map(p => {
      let topReaction = 'LIKE';
      let topCount = -1;
      for (const [k, v] of Object.entries(p.reactionTypes)) {
        if (k === 'NONE') continue;
        if (v > topCount) {
          topCount = v;
          topReaction = k;
        }
      }
      return {
        name: p.name,
        total: p.total,
        reactions: p.reactions,
        comments: p.comments,
        topReaction,
      };
    });

  const byYear = Array.from(yearMap.values()).sort((a, b) => b.year - a.year);

  const insights = {
    totalComments: comments.length,
    totalReactions: reactions.length,
    ownPostCommentsCount: ownComments.length,
    reactionBreakdown,
    topPeople,
    byYear,
  };

  fs.writeFileSync(path.join(ACTIVITY_DIR, 'insights.json'), JSON.stringify(insights));
  fs.writeFileSync(path.join(ACTIVITY_DIR, 'own-comments.json'), JSON.stringify(ownComments));
  fs.writeFileSync(
    path.join(ACTIVITY_DIR, 'comments-on-this-day.json'),
    JSON.stringify(commentsOnThisDay)
  );

  console.log(
    `Generated activity insights: ${comments.length} comments (${ownComments.length} own-post), ${reactions.length} reactions, ${topPeople.length} top people, ${byYear.length} years.`
  );
}

run();
