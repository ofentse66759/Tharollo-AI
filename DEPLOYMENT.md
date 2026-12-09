# Deployment status

The delivered application is a local Node.js demonstration. Run `node frontend/server.mjs 4176`; set `PORT` and optionally `HOST`. The VS Code task `.vscode/tasks.json` runs the server in its integrated terminal.

Before a hosted deployment, replace demo JSON storage with transactional PostgreSQL, add Supabase Auth and tested row-level security, implement server-side authorization and audit controls, use Supabase Storage with strict upload validation, and deploy behind HTTPS. Configure secrets through the hosting provider, never in Git. The SQL migration is a starting schema only; its own comments identify additional policies required before external access. No Vercel/Render/Supabase deployment or credential setup has been performed.
