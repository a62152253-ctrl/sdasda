<?php
declare(strict_types=1);

$config = require dirname(__DIR__) . '/api/config.php';
require_once dirname(__DIR__) . '/api/Search.php';

$passed = 0;
function assertTrue(bool $cond, string $msg): void
{
    global $passed;
    if (!$cond) {
        fwrite(STDERR, "FAIL: {$msg}\n");
        exit(1);
    }
    $passed++;
    echo "PASS: {$msg}\n";
}

// 1. Typo correction & tokenization tests
$typo = Utils::correctTypos('sztuzcna inteligencja ryenk, pracy?', $config['vocabulary']);
assertTrue($typo['changed'] === true, 'Detects typos in Polish query');
assertTrue(str_contains($typo['corrected'], 'inteligencja'), 'Keeps valid terms intact');
assertTrue(str_contains($typo['corrected'], 'sztuczna'), 'Corrects sztuzcna -> sztuczna');
assertTrue(str_contains($typo['corrected'], 'rynek,'), 'Corrects ryenk -> rynek while preserving punctuation');

$cleanTypo = Utils::correctTypos('kurs euro 2026', $config['vocabulary']);
assertTrue($cleanTypo['changed'] === false && empty($cleanTypo['fixes']), 'Leaves clean query unchanged');

$tokens = Utils::tokenize('Czy sztuczna inteligencja i AI w 2024 oraz 2030 w UE?', $config['stop_words']);
assertTrue(in_array('ai', $tokens, true) && in_array('ue', $tokens, true), 'Keeps 2-char allowlisted domain tokens (ai, ue)');
assertTrue(in_array('2024', $tokens, true) && in_array('2030', $tokens, true), 'Keeps numeric year tokens (2024, 2030)');
assertTrue(!in_array('czy', $tokens, true) && !in_array('oraz', $tokens, true), 'Strips Polish stop words');
assertTrue(Utils::fuzzyTokenMatchScore('europa', ['europie']) >= 0.80, 'Matches Polish inflected forms (europa <-> europie)');

// 2. Intent recognition tests (all 6 calibrated intents)
assertTrue(Ranker::detectIntent('nbp.pl kurs euro') === 'navigational', 'Detects navigational intent');
assertTrue(Ranker::detectIntent('Ile kosztuje chleb i euro w Polsce?') === 'price', 'Detects price intent');
assertTrue(Ranker::detectIntent('Kiedy powstała Polska w 966 roku?') === 'date', 'Detects date intent');
assertTrue(Ranker::detectIntent('Przeanalizuj wpływ AI i prognozy OECD na rynek pracy') === 'research', 'Detects research intent');
assertTrue(Ranker::detectIntent('Adam Mickiewicz') === 'proper_noun', 'Detects proper_noun intent');
assertTrue(Ranker::detectIntent('jak działa fotosynteza u roślin') === 'informational', 'Detects informational intent');

// 3. URL normalization & deduplication calibration
$dupItems = [
    [
        'title' => 'Sztuczna inteligencja',
        'url' => 'https://pl.wikipedia.org/wiki/Sztuczna_inteligencja?utm_source=test&fbclid=123',
        'snippet' => 'Sztuczna inteligencja (AI) to dziedzina informatyki zajmująca się modelowaniem procesów poznawczych.',
        'full_text' => 'Sztuczna inteligencja (AI) to dziedzina informatyki zajmująca się modelowaniem procesów poznawczych.',
        'provider' => 'wikipedia_pl',
        'source_rank' => 0.92,
        'published_year' => 2026,
    ],
    [
        'title' => 'Sztuczna inteligencja',
        'url' => 'https://www.pl.wikipedia.org/wiki/Sztuczna_inteligencja/',
        'snippet' => 'Krótki opis AI.',
        'full_text' => 'Krótki opis AI.',
        'provider' => 'duckduckgo',
        'source_rank' => 0.78,
        'published_year' => 2025,
    ],
    [
        'title' => 'Sztuczna inteligencja w Polsce',
        'url' => 'https://example.com/ai-polska',
        'snippet' => 'Opis rozwoju AI w Polsce.',
        'full_text' => 'Opis rozwoju AI w Polsce.',
        'provider' => 'openalex',
        'source_rank' => 0.90,
        'published_year' => 2026,
    ],
];
$deduped = Ranker::deduplicate($dupItems);
assertTrue(count($deduped) === 2, 'Deduplicates normalized URLs with tracking params while preserving distinct pages');
assertTrue($deduped[0]['confirmations'] === 2, 'Merges provider confirmations count (2x)');
assertTrue(count($deduped[0]['providers']) === 2, 'Tracks both confirming providers');
assertTrue(str_contains($deduped[0]['full_text'], 'dziedzina informatyki'), 'Keeps longer full_text when merging duplicates');
assertTrue(abs($deduped[0]['source_rank'] - 0.92) < 0.001, 'Preserves highest source_rank on merge');

