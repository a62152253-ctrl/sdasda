<?php
declare(strict_types=1);

class NbpProvider
{
    public static function shouldTrigger(string $intent, array $keywords): bool
    {
        if ($intent === 'price') {
            return true;
        }
        $currencyTerms = ['euro', 'eur', 'dolar', 'usd', 'frank', 'chf', 'funt', 'gbp', 'waluta', 'kurs', 'nbp', 'złoty', 'pln', 'inflacja'];
        foreach ($keywords as $k) {
            if (in_array($k, $currencyTerms, true)) {
                return true;
            }
        }
        return false;
    }

    public static function buildRequests(): array
    {
        return [
            'nbp_table_a' => [
                'url' => 'https://api.nbp.pl/api/exchangerates/tables/A/?format=json',
                'provider' => 'nbp',
            ],
        ];
    }

    public static function parseResponse(string $body, array $config): array
    {
        $data = json_decode($body, true);
        if (!is_array($data) || empty($data[0]['rates'])) {
            return [];
        }
        $date = (string)($data[0]['effectiveDate'] ?? date('Y-m-d'));
        $rates = [];
        foreach ($data[0]['rates'] as $r) {
            $code = (string)($r['code'] ?? '');
            if (in_array($code, ['EUR', 'USD', 'CHF', 'GBP'], true)) {
                $rates[] = "{$code}: " . number_format((float)$r['mid'], 4, '.', '') . ' PLN';
            }
        }
        if (empty($rates)) {
            return [];
        }
        $text = "Oficjalne średnie kursy walut NBP z dnia {$date}: " . implode(', ', $rates) . '.';
        return [[
            'title' => "Kursy walut NBP ({$date})",
            'url' => 'https://nbp.pl/statystyka-i-sprawozdawczosc/kursy/tabela-a/',
            'snippet' => $text,
            'full_text' => $text,
            'provider' => 'nbp',
            'source_rank' => (float)($config['provider_ranks']['nbp'] ?? 0.98),
            'published_year' => (int)substr($date, 0, 4),
        ]];
    }
}
