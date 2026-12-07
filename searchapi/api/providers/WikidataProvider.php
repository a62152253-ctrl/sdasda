<?php
declare(strict_types=1);

class WikidataProvider
{
    public static function buildRequests(array $subqueries): array
    {
        $reqs = [];
        foreach (array_slice($subqueries, 0, 2) as $idx => $sq) {
            $phrase = implode(' ', array_slice($sq['keywords'], 0, 3));
            if ($phrase === '') {
                continue;
            }
            $qEnc = rawurlencode($phrase);
            $reqs["wikidata_{$idx}"] = [
                'url' => "https://www.wikidata.org/w/api.php?action=wbsearchentities&search={$qEnc}&language=pl&format=json&limit=3",
                'provider' => 'wikidata',
            ];
        }
        return $reqs;
    }

    public static function parseResponse(string $body, array $config): array
    {
        $data = json_decode($body, true);
        $items = $data['search'] ?? [];
        if (!is_array($items)) {
            return [];
        }
        $out = [];
        foreach ($items as $item) {
            $label = (string)($item['label'] ?? '');
            $desc = (string)($item['description'] ?? '');
            $url = (string)($item['concepturi'] ?? $item['url'] ?? '');
            if ($label === '' || $desc === '') {
                continue;
            }
            if (str_starts_with($url, '//')) {
                $url = 'https:' . $url;
            }
            $out[] = [
                'title' => $label,
                'url' => $url,
                'snippet' => "{$label} — {$desc}.",
                'full_text' => "{$label} — {$desc}.",
                'provider' => 'wikidata',
                'source_rank' => (float)($config['provider_ranks']['wikidata'] ?? 0.85),
                'published_year' => (int)date('Y'),
            ];
        }
        return $out;
    }
}