// Near-identical title deduplication across providers
$titleDupItems = [
    [
        'title' => 'Kursy walut NBP Tabela A',
        'url' => 'https://nbp.pl/tabela-a',
        'snippet' => 'Aktualne kursy NBP.',
        'full_text' => 'Aktualne kursy NBP.',
        'provider' => 'nbp',
        'source_rank' => 0.98,
        'published_year' => 2026,
    ],
    [
        'title' => 'Kursy walut NBP Tabela A.',
        'url' => 'https://mirror.example.org/nbp-tabela',
        'snippet' => 'Kopia.',
        'full_text' => 'Kopia.',
        'provider' => 'duckduckgo',
        'source_rank' => 0.70,
        'published_year' => 2026,
    ],
];
$titleDeduped = Ranker::deduplicate($titleDupItems);
assertTrue(count($titleDeduped) === 1 && $titleDeduped[0]['confirmations'] === 2, 'Merges near-identical titles across distinct providers');

// 4. Ranking calibration tests (BM25 + intent weights + freshness + confirmations)
assertTrue(Ranker::rank([], ['euro'], 'price', $config) === [], 'Empty candidates rank returns empty array');

$candidates = [
    [
        'title' => 'Ogólna informacja o technologii',
        'url' => 'https://example.org/blog/1',
        'snippet' => 'Różne rzeczy o komputerach.',
        'full_text' => 'Różne rzeczy o komputerach.',
        'provider' => 'duckduckgo',
        'providers' => ['duckduckgo'],
        'confirmations' => 1,
        'source_rank' => 0.70,
        'published_year' => 2018,
    ],
    [
        'title' => 'Kursy walut NBP euro',
        'url' => 'https://nbp.pl/kursy/euro',
        'snippet' => 'Aktualny oficjalny kurs euro NBP wynosi 4.25 PLN w 2026 roku.',
        'full_text' => 'Aktualny oficjalny kurs euro NBP wynosi 4.25 PLN w 2026 roku.',
        'provider' => 'nbp',
        'providers' => ['nbp'],
        'confirmations' => 1,
        'source_rank' => 0.98,
        'published_year' => 2026,
    ],
];
$kws = Utils::tokenize('kurs euro nbp', $config['stop_words']);
$ranked = Ranker::rank($candidates, $kws, 'price', $config);
assertTrue($ranked[0]['url'] === 'https://nbp.pl/kursy/euro', 'Ranks exact NBP currency match #1');
assertTrue($ranked[0]['score'] > $ranked[1]['score'], 'Top result strictly outscores irrelevant one');

// Navigational intent domain calibration
$navCandidates = [
    [
        'title' => 'Portal informacyjny',
        'url' => 'https://random-blog.com/nbp-info',
        'snippet' => 'Informacje o nbp i kursach.',
        'full_text' => 'Informacje o nbp i kursach.',
        'provider' => 'duckduckgo',
        'providers' => ['duckduckgo'],
        'confirmations' => 1,
        'source_rank' => 0.85,
        'published_year' => 2026,
    ],
    [
        'title' => 'Narodowy Bank Polski',
        'url' => 'https://nbp.pl/',
        'snippet' => 'Oficjalny serwis Narodowego Banku Polskiego.',
        'full_text' => 'Oficjalny serwis Narodowego Banku Polskiego.',
        'provider' => 'duckduckgo',
        'providers' => ['duckduckgo'],
        'confirmations' => 1,
        'source_rank' => 0.85,
        'published_year' => 2026,
    ],
];
$navRanked = Ranker::rank($navCandidates, ['nbp', 'pl'], 'navigational', $config);
assertTrue($navRanked[0]['url'] === 'https://nbp.pl/', 'Navigational intent boosts matching domain #1');

