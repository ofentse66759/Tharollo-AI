/* File: components/features/campus-directory.tsx | Displays universities and their campuses. */
'use client';
import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { universities } from '@/data/reference';
import { Card, Empty, Field, PageTitle } from '@/components/ui/core';
export function CampusDirectory() {
  const [query,setQuery]=useState('');
  const [university,setUniversity]=useState('');
  const term=query.trim().toLowerCase();
  const matches=universities.filter(item=>(!university||item.id===university)&&
    (!term||[item.name,item.id,...item.campuses].some(value=>value.toLowerCase().includes(term))));
  return <section className="public-wrap public-section stack">
    <PageTitle title="University campus directory" description="Find your campus across South Africa’s 26 public universities."/>
    <Card className="filters">
      <Field label="University"><select value={university} onChange={event=>setUniversity(event.target.value)}><option value="">All 26 universities</option>{universities.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Search by university or campus"><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="e.g. Soshanguve"/></Field>
    </Card>
    <p className="muted" role="status">{matches.length} {matches.length===1?'university':'universities'} shown</p>
    {matches.length?<div className="section-grid">{matches.map(item=><Card key={item.id} className="stack"><h2>{item.name}</h2>
      <ul className="campus-list">{item.campuses.map(campus=><li key={campus}><MapPin size={16} aria-hidden="true"/>{campus}</li>)}</ul>
      {item.campusNote&&<p className="muted">{item.campusNote}</p>}
      <a className="link w-fit" href={item.campusSource}>University campus information</a>
    </Card>)}</div>:<Empty>No universities or campuses match your search.</Empty>}
    <p className="muted">Each university’s source has details on additional study sites, regional centres or programme locations where applicable.</p>
  </section>;
}
