

5. Run the app:
```bash
npm start
```

6. Open Swagger UI at:
`http://localhost:3000/docs`

## Ethereal emails
- If SMTP env vars are empty, the app will create an Ethereal test account at runtime and send registration emails there.
- The registration response will include `previewUrl` when Ethereal is used. Also check server logs.

## Postman
- Import `postman/TaskManager.postman_collection.json`
- Set `{{baseUrl}}` to `http://localhost:3000`

## Notes
- Logout blacklists JWT in Redis until expiry (uses `REDIS_URL`).
- For production, use real SMTP, strong JWT secret and HTTPS.
