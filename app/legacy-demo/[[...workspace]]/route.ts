import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const prefix = '/legacy-demo';
const workspaces = new Set([
  '', 'student', 'student/report', 'student/concerns', 'student/help',
  'management', 'management/cases', 'management/plans', 'src', 'src/themes',
  'collaborators', 'collaborators/planning',
]);

export async function GET(_request: Request, { params }: { params: Promise<{ workspace?: string[] }> }) {
  const { workspace = [] } = await params;
  if (!workspaces.has(workspace.join('/'))) {
    return new Response('Workspace not found', { status: 404 });
  }

  const original = await readFile(join(process.cwd(), 'frontend', 'index.html'), 'utf8');
  const html = original
    .replace(/(["'])\/(student|management|src|collaborators)(?=[/#"'])/g, `$1${prefix}/$2`)
    .replace(/href="\/(?=["#])/g, `href="${prefix}/`);

  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}