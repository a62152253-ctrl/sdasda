<?php
declare(strict_types=1);

class HttpMulti
{
    /**
     * Executes parallel HTTP GET requests via cURL Multi.
     * Input: [id => ['url' => string, 'headers' => array]]
     * Output: [id => ['body' => string, 'status' => int, 'time_ms' => int, 'error' => ?string]]
     */
    public static function fetchAll(array $requests, int $connectTimeoutMs = 1500, int $timeoutMs = 3800): array
    {
        if (empty($requests)) {
            return [];
        }

        $mh = curl_multi_init();
        $handles = [];
        $results = [];

        foreach ($requests as $id => $req) {
            $ch = curl_init();
            $headers = array_merge([
                'Accept: application/json, text/html;q=0.8',
                'Accept-Language: pl-PL,pl;q=0.9,en;q=0.8',
            ], $req['headers'] ?? []);

            $opts = [
                CURLOPT_URL => $req['url'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_MAXREDIRS => 3,
                CURLOPT_CONNECTTIMEOUT_MS => $connectTimeoutMs,
                CURLOPT_TIMEOUT_MS => $timeoutMs,
                CURLOPT_ENCODING => '',
                CURLOPT_USERAGENT => 'MicroSearchCore/1.0 (PHP 8.x; +https://localhost)',
                CURLOPT_HTTPHEADER => $headers,
                CURLOPT_SSL_VERIFYPEER => true,
            ];

            // On Windows without php.ini curl.cainfo, use the OS native certificate store
            if (PHP_OS_FAMILY === 'Windows' && ini_get('curl.cainfo') === '' && defined('CURLSSLOPT_NATIVE_CA')) {
                $opts[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
            }

            curl_setopt_array($ch, $opts);
            curl_multi_add_handle($mh, $ch);
            $handles[$id] = $ch;
        }

        $active = null;
        do {
            $status = curl_multi_exec($mh, $active);
            if ($active) {
                if (curl_multi_select($mh, 0.05) === -1) {
                    usleep(10000);
                }
            }
        } while ($active && $status === CURLM_OK);

        foreach ($handles as $id => $ch) {
            $body = curl_multi_getcontent($ch);
            $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $totalTimeMs = (int)round(((float)curl_getinfo($ch, CURLINFO_TOTAL_TIME)) * 1000);
            $err = curl_error($ch);

            $results[$id] = [
                'body' => is_string($body) ? $body : '',
                'status' => $httpCode,
                'time_ms' => $totalTimeMs,
                'error' => $err !== '' ? $err : null,
            ];

            curl_multi_remove_handle($mh, $ch);
        }

        curl_multi_close($mh);
        return $results;
    }
}
