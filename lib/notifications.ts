/* File: lib/notifications.ts | Builds and scopes in-app notifications. */
import type { Grievance, Notification, User } from '@/types';
import { dateInput } from '@/lib/utils';
export function deadlineNotices(cases:Grievance[],user:User|null):Notification[]{
  if(!user||!['student','management','src','stakeholder'].includes(user.role))return [];
  const today=dateInput();
  const next=dateInput(2);
  return cases.flatMap(item=>{
    if(item.status==='Resolved')return [];
    const deadlines=[
      ...((item.assignment&&user.role!=='stakeholder')?[{id:'assignment',due:item.assignment.due,wording:'Response expected'}]:[]),
      ...item.commitments.filter(commitment=>commitment.state==='Promised'&&(user.role!=='stakeholder'||commitment.owner===user.organisation))
        .map(commitment=>({id:commitment.id,due:commitment.due,wording:'Commitment due'})),
    ];
    return deadlines.filter(entry=>entry.due&&entry.due<=next).map(entry=>{
      const late=entry.due<today;
      return {id:'deadline:'+user.role+':'+item.id+':'+entry.id+':'+entry.due+':'+late,caseId:item.id,
        title:late?'Overdue action':'Upcoming deadline',text:entry.wording+' on '+entry.due+' for '+item.id+'.',
        at:entry.due,to:user.role,readBy:[]};
    });
  });
}
