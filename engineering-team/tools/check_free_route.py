"""Offline sanity check for a declared free-model snapshot. Never calls or authorizes an API."""
import json,sys,re
from datetime import datetime,timezone,timedelta
from decimal import Decimal,InvalidOperation
from pathlib import Path

def check(snapshot,now=None):
    errors=[]
    if not isinstance(snapshot,dict): return {'status':'BLOCKED','errors':['invalid_snapshot'],'execution_authorized':False}
    now=now or datetime.now(timezone.utc)
    model=snapshot.get('model_id')
    if not isinstance(model,str) or not re.fullmatch(r'[A-Za-z0-9._-]+/[A-Za-z0-9._-]+:free',model): errors.append('model_not_exact_free_id')
    prices=snapshot.get('prices')
    if not isinstance(prices,dict) or not {'prompt','completion'}.issubset(prices): errors.append('prices_missing')
    else:
        for value in prices.values():
            try:
                x=Decimal(str(value))
                if not x.is_finite() or x!=0: raise ValueError('nonzero')
            except (InvalidOperation,ValueError): errors.append('nonzero_or_unknown_price');break
    quota=snapshot.get('free_requests_remaining')
    if type(quota) is not int or quota<1: errors.append('free_quota_not_verified')
    if snapshot.get('runner_zero_cost_confirmed') is not True: errors.append('runner_budget_not_verified')
    if snapshot.get('paid_fallback') is not False: errors.append('paid_fallback_not_disabled')
    if snapshot.get('access_blocked') is not False or snapshot.get('prior_result') not in ('NEW','READY'): errors.append('stop_no_retry')
    if not isinstance(snapshot.get('pricing_source'),str) or not snapshot['pricing_source'].strip(): errors.append('pricing_source_missing')
    try:
        t=datetime.fromisoformat(snapshot['checked_at'].replace('Z','+00:00'))
        if t.tzinfo is None or t>now or now-t>timedelta(minutes=15):errors.append('stale_snapshot')
    except (KeyError,AttributeError,TypeError,ValueError):errors.append('snapshot_time_missing')
    return {'status':'BLOCKED' if errors else 'PREFLIGHT_STRUCTURE_COMPLETE','errors':errors,'execution_authorized':False,'note':'Only validates declared fields. Current provider evidence, user budget and execution permissions still require separate verification.'}
if __name__=='__main__':
    try:r=check(json.loads(Path(sys.argv[1]).read_text()))
    except (OSError,ValueError,IndexError):r={'status':'BLOCKED','errors':['unreadable_snapshot'],'execution_authorized':False}
    print(json.dumps(r,ensure_ascii=False,indent=2));sys.exit(0 if r['status']=='PREFLIGHT_STRUCTURE_COMPLETE' else 1)
