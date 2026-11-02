# Authentication API

Base path: `/api/auth`

These are the authentication endpoints currently implemented. They require a
user record in MongoDB with a bcrypt password hash. Existing frontend demo
accounts are not automatically migrated or connected to this API.

## `POST /api/auth/login`

Authenticates a user with their institutional ID and password.

### Request

```json
{
  "institutionalId": "YOUR_INSTITUTIONAL_ID",
  "password": "YOUR_PASSWORD"
}
```

### Success — `200 OK`

Returns a signed JWT and a safe subset of user information. The token expires
after one hour.

```json
{
  "token": "<JWT_FROM_LOGIN_RESPONSE>",
  "user": {
    "id": "<USER_ID>",
    "name": "<USER_NAME>",
    "institutionalId": "<INSTITUTIONAL_ID>",
    "email": "<USER_EMAIL>",
    "role": "student"
  }
}
```

### Errors

- `400 Bad Request` — institutional ID or password is missing or invalid.
- `401 Unauthorized` — institutional ID or password does not match.
- `500 Internal Server Error` — server-side configuration or processing
  failure.

## `GET /api/auth/me`

Returns the ID and role from the authenticated token. It does not load further
user details from the database.

### Request header

```text
Authorization: Bearer <token>
```

### Success — `200 OK`

```json
{
  "user": {
    "id": "<USER_ID_FROM_TOKEN>",
    "role": "student"
  }
}
```

### Errors

- `401 Unauthorized` — the bearer token is missing, invalid, expired, or has
  invalid required claims.

## Authentication and role authorization

`authenticateToken` verifies the JWT signature using the server's
`JWT_SECRET`. A missing or invalid token returns `401 Unauthorized`.

`requireRole(...roles)` is intended to be placed after `authenticateToken` on
routes that should be limited to selected roles:

```js
router.get(
  "/admin-only-example",
  authenticateToken,
  requireRole("admin"),
  handler,
);
```

This is an illustrative middleware usage example, not an implemented endpoint.
If the authenticated user's role is not among the allowed roles,
`requireRole` returns `403 Forbidden`. A `403` means the request is
authenticated but lacks permission; `401` means authentication is absent or
invalid. No current route uses `requireRole`.

## PowerShell examples

Replace the placeholder values with test-account credentials in your local
development environment. Do not put real credentials in source control or
share them in command history.

```powershell
$baseUrl = "http://localhost:3000"
$body = @{
  institutionalId = "YOUR_INSTITUTIONAL_ID"
  password = "YOUR_PASSWORD"
} | ConvertTo-Json

$login = Invoke-RestMethod `
  -Method Post `
  -Uri "$baseUrl/api/auth/login" `
  -ContentType "application/json" `
  -Body $body

$token = $login.token
```

Use the token returned from the login response for the current-user endpoint:

```powershell
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Method Get -Uri "$baseUrl/api/auth/me" -Headers $headers
```

For a protected route that returns `403`, provide a valid placeholder JWT with
a role not allowed by that route:

```powershell
$placeholderToken = "<VALID_JWT_WITH_A_ROLE_NOT_ALLOWED_BY_THE_ROUTE>"
$headers = @{ Authorization = "Bearer $placeholderToken" }
Invoke-RestMethod -Method Get -Uri "$baseUrl/api/<PROTECTED_PATH>" -Headers $headers
```

The frontend is not integrated with these endpoints by this documentation.
