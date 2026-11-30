// Загрузка data.json.
// 1. /api/data — читает файл из GitHub API, правки из CMS видны сразу.
// 2. GitHub Raw — запасной вариант (CDN кэширует до 5 минут, ?t= не помогает).
// 3. /data.json из сборки — последний вариант (обновляется только при пересборке).

const ghOwner  = import.meta.env.VITE_GITHUB_OWNER;
const ghRepo   = import.meta.env.VITE_GITHUB_REPO;
const ghBranch = import.meta.env.VITE_GITHUB_BRANCH || 'master';
const RAW_URL  = (ghOwner && ghRepo)
    ? `https://raw.githubusercontent.com/${ghOwner}/${ghRepo}/${ghBranch}/public/data.json`
    : null;

export interface LoadedData<T = any> {
    data: T;
    /** SHA файла в GitHub — есть только при загрузке через /api/data */
    sha: string | null;
}

async function fetchJson(url: string, timeoutMs: number): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

export async function loadData<T = any>({ fresh = false } = {}): Promise<LoadedData<T>> {
    try {
        const json = await fetchJson(fresh ? '/api/data?fresh=1' : '/api/data', 6000);
        if (json && json.data) return { data: json.data, sha: json.sha ?? null };
        throw new Error('Unexpected /api/data response');
    } catch (err) {
        console.warn('/api/data недоступен, пробуем запасные источники', err);
    }

    if (RAW_URL) {
        try {
            return { data: await fetchJson(`${RAW_URL}?t=${Date.now()}`, 6000), sha: null };
        } catch (err) {
            console.warn('GitHub Raw недоступен, fallback на /data.json', err);
        }
    }

    return { data: await fetchJson(`/data.json?t=${Date.now()}`, 10000), sha: null };
}
