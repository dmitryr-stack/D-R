import sys,unittest
from datetime import datetime,timezone,timedelta
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from check_free_route import check
NOW=datetime(2026,12,27,19,0,tzinfo=timezone.utc)
def example():return {'model_id':'fictional/test:free','prices':{'prompt':'0','completion':'0','request':'0'},'free_requests_remaining':2,'runner_zero_cost_confirmed':True,'paid_fallback':False,'access_blocked':False,'prior_result':'NEW','pricing_source':'synthetic fixture','checked_at':NOW.isoformat()}
class Route(unittest.TestCase):
 def test_valid_shape_does_not_authorize(self):self.assertEqual(check(example(),NOW)['status'],'PREFLIGHT_STRUCTURE_COMPLETE');self.assertFalse(check(example(),NOW)['execution_authorized'])
 def test_paid(self):a=example();a['prices']['prompt']='0.0001';self.assertIn('nonzero_or_unknown_price',check(a,NOW)['errors'])
 def test_missing_price(self):a=example();del a['prices']['completion'];self.assertIn('prices_missing',check(a,NOW)['errors'])
 def test_nan(self):a=example();a['prices']['request']='NaN';self.assertIn('nonzero_or_unknown_price',check(a,NOW)['errors'])
 def test_paid_fallback(self):a=example();a['paid_fallback']=True;self.assertIn('paid_fallback_not_disabled',check(a,NOW)['errors'])
 def test_no_quota(self):a=example();a['free_requests_remaining']=0;self.assertIn('free_quota_not_verified',check(a,NOW)['errors'])
 def test_unknown_runner(self):a=example();a['runner_zero_cost_confirmed']=None;self.assertIn('runner_budget_not_verified',check(a,NOW)['errors'])
 def test_blocked(self):a=example();a['access_blocked']=True;self.assertIn('stop_no_retry',check(a,NOW)['errors'])
 def test_404_429_denied(self):
  for code in ('HTTP_404','HTTP_429','DENIED','ALREADY_RUN','NO_VALID_ANSWER'):
   a=example();a['prior_result']=code;self.assertIn('stop_no_retry',check(a,NOW)['errors'])
 def test_stale(self):a=example();a['checked_at']=(NOW-timedelta(minutes=16)).isoformat();self.assertIn('stale_snapshot',check(a,NOW)['errors'])
 def test_not_free_id(self):a=example();a['model_id']='fictional/test';self.assertIn('model_not_exact_free_id',check(a,NOW)['errors'])
if __name__=='__main__':unittest.main()