// Freshness & confirmation calibration
$freshCandidates = [
    [
        'title' => 'Raport AI',
        'url' => 'https://a.example/old',
        'snippet' => 'Raport AI na temat rynku pracy.',
        'full_text' => 'Raport AI na temat rynku pracy.',
        'provider' => 'openalex',
        'providers' => ['openalex'],
        'confirmations' => 1,
        'source_rank' => 0.90,
        'published_year' => 2015,
    ],
    [
        'title' => 'Raport AI',
        'url' => 'https://b.example/new',
        'snippet' => 'Raport AI na temat rynku pracy.',
        'full_text' => 'Raport AI na temat rynku pracy.',
        'provider' => 'openalex',
        'providers' => ['openalex', 'wikipedia_pl'],
        'confirmations' => 2,
        'source_rank' => 0.90,
        'published_year' => (int)date('Y'),
    ],
];
$freshRanked = Ranker::rank($freshCandidates, ['raport', 'ai'], 'research', $config);
assertTrue($freshRanked[0]['url'] === 'https://b.example/new', 'Fresh + multi-confirmed result outscores older single-source result');

// 5. Cross-source fact verification & synthesis calibration
$synthDocs = [
    [
        'title' => 'Raport OECD AI 2026',
        'url' => 'https://oecd.org/ai-2026',
        'provider' => 'openalex',
        'snippet' => 'Automatyzacja objęła 27% zadań w 2025 roku.',
        'full_text' => 'W krajach OECD automatyzacja objęła 27% rutynowych zadań w 2025 roku. Eksperci prognozują, że do 2030 roku AI zmieni 40% stanowisk biurowych.',
        'score' => 0.88,
    ],
    [
        'title' => 'Wikipedia: Automatyzacja',
        'url' => 'https://pl.wikipedia.org/wiki/Automatyzacja',
        'provider' => 'wikipedia_pl',
        'snippet' => 'W państwach OECD automatyzacja objęła 27% rutynowych zadań w 2025 roku.',
        'full_text' => 'Według danych OECD automatyzacja objęła 27% rutynowych zadań w 2025 roku przy nakładach 12.5 mln EUR.',
        'score' => 0.82,
    ],
];
$synth = Ranker::synthesizeAnswer($synthDocs, ['oecd', 'automatyzacja', '2025', '2030'], 'research');
assertTrue(!empty($synth['confirmed_facts']), 'Synthesis extracts confirmed facts');
assertTrue(!empty($synth['forecasts']), 'Synthesis separates forecasts from confirmed facts');
assertTrue(!empty($synth['verified_facts']) && $synth['verified_facts'][0]['status'] === 'corroborated', 'Cross-source fact clustering marks corroborated facts');
assertTrue($synth['verified_facts'][0]['confirmations'] >= 2, 'Corroborated fact tracks >= 2 independent sources');
assertTrue(str_contains($synth['answer'], 'potwierdzone przez 2 źródła'), 'Answer highlights multi-source confirmation');
assertTrue(in_array('27%', $synth['facts']['stats'], true), 'Extracts percentage stats');
assertTrue(in_array('2025 roku', $synth['facts']['dates'], true) || in_array('2025', $synth['facts']['dates'], true), 'Extracts year dates');

// Low-confidence guard test
$lowDocs = [[
    'title' => 'Niepowiązany artykuł',
    'url' => 'https://pl.wikipedia.org/wiki/Test',
    'provider' => 'wikipedia_pl',
    'snippet' => 'Opis niezwiązany z pytaniem użytkownika o zupełnie inny temat.',
    'full_text' => 'Opis niezwiązany z pytaniem użytkownika o zupełnie inny temat.',
    'score' => 0.25,
]];
$lowSynth = Ranker::synthesizeAnswer($lowDocs, ['zupełnie', 'inny', 'temat'], 'informational');
assertTrue(str_contains($lowSynth['answer'], 'Niska trafność dopasowania'), 'Adds low-confidence warning when top score < 0.38');

