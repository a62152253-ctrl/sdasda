<?php
declare(strict_types=1);

class Ranker
{
    /**
     * Recognizes query intent for dynamic scoring weights.
     */
    public static function detectIntent(string $rawQuery): string
    {
        $q = Utils::lower($rawQuery);
        if (preg_match('/\b(https?:\/\/|[a-z0-9-]+\.(?:pl|com|org|eu|gov|net)|oficjalna\s+strona)\b/u', $q)) {
            return 'navigational';
        }
        if (preg_match('/\b(ile\s+kosztuje|cena|ceny|koszt|pln|zł|euro|eur|dolar|usd|kurs|nbp|inflacja)\b/u', $q)) {
            return 'price';
        }
        if (preg_match('/\b(przeanalizuj|wpływ|statystycz|prognoz|raport|porównaj|różnice|oecd|ilo|wef|badan)\b/u', $q)) {
            return 'research';
        }
        if (preg_match('/\b(kiedy|data|daty|w\s+latach|rok|roku|historia|powstał|urodził)\b/u', $q)) {
            return 'date';
        }
        // Check if query looks like a proper noun / entity lookup (e.g. "Adam Mickiewicz", "OECD")
        if (preg_match('/^(?:[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźżA-Z0-9-]*\s*){1,3}$/u', trim($rawQuery))) {
            return 'proper_noun';
        }
        return 'informational';
    }

    /**
     * Deduplicates results by normalized URL and near-identical folded title,
     * tracking how many providers confirmed the same item.
     */
    public static function deduplicate(array $items): array
    {
        $byUrl = [];
        foreach ($items as $item) {
            $normUrl = Utils::normalizeUrl((string)($item['url'] ?? ''));
            if ($normUrl === '') {
                continue;
            }
            if (!isset($byUrl[$normUrl])) {
                $item['providers'] = [$item['provider']];
                $item['confirmations'] = 1;
                $byUrl[$normUrl] = $item;
            } else {
                $existing = &$byUrl[$normUrl];
                if (!in_array($item['provider'], $existing['providers'], true)) {
                    $existing['providers'][] = $item['provider'];
                    $existing['confirmations']++;
                }
                if (mb_strlen((string)$item['full_text'], 'UTF-8') > mb_strlen((string)$existing['full_text'], 'UTF-8')) {
                    $existing['full_text'] = $item['full_text'];
                    $existing['snippet'] = $item['snippet'];
                }
                $existing['source_rank'] = max((float)$existing['source_rank'], (float)$item['source_rank']);
            }
        }

        // Secondary title near-duplicate merge
        $deduped = [];
        foreach ($byUrl as $cand) {
            $candTitle = Utils::foldDiacritics((string)$cand['title']);
            $merged = false;
            foreach ($deduped as &$kept) {
                $keptTitle = Utils::foldDiacritics((string)$kept['title']);
                $pct = 0.0;
                similar_text($candTitle, $keptTitle, $pct);
                if ($pct >= 90.0 && $cand['provider'] !== $kept['provider']) {
                    if (!in_array($cand['provider'], $kept['providers'], true)) {
                        $kept['providers'][] = $cand['provider'];
                        $kept['confirmations']++;
                    }
                    if (mb_strlen((string)$cand['full_text'], 'UTF-8') > mb_strlen((string)$kept['full_text'], 'UTF-8')) {
                        $kept['full_text'] = $cand['full_text'];
                        $kept['snippet'] = $cand['snippet'];
                    }
                    $merged = true;
                    break;
                }
            }
            if (!$merged) {
                $deduped[] = $cand;
            }
        }

        return $deduped;
    }

