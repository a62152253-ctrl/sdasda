<?php
declare(strict_types=1);

class Utils
{
    private static array $diacriticsMap = [
        'ą' => 'a', 'ć' => 'c', 'ę' => 'e', 'ł' => 'l', 'ń' => 'n',
        'ó' => 'o', 'ś' => 's', 'ź' => 'z', 'ż' => 'z',
        'Ą' => 'a', 'Ć' => 'c', 'Ę' => 'e', 'Ł' => 'l', 'Ń' => 'n',
        'Ó' => 'o', 'Ś' => 's', 'Ź' => 'z', 'Ż' => 'z',
    ];

    public static function lower(string $text): string
    {
        return mb_strtolower(trim($text), 'UTF-8');
    }

    public static function foldDiacritics(string $text): string
    {
        return strtr(self::lower($text), self::$diacriticsMap);
    }

    public static function normalizeWhitespace(string $text): string
    {
        return trim((string)preg_replace('/\s+/u', ' ', $text));
    }

    /**
     * Tokenizes text into normalized lowercase words, removing stop words.
     * Keeps tokens >= 2 chars (numbers >= 2 chars like 2024, 2030 are kept!).
     */
    public static function tokenize(string $text, array $stopWords = [], bool $keepNumbers = true): array
    {
        $clean = self::lower($text);
        preg_match_all('/[\p{L}\p{N}]{2,}/u', $clean, $matches);
        $tokens = $matches[0] ?? [];
        $stopMap = array_flip($stopWords);

        $out = [];
        foreach ($tokens as $tok) {
            if (!$keepNumbers && ctype_digit($tok)) {
                continue;
            }
            if (isset($stopMap[$tok])) {
                continue;
            }
            if (mb_strlen($tok, 'UTF-8') < 3 && !ctype_digit($tok) && !in_array($tok, ['ai', 'it', 'ue', 'pl', 'de'], true)) {
                continue;
            }
            $out[] = $tok;
        }
        return array_values(array_unique($out));
    }

    /**
     * All tokens (including repeated ones) for BM25 term-frequency calculation.
     */
    public static function tokenizeAll(string $text): array
    {
        $clean = self::lower($text);
        preg_match_all('/[\p{L}\p{N}]{2,}/u', $clean, $matches);
        return $matches[0] ?? [];
    }

    /**
     * Typo correction using Levenshtein distance on folded ASCII forms.
     * Returns ['corrected' => string, 'changed' => bool, 'fixes' => array].
     */
    public static function correctTypos(string $query, array $vocabulary): array
    {
        $words = preg_split('/\s+/u', trim($query)) ?: [];
        $fixes = [];
        $rebuilt = [];
        $vocabFolded = [];
        foreach ($vocabulary as $v) {
            $vocabFolded[self::foldDiacritics($v)] = $v;
        }

        foreach ($words as $w) {
            $stripped = trim($w, ".,?!:;\"'()[]");
            $low = self::lower($stripped);
            $folded = self::foldDiacritics($stripped);
            $len = strlen($folded);

            if ($len < 4 || ctype_digit($folded) || isset($vocabFolded[$folded])) {
                $rebuilt[] = $w;
                continue;
            }

            $bestWord = null;
            $bestDist = 99;
            $maxAllowed = $len >= 7 ? 2 : 1;

            foreach ($vocabFolded as $vf => $originalVocab) {
                if (abs(strlen($vf) - $len) > $maxAllowed) {
                    continue;
                }
                $d = levenshtein($folded, $vf);
                // Count single adjacent character transposition (e.g. ryenk -> rynek) as distance 1
                if ($d === 2 && $len === strlen($vf)) {
                    $diffs = [];
                    for ($i = 0; $i < $len; $i++) {
                        if ($folded[$i] !== $vf[$i]) {
                            $diffs[] = $i;
                        }
                    }
                    if (count($diffs) === 2 && $diffs[1] === $diffs[0] + 1
                        && $folded[$diffs[0]] === $vf[$diffs[1]] && $folded[$diffs[1]] === $vf[$diffs[0]]) {
                        $d = 1;
                    }
                }
                if ($d > 0 && $d <= $maxAllowed && $d < $bestDist) {
                    $bestDist = $d;
                    $bestWord = $originalVocab;
                }
            }

            if ($bestWord !== null && $bestWord !== $low) {
                $fixes[$stripped] = $bestWord;
                $rebuilt[] = str_replace($stripped, $bestWord, $w);
            } else {
                $rebuilt[] = $w;
            }
        }

        return [
            'corrected' => implode(' ', $rebuilt),
            'changed' => count($fixes) > 0,
            'fixes' => $fixes,
        ];
    }

