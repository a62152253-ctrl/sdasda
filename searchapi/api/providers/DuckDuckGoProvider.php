<?php
declare(strict_types=1);

class DuckDuckGoProvider
{
    public static function buildRequests(array $subqueries): array
    {
        $reqs = [];
        foreach (array_slice($subqueries, 0, 2) as $idx => $sq) {
            $phrase = implode(' ', array_slice($sq['keywords'], 0, 4));
            if ($phrase === '') {
                continue;
            }
            $qEnc = rawurlencode($phrase);
            $reqs["ddg_{$idx}"] = [
                'url' => "https://api.duckduckgo.com/?q={$qEnc}&format=json&no_html=1&skip_disambig=1",
                'provider' => 'duckduckgo',
                'phrase' => $phrase,
            ];
        }
        return $reqs;
    }

    public static function parseResponse(string $body, array $meta, array $config): array
    {
        $data = json_decode($body, true);
        if (!is_array($data)) {
            return [];
        }
        $out = [];
        $abstract = trim((string)($data['AbstractText'] ?? ''));
        $absUrl = trim((string)($data['AbstractURL'] ?? ''));
        $heading = trim((string)($data['Heading'] ?? ($meta['phrase'] ?? 'DuckDuckGo')));

        if ($abstract !== '' && $absUrl !== '') {
            $out[] = [
                'title' => $heading,
                'url' => $absUrl,
                'snippet' => $abstract,
                'full_text' => $abstract,
                'provider' => 'duckduckgo',
                'source_rank' => (float)($config['provider_ranks']['duckduckgo'] ?? 0.78),
                'published_year' => null,
            ];
        }

        $topics = $data['RelatedTopics'] ?? [];
        if (is_array($topics)) {
            $count = 0;
            foreach ($topics as $t) {
                if (!is_array($t) || empty($t['Text']) || empty($t['FirstURL'])) {
                    continue;
                }
                $txt = Utils::normalizeWhitespace(strip_tags((string)$t['Text']));
                if ($txt === '') {
                    continue;
                }
                $out[] = [
                    'title' => mb_substr($txt, 0, 80, 'UTF-8'),
                    'url' => (string)$t['FirstURL'],
                    'snippet' => $txt,
                    'full_text' => $txt,
                    'provider' => 'duckduckgo',
                    'source_rank' => (float)($config['provider_ranks']['duckduckgo'] ?? 0.78) - 0.08,
                    'published_year' => null,
                ];
                if (++$count >= 2) {
                    break;
                }
            }
        }
        return $out;
    }
}
