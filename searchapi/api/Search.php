<?php
declare(strict_types=1);

require_once __DIR__ . '/Utils.php';
require_once __DIR__ . '/Cache.php';
require_once __DIR__ . '/Providers.php';
require_once __DIR__ . '/Ranker.php';

class Search
{
    private array $config;
    private Cache $cache;

    public function __construct(array $config)
    {
        $this->config = $config;
        $this->cache = new Cache($config);
    }

    public function run(string $rawQuery, bool $skipCache = false): array
    {
        $t0 = microtime(true);
        $rawQuery = Utils::normalizeWhitespace($rawQuery);

        // Step 1: Typo correction, intent recognition, and multi-part decomposition
        $t1 = microtime(true);
        $typo = Utils::correctTypos($rawQuery, $this->config['vocabulary'] ?? []);
        $effectiveQuery = $typo['changed'] ? $typo['corrected'] : $rawQuery;
        $intent = Ranker::detectIntent($effectiveQuery);
        $subqueries = $this->decomposeQuery($effectiveQuery);
        $allKeywords = Utils::tokenize($effectiveQuery, $this->config['stop_words'] ?? []);
        $step1Ms = (int)round((microtime(true) - $t1) * 1000);

        // Step 2: Check Cache
        if (!$skipCache) {
            $cached = $this->cache->get($effectiveQuery);
            if ($cached !== null) {
                $cached['cached'] = true;
                $cached['total_ms'] = (int)round((microtime(true) - $t0) * 1000);
                return $cached;
            }
        }

        // Step 3: Parallel cURL Multi fetch across providers
        $t3 = microtime(true);
        $gathered = Providers::gatherAll($subqueries, $intent, $allKeywords, $this->config);
        $rawItems = $gathered['items'];
        $step3Ms = (int)round((microtime(true) - $t3) * 1000);

        // Step 4: Deduplicate + BM25-lite Multi-factor Ranker
        $t4 = microtime(true);
        $deduped = Ranker::deduplicate($rawItems);
        $ranked = Ranker::rank($deduped, $allKeywords, $intent, $this->config);
        $topResults = array_slice($ranked, 0, (int)($this->config['max_results'] ?? 10));
        $step4Ms = (int)round((microtime(true) - $t4) * 1000);

        // Step 5: Synthesis (confirmed facts vs forecasts + extracted dates/prices/stats)
        $t5 = microtime(true);
        $synthesis = Ranker::synthesizeAnswer($topResults, $allKeywords, $intent);
        $step5Ms = (int)round((microtime(true) - $t5) * 1000);

        $totalMs = (int)round((microtime(true) - $t0) * 1000);
        $topScore = !empty($topResults) ? (float)$topResults[0]['score'] : 0.0;

        // Strip full_text from serialized response to keep payload fast & ultra-light
        $publicResults = array_map(static function (array $r): array {
            return [
                'title' => $r['title'],
                'url' => $r['url'],
                'snippet' => mb_substr((string)$r['snippet'], 0, 320, 'UTF-8'),
                'provider' => $r['provider'],
                'providers_confirmed' => $r['providers'],
                'confirmations' => $r['confirmations'],
                'score' => $r['score'],
                'score_breakdown' => $r['score_breakdown'],
                'published_year' => $r['published_year'],
            ];
        }, $topResults);

        $response = [
            'query' => $rawQuery,
            'corrected_query' => $typo['changed'] ? $typo['corrected'] : null,
            'typo_fixes' => $typo['fixes'],
            'intent' => $intent,
            'keywords' => $allKeywords,
            'confidence' => min(0.99, round($topScore, 2)),
            'answer' => $synthesis['answer'],
            'confirmed_facts' => $synthesis['confirmed_facts'],
            'forecasts' => $synthesis['forecasts'],
            'verified_facts' => $synthesis['verified_facts'] ?? [],
            'facts' => $synthesis['facts'],
            'results_count' => count($publicResults),
            'results' => $publicResults,
            'provider_stats' => $gathered['provider_stats'],
            'steps_ms' => [
                'parse_intent' => $step1Ms,
                'curl_multi_gather' => $step3Ms,
                'dedup_and_rank' => $step4Ms,
                'synthesis' => $step5Ms,
            ],
            'total_ms' => $totalMs,
            'cached' => false,
        ];

        if (!empty($publicResults)) {
            $this->cache->set($effectiveQuery, $response);
        }
        return $response;
    }

    public function cacheStats(): array
    {
        return $this->cache->stats();
    }

    private function decomposeQuery(string $query): array
    {
        $parts = preg_split('/(?:\r?\n|\b\d+\.\s+|[?!]\s+)/u', $query) ?: [];
        $parts = array_values(array_filter(array_map('trim', $parts), static fn(string $p): bool => mb_strlen($p, 'UTF-8') > 10));

        if (count($parts) <= 1) {
            return [[
                'raw' => $query,
                'keywords' => Utils::tokenize($query, $this->config['stop_words'] ?? []),
            ]];
        }

        $maxSub = (int)($this->config['max_subqueries'] ?? 3);
        $subqueries = [];
        foreach (array_slice($parts, 0, $maxSub) as $p) {
            $kws = Utils::tokenize($p, $this->config['stop_words'] ?? []);
            if (!empty($kws)) {
                $subqueries[] = ['raw' => $p, 'keywords' => $kws];
            }
        }
        return !empty($subqueries) ? $subqueries : [[
            'raw' => $query,
            'keywords' => Utils::tokenize($query, $this->config['stop_words'] ?? []),
        ]];
    }
}
