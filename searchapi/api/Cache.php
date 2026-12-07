<?php
declare(strict_types=1);

class Cache
{
    private string $storageDir;
    private int $ttl;
    private ?PDO $pdo = null;

    public function __construct(array $config)
    {
        $this->storageDir = $config['storage_dir'];
        $this->ttl = (int)($config['cache_ttl_sec'] ?? 21600);

        if (!is_dir($this->storageDir)) {
            @mkdir($this->storageDir, 0755, true);
        }

        if (!empty($config['use_sqlite']) && extension_loaded('pdo_sqlite')) {
            try {
                $this->pdo = new PDO('sqlite:' . $config['sqlite_path']);
                $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
                $this->pdo->exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;');
                $this->pdo->exec(
                    'CREATE TABLE IF NOT EXISTS query_cache (
                        cache_key TEXT PRIMARY KEY,
                        payload TEXT NOT NULL,
                        hits INTEGER NOT NULL DEFAULT 1,
                        expires_at INTEGER NOT NULL
                    )'
                );
            } catch (Throwable $e) {
                $this->pdo = null;
            }
        }
    }

    public function makeKey(string $query): string
    {
        return hash('sha256', Utils::normalizeWhitespace(Utils::lower($query)));
    }

    public function get(string $query): ?array
    {
        $key = $this->makeKey($query);
        $now = time();

        if ($this->pdo !== null) {
            try {
                $stmt = $this->pdo->prepare('SELECT payload, expires_at FROM query_cache WHERE cache_key = ?');
                $stmt->execute([$key]);
                $row = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($row) {
                    if ((int)$row['expires_at'] >= $now) {
                        $this->pdo->prepare('UPDATE query_cache SET hits = hits + 1 WHERE cache_key = ?')->execute([$key]);
                        $data = json_decode($row['payload'], true);
                        return is_array($data) ? $data : null;
                    }
                    $this->pdo->prepare('DELETE FROM query_cache WHERE cache_key = ?')->execute([$key]);
                }
                return null;
            } catch (Throwable $e) {
                // Fall through to file cache
            }
        }

        $file = $this->filePath($key);
        if (!is_file($file)) {
            return null;
        }
        $raw = @file_get_contents($file);
        if (!is_string($raw)) {
            return null;
        }
        $wrap = json_decode($raw, true);
        if (!is_array($wrap) || ($wrap['expires_at'] ?? 0) < $now) {
            @unlink($file);
            return null;
        }
        return is_array($wrap['payload'] ?? null) ? $wrap['payload'] : null;
    }

    public function set(string $query, array $payload): void
    {
        $key = $this->makeKey($query);
        $expiresAt = time() + $this->ttl;
        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) {
            return;
        }

        if ($this->pdo !== null) {
            try {
                $stmt = $this->pdo->prepare(
                    'INSERT INTO query_cache (cache_key, payload, hits, expires_at)
                     VALUES (?, ?, 1, ?)
                     ON CONFLICT(cache_key) DO UPDATE SET
                        payload = excluded.payload,
                        expires_at = excluded.expires_at'
                );
                $stmt->execute([$key, $json, $expiresAt]);
                return;
            } catch (Throwable $e) {
                // Fall through to file cache
            }
        }

        $wrap = json_encode(['expires_at' => $expiresAt, 'payload' => $payload], JSON_UNESCAPED_UNICODE);
        if ($wrap !== false) {
            @file_put_contents($this->filePath($key), $wrap, LOCK_EX);
        }
    }

    public function stats(): array
    {
        if ($this->pdo !== null) {
            try {
                $row = $this->pdo->query('SELECT COUNT(*) AS entries, COALESCE(SUM(hits), 0) AS total_hits FROM query_cache')->fetch(PDO::FETCH_ASSOC);
                return [
                    'backend' => 'sqlite',
                    'entries' => (int)($row['entries'] ?? 0),
                    'total_hits' => (int)($row['total_hits'] ?? 0),
                ];
            } catch (Throwable $e) {
                // ignore
            }
        }
        $files = glob($this->storageDir . DIRECTORY_SEPARATOR . '*.json') ?: [];
        return [
            'backend' => 'file',
            'entries' => count($files),
            'total_hits' => null,
        ];
    }

    private function filePath(string $key): string
    {
        return $this->storageDir . DIRECTORY_SEPARATOR . $key . '.json';
    }
}
