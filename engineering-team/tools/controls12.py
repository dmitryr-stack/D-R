"""Offline controls. Only rebuild generated output inside a new sandbox."""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
METERS = ('tokens','apiCalls','paidCents')
CAPS = {'tokens':0,'apiCalls':0,'paidCents':0}

def budget(events, caps=None):
    if caps is None:
        caps = CAPS
    if not isinstance(events,list) or not events:
        raise ValueError('Missing usage, including explicit zero')
    total = dict.fromkeys(METERS,0)
    for event in [caps,*events]:
        if not isinstance(event,dict) or set(event)!=set(METERS) or any(
                type(n)!=int or n<0 for n in event.values()):
            raise ValueError('Invalid usage')
    for event in events:
        for k in METERS:
            total[k]+=event[k]
    if any(total[k]>caps[k] for k in METERS):
        raise ValueError('Budget exceeded '+str(total))
    return total

def memory(defects, passed):
    if not isinstance(defects,dict) or not isinstance(passed,list):
        return False
    if not all(isinstance(t,str) and t.strip() for t in passed):
        return False
    used = set()
    for issue,test in defects.items():
        if not issue.strip() or not isinstance(test,str) or test in used or test not in passed:
            return False
        used.add(test)
    return True

def records(data,folder):
    errors = []
    try:
        budget(data.get('usage'))
    except ValueError:
        errors.append('cost')
    if not memory(data.get('confirmed'),data.get('passedTests')):
        errors.append('regression')
    for issue,test in data.get("confirmed",{}).items():
        log = data.get("regressionLogs",{}).get(issue,{})
        ref = log.get("file","")
        path = (folder/ref).resolve()
        if (not test or not isinstance(test,str) or not path.is_relative_to(folder)
                or Path(ref).is_absolute() or log.get("head")!=data.get("head")
                or not path.is_file() or path.stat().st_size>8000000
                or not any(line.strip()==test+" ... ok" or line.strip()=="ok - "+test
                           for line in path.read_text().splitlines())):
            errors.append("missing passing log: "+issue)
    for name in ('ios','android','rollbackTest','stack9Evidence','review','security','ci',
                 'allControls','accessibility','wikiRegression','designReview','metrics'):
        entry=data.get('proof',{}).get(name,{})
        ref=entry.get('file','')
        if not isinstance(ref,str) or not ref or Path(ref).is_absolute():
            errors.append(name)
            continue
        path=(folder/ref).resolve()
        if (not path.is_relative_to(folder) or not path.is_file() or not path.stat().st_size
                or entry.get('head')!=data.get('head')):
            errors.append(name)
        if name in ('ios','android') and (entry.get('physical') is not True or
                not all(isinstance(entry.get(k),str) and entry[k].strip() for k in ('model','os'))):
            errors.append(name+' physical')
    return errors

def run(root,*cmd):
    return subprocess.run(cmd,cwd=root,check=True,timeout=180)

def heal(out):
    out=out.resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError('Choose a new directory outside the project')
    ignore=shutil.ignore_patterns('.git','node_modules','.env*','*.sqlite*','__pycache__','preview')
    with tempfile.TemporaryDirectory() as work:
        source=Path(work)/'candidate'
        shutil.copytree(ROOT,source,ignore=ignore,symlinks=True)
        if any(p.is_symlink() for p in source.rglob('*')):
            raise ValueError('Symlink in source')
        for script in ('compile-pilot-case-css.mjs','compile-schwaketenbad-css.mjs'):
            cmd=['node','scripts/'+script]
            try:
                run(source,*cmd,'--check')
            except subprocess.CalledProcessError:
                run(source,*cmd)
            run(source,*cmd,'--check')
        run(source,'node','scripts/eval-engine.cjs')
        run(source,sys.executable,'-m','unittest','discover','-s','engineering-team/tests')
        shutil.copytree(source/'preview',out)

if __name__=='__main__':
    if len(sys.argv)!=3 or sys.argv[1] not in ('heal','cost'):
        sys.exit('controls12.py heal NEW_OUTPUT | cost USAGE.json')
    if sys.argv[1]=='heal':
        heal(Path(sys.argv[2]))
    else:
        print(json.dumps(budget(json.loads(Path(sys.argv[2]).read_text()))))