    /**
     * Ranks deduplicated results using BM25-lite + multi-factor intent-weighted scoring.
     */
    public static function rank(array $items, array $keywords, string $intent, array $config): array
    {
        if (empty($items)) {
            return [];
        }

        $weights = $config['intent_weights'][$intent] ?? $config['intent_weights']['informational'];
        $docCount = count($items);

        // Compute document frequencies and average doc length for BM25-lite
        $docTokensList = [];
        $totalLen = 0;
        $df = [];
        foreach ($items as $idx => $item) {
            $tokens = Utils::tokenizeAll($item['title'] . ' ' . $item['snippet']);
            $docTokensList[$idx] = $tokens;
            $totalLen += count($tokens);
            $uniqueFolded = array_unique(array_map([Utils::class, 'foldDiacritics'], $tokens));
            foreach ($uniqueFolded as $ut) {
                $df[$ut] = ($df[$ut] ?? 0) + 1;
            }
        }
        $avgDl = max(1.0, $totalLen / $docCount);
        $currentYear = (int)date('Y');

        $scored = [];
        foreach ($items as $idx => $item) {
            $titleTokens = Utils::tokenizeAll((string)$item['title']);
            $docTokens = $docTokensList[$idx];
            $dl = max(1, count($docTokens));
            $domain = Utils::extractDomain((string)$item['url']);

            // 1. Title match (exact + fuzzy)
            $titleMatch = self::computeKeywordMatch($keywords, $titleTokens);

            // 2. Snippet match (BM25-lite + fuzzy fallback)
            $bm25 = self::computeBm25Lite($keywords, $docTokens, $dl, $avgDl, $docCount, $df);
            $fuzzySnap = self::computeKeywordMatch($keywords, $docTokens);
            $snippetMatch = min(1.0, 0.7 * $bm25 + 0.3 * $fuzzySnap);

            // 3. Source rank + multi-provider confirmation bonus
            $sourceRank = min(1.0, (float)$item['source_rank'] + 0.05 * max(0, ((int)$item['confirmations']) - 1));

            // 4. Domain match
            $domainMatch = self::computeDomainMatch($keywords, $domain);

            // 5. Freshness
            $freshness = self::computeFreshness($item['published_year'] ?? null, $currentYear);

            $score =
                $weights['title']     * $titleMatch +
                $weights['snippet']   * $snippetMatch +
                $weights['source']    * $sourceRank +
                $weights['domain']    * $domainMatch +
                $weights['freshness'] * $freshness;

            $item['score'] = round($score, 4);
            $item['score_breakdown'] = [
                'title_match' => round($titleMatch, 3),
                'snippet_match' => round($snippetMatch, 3),
                'source_rank' => round($sourceRank, 3),
                'domain_match' => round($domainMatch, 3),
                'freshness' => round($freshness, 3),
            ];
            $scored[] = $item;
        }

        usort($scored, static fn(array $a, array $b): int => $b['score'] <=> $a['score']);
        return $scored;
    }

