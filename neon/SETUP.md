# Neon database and object storage setup

The portfolio stores its editable content in Neon PostgreSQL and its images and PDF documents in Neon S3-compatible object storage. The S3 SDK is used only as the protocol client; object requests are sent to the Neon endpoint. Database and storage credentials must remain server-side and must not be committed.

## 1. Configure Neon PostgreSQL

1. Create a Neon project and copy its pooled or direct connection string.
2. Run the contents of `neon/schema.sql` against the database.
3. Set `DATABASE_URL` to the connection string.

## 2. Configure Neon object storage

Create a Neon object storage bucket and an access key with permission to upload and read objects in the bucket. Set:

| Name | Purpose |
| --- | --- |
| `NEON_STORAGE_ENDPOINT` | S3-compatible endpoint from Neon |
| `NEON_STORAGE_BUCKET` | Bucket name |
| `NEON_STORAGE_REGION` | Region shown in the Neon storage settings |
| `NEON_STORAGE_ACCESS_KEY_ID` | Neon object storage access key ID |
| `NEON_STORAGE_SECRET_ACCESS_KEY` | Neon object storage secret |

Objects are private. The server signs `GetObject` URLs for portfolio images and documents when rendering the public site; signed links expire after one hour. Keep the bucket credentials out of browser code.

## 3. Configure the admin account

Set these server-side environment variables in `.env.local`, Replit Secrets, or the Vercel project's Environment Variables:

| Name | Purpose |
| --- | --- |
| `ADMIN_EMAIL` | The single email allowed to access the dashboard |
| `ADMIN_PASSWORD` | A strong password for the dashboard |
| `ADMIN_SESSION_SECRET` | Random secret of at least 32 characters used to sign the session cookie |

Generate a session secret with a password manager or `openssl rand -hex 32`. Admin sessions use an HttpOnly, SameSite=Lax cookie and expire after eight hours. There is no separate auth provider or sign-up flow.

## 4. Seed the initial content and files

After setting the database, storage, and admin variables, run:

```bash
npm run seed:portfolio
```

The script uploads the starter images, resume, and certificates from `src/assets/` and `public/` to Neon object storage. It inserts the starter `portfolio_content` row only if one does not already exist. Existing content is left unchanged.

Open `/admin` to edit the portfolio. Image and PDF uploads are stored in Neon object storage; save changes to publish their references in the Neon database.

## Environment template

Copy `.env.example` to `.env` and fill in the values from Neon and your local admin credentials. Never commit `.env`.
