<?php
declare(strict_types=1);

require_once __DIR__ . '/HttpMulti.php';
require_once __DIR__ . '/providers/WikipediaProvider.php';
require_once __DIR__ . '/providers/WikidataProvider.php';
require_once __DIR__ . '/providers/DuckDuckGoProvider.php';
require_once __DIR__ . '/providers/OpenAlexProvider.php';
require_once __DIR__ . '/providers/NbpProvider.php';

class Providers
{
    public static function gatherAll(array $subqueries, string $intent, array $allKeywords, array $config): array
    {
        $requests = [];
        $requests += WikipediaProvider::buildSearchRequests($subqueries);
        $requests += WikidataProvider::buildRequests($subqueries);
        $requests += DuckDuckGoProvider::buildRequests($subqueries);
        $requests += OpenAlexProvider::buildRequests($subqueries);

        if (NbpProvider::shouldTrigger($intent, $allKeywords)) {
            $requests += NbpProvider::buildRequests();
        }

        $connectMs = (int)($config['curl_connect_timeout_ms'] ?? 1500);
        $timeoutMs = (int)($config['curl_timeout_ms'] ?? 3800);

        $responses = HttpMulti::fetchAll($requests, $connectMs, $timeoutMs);

        $results = [];
        $providerStats = [];

        foreach ($responses as $id => $resp) {
            $prov = $requests[$id]['provider'] ?? 'unknown';
            $providerStats[$prov] = [
                'status' => $resp['status'],
                'time_ms' => $resp['time_ms'],
                'error' => $resp['error'],
            ];

            if ($resp['status'] !== 200 || $resp['body'] === '') {
                continue;
            }
            if (str_starts_with($id, 'wikidata_')) {
                $results = array_merge($results, WikidataProvider::parseResponse($resp['body'], $config));
            } elseif (str_starts_with($id, 'ddg_')) {
                $results = array_merge($results, DuckDuckGoProvider::parseResponse($resp['body'], $requests[$id], $config));
            } elseif (str_starts_with($id, 'openalex_')) {
                $results = array_merge($results, OpenAlexProvider::parseResponse($resp['body'], $config));
            } elseif ($id === 'nbp_table_a') {
                $results = array_merge($results, NbpProvider::parseResponse($resp['body'], $config));
            }
        }

        // Batch 2 (parallel): fetch full extracts for top Wikipedia pages found in batch 1
        $wikiFollowUps = WikipediaProvider::extractFollowUpRequests($responses, $requests);
        if (!empty($wikiFollowUps)) {
            $extResponses = HttpMulti::fetchAll($wikiFollowUps, $connectMs, $timeoutMs);
            foreach ($extResponses as $id => $resp) {
                if ($resp['status'] === 200 && $resp['body'] !== '') {
                    $doc = WikipediaProvider::parseExtractResponse($resp['body'], $wikiFollowUps[$id], $config);
                    if ($doc !== null) {
                        $results[] = $doc;
                    }
                }
            }
        }

        return [
            'items' => $results,
            'provider_stats' => $providerStats,
        ];
    }
}