$emptySynth = Ranker::synthesizeAnswer([], ['test'], 'informational');
assertTrue(str_contains($emptySynth['answer'], 'Brak wystarczających danych'), 'Empty synthesis returns Polish fallback message');

// 6. Provider parser calibration (offline deterministic payloads)
assertTrue(NbpProvider::shouldTrigger('price', ['chleb']) === true, 'NBP triggers on price intent');
assertTrue(NbpProvider::shouldTrigger('informational', ['kurs', 'euro']) === true, 'NBP triggers on currency keywords');
assertTrue(NbpProvider::shouldTrigger('informational', ['fotosynteza']) === false, 'NBP skips unrelated queries');

$nbpPayload = json_encode([[
    'effectiveDate' => '2026-12-07',
    'rates' => [
        ['code' => 'EUR', 'mid' => 4.2512],
        ['code' => 'USD', 'mid' => 3.9810],
    ],
]]);
$nbpParsed = NbpProvider::parseResponse((string)$nbpPayload, $config);
assertTrue(count($nbpParsed) === 1 && str_contains($nbpParsed[0]['snippet'], 'EUR: 4.2512 PLN'), 'NbpProvider parses Table A rates');

$wikiExtractPayload = json_encode([
    'query' => [
        'pages' => [
            '123' => [
                'title' => 'Sztuczna inteligencja',
                'extract' => "== Historia ==\nSztuczna inteligencja powstała jako dziedzina nauki w 1956 roku.",
            ],
        ],
    ],
]);
$wikiDoc = WikipediaProvider::parseExtractResponse((string)$wikiExtractPayload, ['lang' => 'pl', 'provider' => 'wikipedia_pl', 'timestamp' => '2026-01-15T10:00:00Z'], $config);
assertTrue($wikiDoc !== null && $wikiDoc['published_year'] === 2026 && !str_contains($wikiDoc['snippet'], '=='), 'WikipediaProvider cleans section headers and parses year');

$openAlexPayload = json_encode([
    'results' => [[
        'title' => 'AI and Labor Markets',
        'doi' => 'https://doi.org/10.1000/test',
        'publication_year' => 2025,
        'cited_by_count' => 120,
        'abstract_inverted_index' => ['Artificial' => [0], 'intelligence' => [1], 'reshapes' => [2], 'jobs.' => [3]],
    ]],
]);
$oaParsed = OpenAlexProvider::parseResponse((string)$oaPayload = $openAlexPayload, $config);
assertTrue(count($oaParsed) === 1 && $oaParsed[0]['snippet'] === 'Artificial intelligence reshapes jobs.', 'OpenAlexProvider reconstructs inverted abstract');
assertTrue($oaParsed[0]['source_rank'] >= 0.95, 'OpenAlexProvider boosts highly-cited papers');

// 7. Live end-to-end query calibration (cURL Multi + Providers + Cache)
$search = new Search($config);
$res1 = $search->run('Kurs euro NBP', true);
assertTrue($res1['results_count'] >= 1, 'Live cURL Multi returns results for NBP query');
assertTrue($res1['cached'] === false, 'First run is cache MISS');
assertTrue(isset($res1['verified_facts']) && is_array($res1['verified_facts']), 'Live response includes verified_facts');

$res2 = $search->run('Kurs euro NBP', false);
assertTrue($res2['cached'] === true, 'Second run hits SQLite/File cache');

$complexPrompt = "Przeanalizuj wpływ rozwoju sztucznej inteligencji na rynek pracy w Europie w latach 2024–2030. Uwzględnij: 1. Zawody narażone na automatyzację. 2. Dane OECD i ILO.";
$res3 = $search->run($complexPrompt, true);
assertTrue($res3['results_count'] >= 3, "Complex multi-part prompt returns >= 3 sources (got {$res3['results_count']})");
assertTrue($res3['intent'] === 'research', 'Complex prompt classified as research');

echo "\nALL CALIBRATION & E2E TESTS PASSED! ({$passed} assertions)\n";
echo "Files summary: live latency={$res3['total_ms']}ms, cache_hit_latency={$res2['total_ms']}ms\n";
