# Running this project on Replit

- This project uses Next.js App Router.
- The project targets Node.js 24.x, matching its Vercel deployment runtime.
- The `Start application` workflow runs `npm run dev` on `0.0.0.0:5000`.
- Use `npm run build` to make a production build and `npm start` to serve it.
- The app's routes and reusable components live in `app/`; live portfolio content is stored in Neon PostgreSQL.
- Apply `neon/schema.sql`, configure project environment variables, and run `npm run seed:portfolio` to upload the starter images and documents and populate the first content row.
- `src/assets/` and `public/` contain seed files that the setup script uploads to Neon S3-compatible object storage.
- The contact form opens a prefilled email draft and does not require service credentials.
