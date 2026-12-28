"""Validate review envelopes offline. A valid header never authenticates the provider or approves release."""
import json,sys
from pathlib import Path
VERDICTS={'PASS','CHANGES REQUIRED','NOT RUN'}
KEYS=('Request-ID','Role','Head','Verdict')
MARKERS={'[ENGINEERING-REVIEW]','[DR-AI-REVIEW]'}

def valid_request(request):
    if not isinstance(request,dict):return False
    marker=request.get('marker')
    roles=request.get('roles')
    return (isinstance(marker,str) and marker in MARKERS
            and isinstance(roles,list) and bool(roles)
            and all(isinstance(v,str) and v for v in roles)
            and all(isinstance(request.get(k),str) and request[k].strip()
                    and not any(ch.isspace() for ch in request[k])
                    for k in ('request_id','revision')))

def check_envelope(body, request):
    if not isinstance(body,str) or not valid_request(request):return None
    marker=request['marker']
    roles=request['roles']
    lines=body.splitlines()
    if len(lines)<5 or lines[0]!=marker:return None
    values={}
    for key,line in zip(KEYS,lines[1:5]):
        if not line.startswith(key+': '):return None
        value=line.split(': ',1)[1]
        if not value or value!=value.strip():return None
        values[key]=value
    if values['Request-ID']!=request.get('request_id') or values['Head']!=request.get('revision') or values['Role'] not in roles or values['Verdict'] not in VERDICTS:return None
    return {'request_id':values['Request-ID'],'revision':values['Head'],'role':values['Role'],'verdict':values['Verdict'],'provider_identity':'UNVERIFIED','release_approval':False}

def summarize(request,replies):
    if not valid_request(request) or not isinstance(replies,list):return {'status':'INVALID_INPUT','release_approval':False}
    picked={};duplicates=0;seen={}
    for reply in replies:
        if not isinstance(reply,dict):continue
        cid=reply.get('id');body=reply.get('body')
        if type(cid) is not int or cid<=0 or not isinstance(body,str):continue
        if cid in seen and seen[cid]!=body:
            return {'status':'INVALID_INPUT','reason':'CONFLICTING_COMMENT_ID','release_approval':False}
        seen[cid]=body
        item=check_envelope(body,request)
        if not item:continue
        role=item['role']
        if role in picked:
            duplicates+=1
            if picked[role]['id']>=cid:continue
        picked[role]={'id':cid,**item}
    roles=request['roles']
    return {'status':'METADATA_ONLY','matched':len(picked),'expected':len(set(roles)),'duplicates':duplicates,'roles':[picked.get(role,{'role':role,'status':'PENDING'}) for role in dict.fromkeys(roles)],'release_approval':False}
if __name__=='__main__':
    try:
        d=json.loads(Path(sys.argv[1]).read_text());result=summarize(d['request'],d['replies'])
    except (OSError,ValueError,TypeError,KeyError,IndexError):result={'status':'INVALID_INPUT','release_approval':False}
    print(json.dumps(result,ensure_ascii=False,indent=2));sys.exit(1 if result['status']=='INVALID_INPUT' else 0)