    /**
     * Builds structured synthesis separating confirmed facts from forecasts.
     */
    public static function synthesizeAnswer(array $rankedItems, array $keywords, string $intent): array
    {
        if (empty($rankedItems)) {
            return [
                'answer' => 'Brak wystarczających danych w darmowych źródłach dla podanego zapytania.',
                'confirmed_facts' => [],
                'forecasts' => [],
                'verified_facts' => [],
                'facts' => ['dates' => [], 'prices' => [], 'stats' => []],
            ];
        }

        $topDocs = array_slice($rankedItems, 0, 8);
        $combinedText = implode("\n", array_map(static fn($d) => (string)$d['full_text'], $topDocs));
        $topScore = (float)($rankedItems[0]['score'] ?? 0.0);

        $rawCandidates = [];
        foreach ($topDocs as $doc) {
            $sentences = preg_split('/(?<=[.!?])\s+/u', (string)$doc['full_text']) ?: [];
            $docProvider = (string)($doc['provider'] ?? 'unknown');
            $docTitle = (string)($doc['title'] ?? '');
            $docUrl = (string)($doc['url'] ?? '');
            $docDomain = Utils::extractDomain($docUrl);
            $docScore = (float)($doc['score'] ?? 0.0);

            foreach ($sentences as $s) {
                $s = trim($s);
                $sLen = mb_strlen($s, 'UTF-8');
                if ($sLen < 25 || $sLen > 450) {
                    continue;
                }
                $sTokens = Utils::tokenizeAll($s);
                if (count($sTokens) < 4) {
                    continue;
                }
                $kwScore = self::computeKeywordMatch($keywords, $sTokens);
                $hasDate = (bool)preg_match('/\b(?:1\d{3}|20\d{2}|966)\b/', $s);
                $hasPrice = (bool)preg_match('/(?:zł|PLN|EUR|USD|\$|€|£)(?!\p{L})/iu', $s);
                $hasStat = (bool)preg_match('/\b\d+(?:[.,]\d+)?\s*(?:%|(?:proc\.|procent|mln|mld)(?!\p{L}))/iu', $s);

                // Filter out off-topic sentences unless they carry a concrete metric on a strong doc
                if (!empty($keywords) && $kwScore < 0.12 && !(($hasPrice || $hasStat) && $docScore >= 0.45)) {
                    continue;
                }

                $bonus = 0.0;
                if ($intent === 'date' && $hasDate) {
                    $bonus += 0.35;
                }
                if ($intent === 'price' && $hasPrice) {
                    $bonus += 0.40;
                }
                if ($hasStat) {
                    $bonus += 0.25;
                }
                $totalScore = ($kwScore * 0.75 + $bonus) * ($docScore + 0.2);

                $numbers = self::extractKeyNumbers($s);
                $rawCandidates[] = [
                    'score' => $totalScore,
                    'kw_score' => $kwScore,
                    'text' => $s,
                    'provider' => $docProvider,
                    'domain' => $docDomain,
                    'title' => $docTitle,
                    'url' => $docUrl,
                    'numbers' => $numbers,
                ];
            }
        }

        usort($rawCandidates, static fn($a, $b) => $b['score'] <=> $a['score']);

        // Cross-source fact clustering & corroboration
        $clusters = [];
        foreach ($rawCandidates as $cand) {
            $matchedIdx = null;
            foreach ($clusters as $idx => $cl) {
                $sim = Utils::tokenJaccard($cand['text'], $cl['text']);
                $sharedNum = !empty(array_intersect($cand['numbers'], $cl['numbers']));
                if ($sim >= 0.45 || ($sharedNum && $sim >= 0.25)) {
                    $matchedIdx = $idx;
                    break;
                }
            }

            $srcEntry = [
                'provider' => $cand['provider'],
                'title' => $cand['title'],
                'url' => $cand['url'],
            ];

            if ($matchedIdx === null) {
                $clusters[] = [
                    'text' => $cand['text'],
                    'base_score' => $cand['score'],
                    'kw_score' => $cand['kw_score'],
                    'numbers' => $cand['numbers'],
                    'sources' => [$srcEntry],
                    'source_keys' => [$cand['provider'] . '|' . $cand['domain']],
                    'confirmations' => 1,
                    'final_score' => $cand['score'],
                ];
            } else {
                $srcKey = $cand['provider'] . '|' . $cand['domain'];
                if (!in_array($srcKey, $clusters[$matchedIdx]['source_keys'], true)) {
                    $clusters[$matchedIdx]['source_keys'][] = $srcKey;
                    $clusters[$matchedIdx]['sources'][] = $srcEntry;
                    $clusters[$matchedIdx]['confirmations']++;
                    $confCount = $clusters[$matchedIdx]['confirmations'];
                    $clusters[$matchedIdx]['final_score'] = $clusters[$matchedIdx]['base_score'] * (1.0 + 0.35 * ($confCount - 1));
                    if (mb_strlen($cand['text'], 'UTF-8') > mb_strlen($clusters[$matchedIdx]['text'], 'UTF-8')
                        && mb_strlen($cand['text'], 'UTF-8') <= 340) {
                        $clusters[$matchedIdx]['text'] = $cand['text'];
                    }
                }
            }
        }

        usort($clusters, static fn($a, $b) => $b['final_score'] <=> $a['final_score']);

        $confirmed = [];
        $forecasts = [];
        $verifiedFacts = [];
        $confirmedLines = [];
        $forecastLines = [];
        $forecastRe = '/\b(prognoz\w*|szacuj\w*|przewiduj\w*|do\s+203\d|w\s+przyszłości|może\s+zastąpić|mogą\s+stracić|will\s+|expected\s+to|forecast|by\s+2030)\b/iu';

        foreach ($clusters as $cl) {
            $txt = $cl['text'];
            $isForecast = (bool)preg_match($forecastRe, $txt);
            $confCount = $cl['confirmations'];
            $provNames = array_values(array_unique(array_map(static fn($s) => $s['provider'], $cl['sources'])));
            $provLabel = implode(', ', $provNames);
            $factConfidence = min(0.99, round(min(1.0, $cl['kw_score'] * 0.6 + ($confCount > 1 ? 0.35 : 0.15) + $topScore * 0.3), 2));

            if ($isForecast && count($forecasts) < 4) {
                $forecasts[] = $txt;
                $forecastLines[] = "🔮 [{$provLabel}] {$txt}";
                $verifiedFacts[] = [
                    'text' => $txt,
                    'status' => 'forecast',
                    'confirmations' => $confCount,
                    'sources' => $cl['sources'],
                    'confidence' => $factConfidence,
                ];
            } elseif (!$isForecast && count($confirmed) < 5) {
                $confirmed[] = $txt;
                $prefix = $confCount >= 2
                    ? "✅ [potwierdzone przez {$confCount} źródła: {$provLabel}]"
                    : "• [{$provLabel}]";
                $confirmedLines[] = "{$prefix} {$txt}";
                $verifiedFacts[] = [
                    'text' => $txt,
                    'status' => $confCount >= 2 ? 'corroborated' : 'single_source',
                    'confirmations' => $confCount,
                    'sources' => $cl['sources'],
                    'confidence' => $factConfidence,
                ];
            }
            if (count($confirmed) >= 5 && count($forecasts) >= 4) {
                break;
            }
        }

        $sections = [];
        if ($topScore < 0.38) {
            $pct = (int)round($topScore * 100);
            $sections[] = "⚠️ Niska trafność dopasowania do źródeł ({$pct}%) — poniższe informacje mogą być tylko luźno powiązane z zapytaniem.";
        }
        if (!empty($confirmedLines)) {
            $sections[] = "📌 Potwierdzone fakty:\n" . implode("\n", $confirmedLines);
        }
        if (!empty($forecastLines)) {
            $sections[] = "🔮 Prognozy i analizy:\n" . implode("\n", $forecastLines);
        }

        return [
            'answer' => !empty($sections) ? implode("\n\n", $sections) : mb_substr((string)$topDocs[0]['snippet'], 0, 800, 'UTF-8'),
            'confirmed_facts' => $confirmed,
            'forecasts' => $forecasts,
            'verified_facts' => $verifiedFacts,
            'facts' => [
                'dates' => Utils::extractDates($combinedText, 12),
                'prices' => Utils::extractPrices($combinedText, 8),
                'stats' => Utils::extractStats($combinedText, 10),
            ],
        ];
    }