    /**
     * Fuzzy similarity ratio [0..1] between token and text tokens.
     */
    public static function fuzzyTokenMatchScore(string $token, array $docTokens): float
    {
        $fTok = self::foldDiacritics($token);
        if (strlen($fTok) < 2) {
            return 0.0;
        }

        $best = 0.0;
        $tokLen = strlen($fTok);
        foreach ($docTokens as $dt) {
            $fDt = self::foldDiacritics($dt);
            if ($fTok === $fDt) {
                return 1.0;
            }
            $dtLen = strlen($fDt);
            if (str_contains($fDt, $fTok) || str_contains($fTok, $fDt)) {
                $best = max($best, 0.85);
                continue;
            }
            // Polish/inflection prefix stem match (e.g. europa/europie, polska/polsce, sztuczna/sztucznej)
            $minLen = min($tokLen, $dtLen);
            if ($minLen >= 5 && abs($tokLen - $dtLen) <= 3) {
                $prefixLen = $minLen - 2;
                if ($prefixLen >= 4 && strncmp($fTok, $fDt, $prefixLen) === 0) {
                    $best = max($best, 0.82);
                    continue;
                }
            }
            if ($tokLen >= 4 && abs($tokLen - $dtLen) <= 2) {
                $dist = levenshtein($fTok, $fDt);
                if ($dist <= 1) {
                    $best = max($best, 0.75);
                } elseif ($dist === 2 && $tokLen >= 6) {
                    $best = max($best, 0.60);
                }
            }
        }
        return $best;
    }

    /**
     * Computes folded token Jaccard similarity [0..1] between two texts (for fact corroboration).
     */
    public static function tokenJaccard(string $a, string $b): float
    {
        $ta = array_unique(array_filter(
            array_map([self::class, 'foldDiacritics'], self::tokenizeAll($a)),
            static fn(string $t): bool => strlen($t) >= 3
        ));
        $tb = array_unique(array_filter(
            array_map([self::class, 'foldDiacritics'], self::tokenizeAll($b)),
            static fn(string $t): bool => strlen($t) >= 3
        ));
        if (empty($ta) || empty($tb)) {
            return 0.0;
        }
        $inter = count(array_intersect($ta, $tb));
        if ($inter === 0) {
            return 0.0;
        }
        $union = count(array_unique(array_merge($ta, $tb)));
        return $union > 0 ? $inter / $union : 0.0;
    }

    /**
     * Normalizes URLs for reliable cross-provider deduplication.
     */
    public static function normalizeUrl(string $url): string
    {
        $parts = parse_url(trim($url));
        if (!$parts || empty($parts['host'])) {
            return strtolower(trim($url, '/ '));
        }
        $host = strtolower(preg_replace('/^www\./i', '', $parts['host']));
        $path = rtrim(rawurldecode($parts['path'] ?? ''), '/');
        $query = '';
        if (!empty($parts['query'])) {
            parse_str($parts['query'], $q);
            foreach (['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'gclid'] as $trk) {
                unset($q[$trk]);
            }
            if (!empty($q)) {
                ksort($q);
                $query = '?' . http_build_query($q);
            }
        }
        return $host . strtolower($path) . $query;
    }

    public static function extractDomain(string $url): string
    {
        $host = parse_url($url, PHP_URL_HOST);
        if (!is_string($host)) {
            return '';
        }
        return strtolower(preg_replace('/^www\./i', '', $host));
    }

    public static function extractDates(string $text, int $limit = 12): array
    {
        $pattern = '/\b(?:\d{1,2}\s+(?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)\s+\d{3,4}(?:\s*r\.?)?|\d{4}-\d{2}-\d{2}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|(?:1\d{3}|20\d{2}|966)(?:\s*(?:r\.|roku))?)\b/iu';
        preg_match_all($pattern, $text, $m);
        return array_slice(array_values(array_unique(array_map('trim', $m[0] ?? []))), 0, $limit);
    }

    public static function extractPrices(string $text, int $limit = 10): array
    {
        $pattern = '/\b\d+(?:[.,\s]\d{1,3})*(?:[.,]\d{1,4})?\s*(?:zł|PLN|EUR|USD|GBP|CHF|\$|€|£)(?!\p{L})/iu';
        preg_match_all($pattern, $text, $m);
        return array_slice(array_values(array_unique(array_map('trim', $m[0] ?? []))), 0, $limit);
    }

    public static function extractStats(string $text, int $limit = 10): array
    {
        $pattern = '/\b\d+(?:[.,]\d+)?\s*(?:%|(?:proc\.|procent|mln|mld|tys\.|million|billion)(?!\p{L}))/iu';
        preg_match_all($pattern, $text, $m);
        return array_slice(array_values(array_unique(array_map('trim', $m[0] ?? []))), 0, $limit);
    }
}
