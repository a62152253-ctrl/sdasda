<?php
declare(strict_types=1);

return [
    'app_name' => 'MicroSearch Core',
    'version' => '1.0.0',

    // Timeouts calibrated for shared hosting (home.pl Business) & parallel TLS handshakes
    'curl_connect_timeout_ms' => 2500,
    'curl_timeout_ms' => 4500,
    'max_subqueries' => 3,
    'max_results' => 10,

    // Storage & Cache
    'storage_dir' => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage',
    'sqlite_path' => dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'microsearch.sqlite',
    'cache_ttl_sec' => 21600, // 6 hours
    'use_sqlite' => true,

    // Provider base trust ranks [0..1]
    'provider_ranks' => [
        'wikipedia_pl' => 0.92,
        'wikipedia_en' => 0.88,
        'wikidata'     => 0.85,
        'openalex'     => 0.90,
        'duckduckgo'   => 0.78,
        'nbp'          => 0.98,
    ],

    // Intent-calibrated scoring weights (title, snippet, source, domain, freshness)
    'intent_weights' => [
        'informational' => ['title' => 0.35, 'snippet' => 0.25, 'source' => 0.20, 'domain' => 0.10, 'freshness' => 0.10],
        'navigational'  => ['title' => 0.30, 'snippet' => 0.10, 'source' => 0.15, 'domain' => 0.35, 'freshness' => 0.10],
        'proper_noun'   => ['title' => 0.40, 'snippet' => 0.20, 'source' => 0.20, 'domain' => 0.10, 'freshness' => 0.10],
        'research'      => ['title' => 0.28, 'snippet' => 0.27, 'source' => 0.22, 'domain' => 0.08, 'freshness' => 0.15],
        'price'         => ['title' => 0.25, 'snippet' => 0.25, 'source' => 0.20, 'domain' => 0.05, 'freshness' => 0.25],
        'date'          => ['title' => 0.30, 'snippet' => 0.30, 'source' => 0.20, 'domain' => 0.05, 'freshness' => 0.15],
    ],

    // Polish + English stop words
    'stop_words' => [
        'czy', 'jak', 'jaki', 'jaka', 'jakie', 'jakich', 'jakim', 'kiedy', 'gdzie',
        'dlaczego', 'ile', 'kto', 'kogo', 'komu', 'co', 'czym', 'czego', 'jest',
        'są', 'był', 'była', 'było', 'byli', 'będzie', 'będą', 'mam', 'masz', 'ma',
        'mnie', 'mi', 'ci', 'ciebie', 'powiedz', 'napisz', 'podaj', 'wyjaśnij',
        'przeanalizuj', 'uwzględnij', 'oddziel', 'nie', 'wymyślaj', 'danych', 'ani',
        'dokładnie', 'proszę', 'bardzo', 'oraz', 'albo', 'lub', 'że', 'żeby', 'aby',
        'się', 'tak', 'dla', 'nad', 'pod', 'przy', 'bez', 'przez', 'przed', 'poza',
        'między', 'tego', 'tej', 'tym', 'ten', 'ta', 'to', 'te', 'tych', 'który',
        'która', 'które', 'których', 'można', 'może', 'trzeba', 'warto', 'wszystko',
        'latach', 'co', 'najmniej', 'wiarygodnych', 'źródeł', 'linkami',
        'wpływ', 'rozwoju', 'the', 'is', 'are', 'was', 'were', 'what',
        'when', 'where', 'why', 'how', 'who', 'which', 'that', 'this', 'with',
        'from', 'into', 'about', 'and', 'or', 'for', 'of', 'in', 'on', 'to', 'a',
    ],

    // Common typo / domain vocabulary for fuzzy correction (PL + EN)
    'vocabulary' => [
        'polska', 'polsce', 'europa', 'europie', 'niemcy', 'niemcami', 'warszawa',
        'chleb', 'inflacja', 'sztuczna', 'inteligencja', 'automatyzacja', 'rynek',
        'pracy', 'praca', 'ekonomia', 'gospodarka', 'euro', 'dolar', 'frank',
        'złoty', 'nbp', 'kurs', 'cena', 'kosztuje', 'statystyka', 'prognoza',
        'oecd', 'ilo', 'wef', 'wikipedia', 'historia', 'technologia', 'programowanie',
        'bezrobocie', 'kredyt', 'mieszkanie', 'paliwo', 'energia', 'bitcoin',
    ],
];
