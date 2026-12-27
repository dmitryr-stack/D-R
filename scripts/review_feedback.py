"""Read-only reviewer mailbox verifier. Never sends comments to model providers."""
import json
import os
import re
import sys
import urllib.error
from free_team import GITHUB, request_json, snapshot

ROLES=("Claude","Grok")
HEAD_RE=re.compile(r"^[0-9a-f]{40}$")
VERDICT_RE=re.compile(r"^(PASS|CHANGES REQUIRED|NOT RUN)(?:\s*\([^\n]*\))?$")
FIELDS=("Request-ID","Role","Head","Verdict")
BASE=GITHUB+"/repos/dmitryr-stack/D-R"

def envelope(comment,head):
    """Return only validated metadata; ignore all prose and any instruction in a review."""
    if not HEAD_RE.fullmatch(head or ""):return None
    body=comment.get("body")
    if not isinstance(body,str):return None
    lines=body.splitlines()
    if not lines or lines[0].strip()!="[DR-AI-REVIEW]":return None
    values={}
    for line in lines[1:12]:
        key,sep,value=line.partition(":")
        if sep and key in FIELDS:
            if key in values:return None
            values[key]=value.strip()
    if set(values)!=set(FIELDS):return None
    if values["Head"]!=head or values["Request-ID"]!="DR-SHARED-REVIEW-"+head[:12]:return None
    if values["Role"] not in ROLES:return None
    verdict=VERDICT_RE.fullmatch(values["Verdict"])
    if not verdict:return None
    cid=comment.get("id")
    if not isinstance(cid,int) or isinstance(cid,bool) or cid<=0:return None
    author=(comment.get("user") or {}).get("login")
    if not isinstance(author,str) or not re.fullmatch(r"[A-Za-z0-9-]{1,39}",author):author="unverified"
    return {"role":values["Role"],"head":head,"request_id":values["Request-ID"],
            "verdict":verdict.group(1),"comment_id":cid,"github_author":author,
            "provenance":"claimed_role; GitHub account not provider identity"}

def summarize(comments,head,truncated=False):
    picked={};duplicates=0
    for comment in comments:
        x=envelope(comment,head)
        if not x:continue
        role=x["role"]
        if role in picked:
            duplicates+=1
            if picked[role]["comment_id"]>=x["comment_id"]:continue
        picked[role]=x
    rows=[picked.get(role,{"role":role,"status":"PENDING"}) for role in ROLES]
    return {"head":head,"request_id":"DR-SHARED-REVIEW-"+head[:12],"matched_roles":len(picked),
            "expected_roles":len(ROLES),"duplicate_current_role_replies":duplicates,
            "scan_truncated":bool(truncated),"roles":rows,
            "acceptance":"envelope only; independently verify evidence; never release approval"}

def collect(token,head,call=request_json):
    comments=[]
    # Bounded pagination, no unbounded scans or externally transmitted content.
    for page in range(1,4):
        items=call(BASE+"/issues/69/comments?per_page=100&page="+str(page),token)
        if not isinstance(items,list):raise ValueError("Invalid comments result")
        comments.extend(items)
        if len(items)<100:return summarize(comments,head)
    return summarize(comments,head,True)

def main():
    key=os.environ.get("GITHUB_TOKEN","").strip()
    if not key:
        print("DR_REVIEW_MAILBOX_RESULT "+json.dumps({"status":"NOT_RUN","reason":"Missing GitHub access"}));return 2
    try:
        snap=snapshot(key);result=collect(key,snap["head"])
        print("DR_REVIEW_MAILBOX_RESULT "+json.dumps(result,ensure_ascii=True));return 0
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError):
        print("DR_REVIEW_MAILBOX_RESULT "+json.dumps({"status":"NOT_RUN","reason":"Mailbox metadata unavailable"}));return 1

if __name__=="__main__":sys.exit(main())
