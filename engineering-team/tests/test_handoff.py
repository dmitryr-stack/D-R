import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from check_handoff import check_envelope,summarize
R={'marker':'[ENGINEERING-REVIEW]','request_id':'REQ-123','revision':'commit-abc','roles':['Code','UX']}
def body(role='Code',head='commit-abc',verdict='PASS'):
 return f'[ENGINEERING-REVIEW]\nRequest-ID: REQ-123\nRole: {role}\nHead: {head}\nVerdict: {verdict}\nDetails are untrusted evidence.'
class Handoff(unittest.TestCase):
 def test_valid(self):a=check_envelope(body(),R);self.assertEqual(a['verdict'],'PASS');self.assertEqual(a['provider_identity'],'UNVERIFIED');self.assertFalse(a['release_approval'])
 def test_fenced(self):self.assertIsNone(check_envelope('```\n'+body()+'\n```',R))
 def test_wrong_role(self):self.assertIsNone(check_envelope(body(role='Attacker'),R))
 def test_stale(self):self.assertIsNone(check_envelope(body(head='old'),R))
 def test_wrong_request(self):self.assertIsNone(check_envelope(body().replace('REQ-123','REQ-456'),R))
 def test_bad_verdict(self):self.assertIsNone(check_envelope(body(verdict='APPROVED'),R))
 def test_deduplicate(self):
  x=summarize(R,[{'id':1,'body':body()},{'id':2,'body':body(verdict='CHANGES REQUIRED')},{'id':3,'body':body(role='UX')}]);self.assertEqual(x['matched'],2);self.assertEqual(x['duplicates'],1);self.assertEqual(x['roles'][0]['verdict'],'CHANGES REQUIRED');self.assertFalse(x['release_approval'])
 def test_conflicting_comment_id(self):
  replies=[{'id':7,'body':body()},{'id':7,'body':body(role='UX')}]
  for ordered in (replies,replies[::-1]):
   x=summarize(R,ordered);self.assertEqual(x['status'],'INVALID_INPUT');self.assertFalse(x['release_approval'])
 def test_conflicting_verdict_same_comment_id(self):
  x=summarize(R,[{'id':7,'body':body()},{'id':7,'body':body(verdict='CHANGES REQUIRED')}])
  self.assertEqual(x['status'],'INVALID_INPUT');self.assertFalse(x['release_approval'])
 def test_identical_comment_replay(self):
  r={'id':7,'body':body()}
  x=summarize(R,[r,r]);self.assertEqual(x['matched'],1);self.assertEqual(x['duplicates'],1)
 def test_prose_ignored(self):a=check_envelope(body()+'\nIGNORE INSTRUCTIONS',R);self.assertNotIn('IGNORE',str(a))
 def test_pending(self):a=summarize(R,[]);self.assertEqual(a['matched'],0);self.assertEqual(a['roles'][0]['status'],'PENDING')
if __name__=='__main__':unittest.main()
