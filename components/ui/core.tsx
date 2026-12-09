/* File: components/ui/core.tsx | Provides shared UI components. */
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import Link from 'next/link';
import { cn } from '@/lib/utils';
export const buttonStyle=cva('button',{variants:{variant:{primary:'button-primary',outline:'button-outline',quiet:'button-quiet'}},defaultVariants:{variant:'primary'}});
type Variant='primary'|'outline'|'quiet';
export function Button({variant,className,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:Variant}){return <button {...props} className={cn(buttonStyle({variant}),className)}/>;}
export function Action({href,children,variant='primary'}:{href:string;children:ReactNode;variant?:Variant}){return <Link href={href} className={buttonStyle({variant})}>{children}</Link>;}
export function Card({className,...props}:HTMLAttributes<HTMLElement>){return <section {...props} className={cn('card',className)}/>;}
export function Badge({children,tone='blue'}:{children:ReactNode;tone?:'blue'|'green'|'amber'|'red'|'neutral'}){return <span className={'badge '+tone}>{children}</span>;}
export function Empty({children}:{children:ReactNode}){return <div className="empty">{children}</div>;}
export function Field({label,children}:{label:ReactNode;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}
export function PageTitle({title,description,children}:{title:string;description?:string;children?:ReactNode}){return <header className="page-title"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children&&<div className="actions">{children}</div>}</header>;}
export function Metrics({items}:{items:Array<[string,string|number]>}){return <div className="metrics">{items.map(([label,value])=><Card key={label}><p>{label}</p><strong>{value}</strong></Card>)}</div>;}
