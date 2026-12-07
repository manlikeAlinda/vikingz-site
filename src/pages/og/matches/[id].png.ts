import type { APIRoute, GetStaticPaths } from 'astro';
import { getData } from '../../../lib/data';
import { formatKickoff } from '../../../lib/format';
import { renderOgCard } from '../../../lib/og';

export const getStaticPaths = (async () => {
  const { matchEntries } = await getData();
  return matchEntries.map((m) => ({ params: { id: m.id } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const { matchEntry, competitionName } = await getData();
  const m = params.id ? matchEntry(params.id) : undefined;
  if (!m) throw new Error(`og: no match "${params.id ?? ''}"`);
  const d = m.data;
  const usIsHome = d.side === 'home';
  const score = d.status === 'played' && d.score ? (usIsHome ? `${d.score.for}–${d.score.against}` : `${d.score.against}–${d.score.for}`) : 'v';
  const statusNote = d.status === 'played' ? 'Full time' : d.status === 'scheduled' ? 'Kick-off' : d.status.replace(/^./, (c) => c.toUpperCase());

  const png = await renderOgCard(
    {
      eyebrow: competitionName(d.competition.id),
      home: usIsHome ? 'Vikings' : d.opponent,
      away: usIsHome ? d.opponent : 'Vikings',
      centre: score,
      footer: `${statusNote} · ${formatKickoff(d.kickoff)} · ${d.venue}`,
      usIsHome,
    },
    m.filePath ?? m.id,
  );
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
