// Vercel Serverless Function: data
// Отдаёт актуальный public/data.json прямо из GitHub API (без 5-минутного кэша raw.githubusercontent.com).
//
//   GET /api/data          → { sha, data }, кэш на CDN Vercel 10 с (для сайта)
//   GET /api/data?fresh=1  → { sha, data }, без кэша (для CMS)
//
// Переменные окружения те же, что у save-data: GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, DATA_FILE_PATH.

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const token    = process.env.GITHUB_TOKEN;
    const owner    = process.env.GITHUB_OWNER;
    const repo     = process.env.GITHUB_REPO;
    const branch   = process.env.GITHUB_BRANCH || 'master';
    const filePath = process.env.DATA_FILE_PATH || 'public/data.json';

    if (!token || !owner || !repo) {
        return res.status(500).json({ error: 'Missing env vars: GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO' });
    }

    try {
        const ghRes = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2022-11-28',
                },
            }
        );
        if (!ghRes.ok) {
            return res.status(502).json({ error: `GitHub GET failed: ${await ghRes.text()}` });
        }
        const file = await ghRes.json();
        const data = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));

        const fresh = req.query && req.query.fresh;
        res.setHeader(
            'Cache-Control',
            fresh ? 'no-store' : 'public, max-age=0, s-maxage=10, stale-while-revalidate=300'
        );
        return res.status(200).json({ sha: file.sha, data });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
};
