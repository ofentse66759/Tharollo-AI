'use client';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Empty } from '@/components/ui/core';
export type Point={name:string;value:number};
export function Bars({title,data}:{title:string;data:Point[]}){
  return <Card><h2>{title}</h2>{data.length?<><div className="chart-frame" aria-hidden="true"><ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{top:12,left:-15,right:12,bottom:0}}><CartesianGrid stroke="#e0e8f2" vertical={false}/><XAxis dataKey="name" tick={{fontSize:10}} tickFormatter={label=>label.length>16?label.slice(0,15)+'…':label}/><YAxis allowDecimals={false} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="value" name="Total" fill="#2563eb" radius={[5,5,0,0]}/></BarChart>
  </ResponsiveContainer></div><details><summary>Chart values</summary><ul>{data.map(point=><li key={point.name}>{point.name}: {point.value.toLocaleString('en-ZA')}</li>)}</ul></details></>:<Empty>There is no data available for this view.</Empty>}</Card>;
}
export function Donut({title,data}:{title:string;data:Point[]}){
  return <Card><h2>{title}</h2>{data.length?<><div className="chart-frame" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><PieChart><Tooltip/><Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="76%" paddingAngle={3}>
    {data.map((point,index)=><Cell key={point.name} fill={['#2563eb','#4598ae','#b07b22','#576ca8','#147d60','#64748b'][index%6]}/>)}</Pie></PieChart></ResponsiveContainer></div>
    <ul className="chart-values">{data.map(point=><li key={point.name}>{point.name}: <b>{point.value}</b></li>)}</ul></>:<Empty>There is no data available for this view.</Empty>}</Card>;
}
