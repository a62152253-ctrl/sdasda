<?php
declare(strict_types=1);

class OpenAlexProvider
{
    public static function buildRequests(array $subqueries): array
    {
        $reqs = [];
        foreach (array_slice($subqueries, 0, 2) as $idx => $sq) {
            $phrase = implode(' ', array_slice($sq['keywords'], 0, 5));
            if ($phrase === '') {
                continue;
            }
            $qEnc = rawurlencode($phrase);
            $reqs["openalex_{$idx}"] = [
                'url' => "https://api.openalex.org/works?search={$qEnc}&per-page=3&sort=relevance_score:desc",
                'provider' => 'openalex',
            ];
        }
        return $reqs;
    }

    public static function parseResponse(string $body, array $config): array
    {
        $data = json_decode($body, true);
        $works = $data['results'] ?? [];
        if (!is_array($works)) {
            return [];
        }
        $out = [];
        foreach ($works as $w) {
            $title = trim((string)($w['title'] ?? ''));
            $url = (string)($w['doi'] ?? $w['id'] ?? '');
            if ($title === '' || $url === '') {
                continue;
            }
            $year = isset($w['publication_year']) ? (int)$w['publication_year'] : null;
            $cites = (int)($w['cited_by_count'] ?? 0);
            $abstract = self::reconstructAbstract($w['abstract_inverted_index'] ?? null);
            $snippet = $abstract !== ''
                ? $abstract
                : "Publikacja naukowa ({$year}), cytowania: {$cites}.";

            $baseRank = (float)($config['provider_ranks']['openalex'] ?? 0.90);
            if ($cites >= 50) {
                $baseRank = min(0.98, $baseRank + 0.05);
            }

            $out[] = [
                'title' => $title,
                'url' => $url,
                'snippet' => mb_substr($snippet, 0, 1500, 'UTF-8'),
                'full_text' => $snippet,
                'provider' => 'openalex',
                'source_rank' => $baseRank,
                'published_year' => $year,
            ];
        }
        return $out;
    }

    private static function reconstructAbstract($inv): string
    {
        if (!is_array($inv) || empty($inv)) {
            return '';
        }
        $words = [];
        foreach ($inv as $word => $positions) {
            if (!is_array($positions)) {
                continue;
            }
            foreach ($positions as $pos) {
                $words[(int)$pos] = (string)$word;
            }
        }
        ksort($words);
        return Utils::normalizeWhitespace(implode(' ', $words));
    }
}
