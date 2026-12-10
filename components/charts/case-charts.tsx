/* File: components/charts/case-charts.tsx | Renders charts and their readable values. */
'use client';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Empty } from '@/components/ui/core';
export type Point={name:string;value:number};
export function Bars({title,data}:{title:string;data:Point[]}){
  return <Card><h2>{title}</h2>{data.length?<><div className="chart-frame" aria-hidden="true"><ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{top:12,left:-15,right:12,bottom:0}}><CartesianGrid stroke="var(--chart-grid)" vertical={false}/><XAxis dataKey="name" tick={{fontSize:10}} tickFormatter={label=>label.length>16?label.slice(0,15)+'…':label}/><YAxis allowDecimals={false} tick={{fontSize:11}}/><Tooltip cursor={{fill:'var(--soft)'}}/><Bar dataKey="value" name="Total" fill="var(--chart-1)" radius={[5,5,0,0]}/></BarChart>
  </ResponsiveContainer></div><details><summary>Chart values</summary><ul>{data.map(point=><li key={point.name}>{point.name}: {point.value.toLocaleString('en-ZA')}</li>)}</ul></details></>:<Empty>There is no data available for this view.</Empty>}</Card>;
}
export function Donut({title,data}:{title:string;data:Point[]}){
  return <Card><h2>{title}</h2>{data.length?<><div className="chart-frame" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><PieChart><Tooltip/><Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="76%" paddingAngle={3}>
    {data.map((point,index)=><Cell key={point.name} fill={['var(--chart-1)','var(--chart-2)','var(--chart-3)','var(--chart-4)','var(--chart-5)','var(--chart-6)'][index%6]}/>)}</Pie></PieChart></ResponsiveContainer></div>
    <ul className="chart-values">{data.map(point=><li key={point.name}>{point.name}: <b>{point.value}</b></li>)}</ul></>:<Empty>There is no data available for this view.</Empty>}</Card>;
}

export function RateDonut({title,count,total,description,color}:{title:string;count:number;total:number;description:string;color:string}){
  const rate=total?Math.round(count/total*100):0;
  return <Card className="stack"><h2>{title}</h2>
    <svg viewBox="0 0 100 100" width="130" height="130" aria-hidden="true">
      <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="9"/>
      {rate>0&&<circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="9"
        pathLength="100" strokeDasharray={rate+' 100'} strokeLinecap="round" transform="rotate(-90 50 50)"/>}
      <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" fill="currentColor" fontSize="21" fontWeight="750">{total?rate+'%':'—'}</text>
    </svg>
    <p>{total?rate+'% · ':''}{count} of {total} {description}</p>
  </Card>;
}