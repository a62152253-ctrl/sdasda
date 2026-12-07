<?php
declare(strict_types=1);

class WikipediaProvider
{
    public static function buildSearchRequests(array $subqueries): array
    {
        $reqs = [];
        foreach ($subqueries as $idx => $sq) {
            $phrase = implode(' ', array_slice($sq['keywords'], 0, 5));
            if ($phrase === '') {
                continue;
            }
            $qEnc = rawurlencode($phrase);
            $reqs["wiki_pl_{$idx}"] = [
                'url' => "https://pl.wikipedia.org/w/api.php?action=query&list=search&srsearch={$qEnc}&format=json&utf8=1&srlimit=3",
                'provider' => 'wikipedia_pl',
                'lang' => 'pl',
            ];
            $reqs["wiki_en_{$idx}"] = [
                'url' => "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={$qEnc}&format=json&utf8=1&srlimit=2",
                'provider' => 'wikipedia_en',
                'lang' => 'en',
            ];
        }
        return $reqs;
    }

    /**
     * Parses search hits and builds extract follow-up requests for deeper snippets.
     */
    public static function extractFollowUpRequests(array $searchResponses, array $requestMeta): array
    {
        $followUps = [];
        $seenTitles = [];
        foreach ($searchResponses as $id => $resp) {
            if (!str_starts_with($id, 'wiki_') || ($resp['status'] ?? 0) !== 200) {
                continue;
            }
            $data = json_decode($resp['body'], true);
            $hits = $data['query']['search'] ?? [];
            $lang = $requestMeta[$id]['lang'] ?? 'pl';
            $provider = $requestMeta[$id]['provider'] ?? 'wikipedia_pl';

            foreach (array_slice($hits, 0, 2) as $item) {
                $title = (string)($item['title'] ?? '');
                if ($title === '') {
                    continue;
                }
                $key = "{$lang}:{$title}";
                if (isset($seenTitles[$key])) {
                    continue;
                }
                $seenTitles[$key] = true;
                $tEnc = rawurlencode($title);
                $followUps["wikiext_{$lang}_" . count($followUps)] = [
                    'url' => "https://{$lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=4500&titles={$tEnc}&format=json&utf8=1",
                    'provider' => $provider,
                    'lang' => $lang,
                    'title' => $title,
                    'timestamp' => $item['timestamp'] ?? null,
                ];
            }
        }
        return $followUps;
    }

    public static function parseExtractResponse(string $body, array $meta, array $config): ?array
    {
        $data = json_decode($body, true);
        $pages = $data['query']['pages'] ?? [];
        if (!is_array($pages)) {
            return null;
        }
        foreach ($pages as $page) {
            if (!is_array($page) || empty($page['extract'])) {
                continue;
            }
            $title = (string)($page['title'] ?? $meta['title'] ?? '');
            $clean = (string)preg_replace('/={2,}\s*[^=]+\s*={2,}/u', ' ', (string)$page['extract']);
            $clean = Utils::normalizeWhitespace($clean);
            if ($clean === '') {
                continue;
            }
            $lang = $meta['lang'] ?? 'pl';
            $provider = $meta['provider'] ?? 'wikipedia_pl';
            $year = null;
            if (!empty($meta['timestamp']) && preg_match('/^(\d{4})/', (string)$meta['timestamp'], $ym)) {
                $year = (int)$ym[1];
            }

            return [
                'title' => $title,
                'url' => "https://{$lang}.wikipedia.org/wiki/" . rawurlencode(str_replace(' ', '_', $title)),
                'snippet' => mb_substr($clean, 0, 2500, 'UTF-8'),
                'full_text' => $clean,
                'provider' => $provider,
                'source_rank' => (float)($config['provider_ranks'][$provider] ?? 0.9),
                'published_year' => $year,
            ];
        }
        return null;
    }
}
