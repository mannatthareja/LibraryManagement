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

`requireRole(...roles)` is placed after `authenticateToken` on routes limited
to selected roles. Book create, update, and delete routes require the
`librarian` or `admin` role. Students cannot issue books directly; only
librarians and admins can call the issue endpoint. Students submit book
requests, which staff may approve or reject. Transaction endpoints apply
student ownership checks in the controller; librarians and admins may manage
transactions across users.

```js
router.get(
  "/admin-only-example",
  authenticateToken,
  requireRole("admin"),
  handler,
);
```

If the authenticated user's role is not among the allowed roles,
`requireRole` returns `403 Forbidden`. A `403` means the request is
authenticated but lacks permission; `401` means authentication is absent or
invalid. See [BOOKS_TRANSACTIONS.md](./BOOKS_TRANSACTIONS.md) for Books and
Transactions endpoint contracts, permissions, loan policy, and the MongoDB
replica-set/sharded-cluster requirement.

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

The frontend uses these authentication endpoints and sends the JWT as a Bearer
token to protected Books and Transactions routes.

## Admin user management

All `/api/users` routes require a valid JWT and the `admin` role. Responses
contain profile fields only; password hashes and authentication secrets are
never returned.

- `GET /api/users?role=student` and `GET /api/users?role=librarian` return
  `{ "items": [...] }` filtered to the requested role.
- `POST /api/users` creates a student by default. To create a librarian, send
  `"role": "librarian"`. Both roles accept `institutionalId`, `name`, `email`,
  and `department`; students also require `semester`. Optional profile fields
  include `phone` and `status`. New accounts are active by default, receive a
  securely generated password hashed using the User model, and the `201`
  response returns that temporary password once alongside the safe `item`.
- `PATCH /api/users/:id` updates supported student profile fields. Add
  `?role=librarian` to update a librarian. Role and authentication fields
  cannot be changed.
- `DELETE /api/users/:id` deletes a student only if no transaction references
  exist. Add `?role=librarian` to target a librarian. Active or historical
  transaction references return `409 Conflict`; admins cannot be changed
  through these operations.

The legacy `/api/librarians` routes remain available for compatibility; new
frontend librarian management uses `/api/users`.

Invalid fields or IDs return `400`; missing accounts return `404`; duplicate
institutional IDs or emails return `409`; missing/invalid authentication
returns `401`, and non-admin users receive `403`.
