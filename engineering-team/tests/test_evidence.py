import copy,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from check_evidence import check

def good():
    return {'revision':'abc','expected_revision':'abc','required_checks':['unit','device'], 'checks':[{'id':'unit','revision':'abc','kind':'automated','status':'PASS','total':12,'passed':12,'failed':0,'skipped':0,'evidence':'local command log'}, {'id':'device','revision':'abc','kind':'manual','status':'PASS','evidence':'owner-declared observation'}]}
class EvidenceTests(unittest.TestCase):
    def test_complete_is_not_release_approval(self):
        r=check(good());self.assertEqual(r['status'],'STRUCTURE_COMPLETE');self.assertFalse(r['release_approval']);self.assertEqual(r['manual_requires_independent_verification'],['device'])
    def test_mismatch(self):
        a=good();a['expected_revision']='other';self.assertIn('revision_mismatch',check(a)['errors'])
    def test_missing_manual(self):
        a=good();a['checks'].pop();self.assertIn('missing:device',check(a)['errors'])
    def test_not_run(self):
        a=good();a['checks'][1]['status']='NOT RUN';self.assertIn('not_pass:device',check(a)['errors'])
    def test_skip(self):
        a=good();a['checks'][0].update(passed=11,skipped=1);self.assertIn('invalid_counts:unit',check(a)['errors'])
    def test_zero_tests(self):
        a=good();a['checks'][0].update(total=0,passed=0);self.assertIn('invalid_counts:unit',check(a)['errors'])
    def test_fake_bool(self):
        a=good();a['checks'][0].update(total=True,passed=True);self.assertIn('invalid_counts:unit',check(a)['errors'])
    def test_duplicate(self):
        a=good();a['checks'].append(copy.deepcopy(a['checks'][0]));self.assertIn('duplicate:unit',check(a)['errors'])
    def test_stale(self):
        a=good();a['checks'][0]['revision']='old';self.assertIn('stale:unit',check(a)['errors'])
    def test_missing_evidence(self):
        a=good();a['checks'][1]['evidence']=' ';self.assertIn('missing_evidence:device',check(a)['errors'])
    def test_missing_required(self):
        a=good();a['required_checks']=[];self.assertEqual(check(a)['status'],'BLOCKED')
    def test_malformed(self):self.assertEqual(check([])['status'],'BLOCKED')
if __name__=='__main__':unittest.main()
