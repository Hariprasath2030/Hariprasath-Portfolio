# Hariprasath V — Portfolio

A responsive, monochrome portfolio built with the Next.js App Router. Public content is loaded from Neon PostgreSQL, managed through an owner-only admin dashboard, and images and PDF documents are stored in Neon S3-compatible object storage.

## Run locally

Use Node.js 24.x.

```bash
npm install
npm run dev
```

Open [http://localhost:5000](http://localhost:5000).

## Commands

```bash
npm run dev    # Start the Next.js development server
npm run build  # Create a production build
npm start      # Serve the production build
npm run lint   # Lint app routes, libraries, and scripts
npm run seed:portfolio # Upload starter images and seed the database
```

## Project structure

```text
app/
  admin/       # Owner sign-in and CMS dashboard
  api/admin/   # Owner-checked content and image APIs
  components/  # Reusable site, section, icon, and admin components
  globals.css  # Responsive monochrome visual system and animations
  page.jsx     # Server-rendered portfolio loaded from Neon
lib/           # Neon database, object storage, and owner authorization
scripts/       # Initial content and Neon object storage seed
neon/          # Database schema, setup guide, and starter content
public/        # Resume, certificates, and 3D model assets uploaded by the seed command
src/assets/    # Source images uploaded by the seed command
```

The contact form prepares an email in the visitor's email app; it does not send messages through a configured email provider.

## Database and image storage setup

Follow [the Neon database and object storage setup guide](neon/SETUP.md) before using the dashboard. The public portfolio needs an initialized `portfolio_content` row; the admin route is `/admin`. Admin access is restricted to the configured owner email and password.
