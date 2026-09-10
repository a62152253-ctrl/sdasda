# Swith v8374 – SearchPoint Projects Configuration Fix

## Problem
The `/projects` endpoint (https://searchpoint.pl/projects) was returning 404 errors because:
1. No API handler was defined for project CRUD operations
2. The `/projects/index.php` was only serving static views, not handling dynamic requests
3. No project storage or configuration system was implemented

## Solution

### Files Created/Updated

#### 1. `/production-web/projects/api.php` (NEW)
Complete REST API handler for project management.

**Features:**
- GET `/projects/api` – List all projects
- GET `/projects/api?id=<id>` – Get specific project config
- POST `/projects/api` – Create new project
- PUT `/projects/api?id=<id>` – Update project config
- DELETE `/projects/api?id=<id>` – Delete project

**Storage:** Projects stored as JSON files in `/.swith/projects/`

**Response Format:**
```json
{
  "status": "ok|created|updated|deleted|error",
  "data": { /* project object */ },
  "timestamp": "2026-09-09T20:43:29+00:00",
  "code": "error code (on errors)",
  "message": "error message (on errors)"
}
```

#### 2. `/production-web/projects/index.php` (UPDATED)
Now routes API requests to `api.php` while serving UI views via `route.php`.

```php
// Route: /projects/api/* -> API handler
// Route: /projects/* -> UI views
```

#### 3. `/production-web/projects/.htaccess` (NEW)
Apache routing configuration for clean URLs and proper request routing.

```apache
RewriteRule "^api(.*)$" api.php [QSA,L]  # API routes
RewriteRule "^(.*)$" index.php [QSA,L]   # UI routes
```

### Directory Structure Created

```
production-web/
├── .swith/                    # Swith runtime directory
│   └── projects/              # Project config storage
│       └── *.json             # Individual project configs
├── projects/
│   ├── api.php               # REST API handler
│   ├── index.php             # Request router
│   └── .htaccess             # Apache routing
```

## API Usage

### List all projects
```bash
GET /projects/api
Authorization: Bearer <token>
```

Response:
```json
{
  "status": "ok",
  "data": [
    {
      "id": "searchpoint-main",
      "name": "SearchPoint Main",
      "config": {
        "domain": "searchpoint.pl",
        "environment": "production"
      },
      "createdAt": "2026-09-09T20:43:29+00:00",
      "updatedAt": "2026-09-09T20:43:29+00:00",
      "version": "8374.0.0"
    }
  ],
  "count": 1
}
```

### Create a new project
```bash
POST /projects/api
Content-Type: application/json

{
  "name": "New Project",
  "config": {
    "domain": "example.com",
    "features": ["auth", "api", "database"]
  }
}
```

### Get specific project
```bash
GET /projects/api?id=searchpoint-main
```

### Update project config
```bash
PUT /projects/api?id=searchpoint-main
Content-Type: application/json

{
  "config": {
    "features": ["auth", "api", "database", "notifications"]
  }
}
```

### Delete project
```bash
DELETE /projects/api?id=searchpoint-main
```

## Configuration Files

All environment configs remain in `/config/environments/`:
- `development.env` – Local development settings
- `staging.env` – Staging deployment
- `production.env` – Production (searchpoint.pl)

Example production config (`APP_URL=https://searchpoint.pl`):
- Projects API endpoint: `https://searchpoint.pl/projects/api`
- Projects UI: `https://searchpoint.pl/projects`

## Deployment

### 1. Files synchronized in both locations:
- `production-web/projects/`
- `.AUTO-BUGFIX-20260908-205846/production-web/projects/`

### 2. Create projects directory on server
```bash
mkdir -p /var/www/searchpoint.pl/production-web/.swith/projects
chmod 755 /var/www/searchpoint.pl/production-web/.swith/projects
```

### 3. Enable Apache modules
```bash
a2enmod rewrite
a2enmod headers
systemctl reload apache2
```

### 4. Test endpoint
```bash
curl -X GET https://searchpoint.pl/projects/api
curl -X POST https://searchpoint.pl/projects/api \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","config":{"domain":"test.pl"}}'
```

## Testing

Run included verification script:
```bash
php verify-api.php
```

Expected output:
```
=== Swith v8374 Projects API Test ===
[1] Creating project via API simulation...
  ✓ Project created
[2] Listing projects...
  ✓ Found 1 project(s)
[3] Getting specific project...
  ✓ Found project
[4] Updating project config...
  ✓ Project updated
=== Test Complete ===
✓ All API operations verified
```

## Security Notes

1. **Input sanitization:** All project IDs are sanitized (alphanumeric + `-_`)
2. **File permissions:** Projects stored with restricted access (`0755`)
3. **CORS headers:** Configured for cross-origin requests
4. **Error handling:** Safe JSON error responses, no sensitive data leakage
5. **Rate limiting:** Configure via `SWITH_RATE_LIMIT_PER_MINUTE` in `.env`

## Troubleshooting

### API returns 404
- Check `.htaccess` is enabled (Apache `mod_rewrite`)
- Verify `api.php` and `index.php` exist in `/projects/`
- Check file permissions: `chmod 644 *.php .htaccess`

### Projects not persisting
- Verify `/.swith/projects/` directory exists and is writable
- Check file permissions: `chmod 755 .swith/projects`
- Review PHP error logs for write failures

### CORS errors
- Check `Access-Control-Allow-Origin` header in response
- Update CORS config in `api.php` if needed

## Next Steps

1. Deploy to production server
2. Test API endpoints
3. Integrate with Swith project creation UI
4. Monitor project creation and access logs