    private static function extractKeyNumbers(string $text): array
    {
        preg_match_all('/\b\d+(?:[.,]\d+)?\b/', $text, $m);
        return array_values(array_unique($m[0] ?? []));
    }

    private static function computeKeywordMatch(array $keywords, array $targetTokens): float
    {
        if (empty($keywords) || empty($targetTokens)) {
            return 0.0;
        }
        $sum = 0.0;
        foreach ($keywords as $kw) {
            $sum += Utils::fuzzyTokenMatchScore($kw, $targetTokens);
        }
        return min(1.0, $sum / count($keywords));
    }

    private static function computeBm25Lite(array $keywords, array $docTokens, int $dl, float $avgDl, int $docCount, array $df): float
    {
        if (empty($keywords) || empty($docTokens)) {
            return 0.0;
        }
        $k1 = 1.2;
        $b = 0.75;
        $tfMap = [];
        foreach ($docTokens as $t) {
            $f = Utils::foldDiacritics($t);
            $tfMap[$f] = ($tfMap[$f] ?? 0) + 1;
        }

        $score = 0.0;
        $maxPossible = 0.0;
        foreach ($keywords as $kw) {
            $fKw = Utils::foldDiacritics($kw);
            $tf = (float)($tfMap[$fKw] ?? 0);
            $n = (float)($df[$fKw] ?? 0);
            if ($tf === 0.0 && strlen($fKw) >= 5) {
                $kwLen = strlen($fKw);
                foreach ($tfMap as $tok => $cnt) {
                    $tok = (string)$tok;
                    $tLen = strlen($tok);
                    $minL = min($kwLen, $tLen);
                    if ($minL >= 5 && abs($kwLen - $tLen) <= 3 && strncmp($fKw, $tok, $minL - 2) === 0) {
                        $tf += 0.75 * $cnt;
                        $n = max($n, (float)($df[$tok] ?? 1));
                    }
                }
            }
            $idf = log(1.0 + ($docCount - $n + 0.5) / ($n + 0.5));
            $maxPossible += $idf * ($k1 + 1.0);
            if ($tf > 0) {
                $score += $idf * (($tf * ($k1 + 1.0)) / ($tf + $k1 * (1.0 - $b + $b * ($dl / $avgDl))));
            }
        }
        return $maxPossible > 0 ? min(1.0, $score / $maxPossible) : 0.0;
    }

    private static function computeDomainMatch(array $keywords, string $domain): float
    {
        if ($domain === '' || empty($keywords)) {
            return 0.0;
        }
        $hits = 0;
        foreach ($keywords as $kw) {
            $fKw = Utils::foldDiacritics($kw);
            if (strlen($fKw) >= 2 && str_contains($domain, $fKw)) {
                $hits++;
            }
        }
        return $hits > 0 ? min(1.0, 0.5 + 0.5 * ($hits / count($keywords))) : 0.0;
    }

    private static function computeFreshness(?int $year, int $currentYear): float
    {
        if ($year === null) {
            return 0.5;
        }
        $age = max(0, $currentYear - $year);
        if ($age === 0) {
            return 1.0;
        }
        if ($age === 1) {
            return 0.85;
        }
        if ($age <= 3) {
            return 0.70;
        }
        if ($age <= 7) {
            return 0.45;
        }
        return 0.25;
    }
}
