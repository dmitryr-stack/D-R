"""Offline shape and completeness check. Never performs a deployment or proves a claim."""
import json, sys
from pathlib import Path

def check(report):
    errors=[]
    if not isinstance(report, dict): return {'status':'BLOCKED','errors':['report_not_object'],'manual_requires_independent_verification':[], 'release_approval':False}
    head=report.get('revision'); expected=report.get('expected_revision')
    if not isinstance(head,str) or not head or head!=expected: errors.append('revision_mismatch')
    required=report.get('required_checks'); rows=report.get('checks')
    if not isinstance(required,list) or not required or not all(isinstance(x,str) and x for x in required) or len(set(required))!=len(required): errors.append('invalid_required_checks'); required=[]
    if not isinstance(rows,list): errors.append('invalid_checks'); rows=[]
    indexed={}
    for row in rows:
        if not isinstance(row,dict) or not isinstance(row.get('id'),str) or not row['id']: errors.append('invalid_check'); continue
        key=row['id']
        if key in indexed: errors.append('duplicate:'+key)
        indexed[key]=row
    manual=[]
    for key in required:
        row=indexed.get(key)
        if not row: errors.append('missing:'+key); continue
        if row.get('revision')!=head: errors.append('stale:'+key); continue
        if row.get('status')!='PASS': errors.append('not_pass:'+key); continue
        if not isinstance(row.get('evidence'),str) or not row['evidence'].strip(): errors.append('missing_evidence:'+key)
        if row.get('kind')=='automated':
            counts=[row.get(x) for x in ('total','passed','failed','skipped')]
            if any(type(x) is not int or x<0 for x in counts) or counts[0]<=0 or counts[1]!=counts[0] or counts[2]!=0 or counts[3]!=0: errors.append('invalid_counts:'+key)
        elif row.get('kind')=='manual': manual.append(key)
        else: errors.append('invalid_kind:'+key)
    # Declared manual evidence cannot be independently established by this linter.
    return {'status':'BLOCKED' if errors else 'STRUCTURE_COMPLETE', 'errors':errors, 'manual_requires_independent_verification':manual, 'release_approval':False}

if __name__=='__main__':
    try:
        result=check(json.loads(Path(sys.argv[1]).read_text()))
    except (OSError,ValueError,IndexError): result={'status':'BLOCKED','errors':['unreadable_report'],'release_approval':False}
    print(json.dumps(result,ensure_ascii=False,indent=2));sys.exit(0 if result['status']=='STRUCTURE_COMPLETE' else 1)
