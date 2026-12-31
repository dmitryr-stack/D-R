import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from stack12 import failures, ROUTES, SIZES, release

class Gates(unittest.TestCase):
    def setUp(self):
        self.row=dict(status=200, errors=0, overflow=0, pixels=0, load=200, content=True, reload=True)
    def test_matrix(self):
        self.assertEqual(len(ROUTES)*len(SIZES),35)
        self.assertFalse(failures(self.row))
    def test_missing(self):
        for k in self.row:
            self.assertTrue(failures({x:y for x,y in self.row.items() if x!=k}))
    def test_regression(self):
        for k,v in dict(status=404,errors=1,overflow=4,pixels=.02,load=3000,content=False,reload=False).items():
            self.assertIn(k, failures(dict(self.row,**{k:v})))
    def test_release(self):
        self.assertTrue(release({},'a'*40))
    def test_bad_metrics(self):
        for v in [True,-1,float('nan'),None]:
            self.assertIn('load',failures(dict(self.row,load=v)))
    def test_exact_head(self):
        from stack12 import REQUIRED,SCORES
        evidence=dict.fromkeys(REQUIRED,'PASS')
        evidence.update(SCORES,head='a'*40,rollback='b'*40,openP0P1=0,paidCalls=0)
        self.assertFalse(release(evidence,'a'*40))
        self.assertTrue(release(evidence,'c'*40))
        for key in evidence:
            self.assertTrue(release({k:v for k,v in evidence.items() if k!=key},'a'*40))

    def test_intended_change(self):
        from stack12 import intended
        base='a'*40
        note=dict(base=base,routes=['home'],reason='new home page')
        rows={f'{n}-{w}':dict(self.row,pixels=.4) for n in ROUTES for w,_ in SIZES}
        self.assertEqual(intended(rows,note,base),[f'home-{w}' for w,_ in SIZES])
        self.assertEqual(intended(rows,note,'b'*40),[])
        self.assertEqual(intended(rows,dict(note,reason=' '),base),[])
        self.assertEqual(intended(rows,{},base),[])
        for k,v in dict(errors=1,overflow=4,status=404,load=3000,pixels=None).items():
            self.assertNotIn('home-320',intended(dict(rows,**{'home-320':dict(rows['home-320'],**{k:v})}),note,base))

    def test_partial_matrix(self):
        from stack12 import check
        self.assertEqual(len(check({'home-320':self.row})),34)

    def test_pixels(self):
        import tempfile
        from stack12 import difference
        try:
            from PIL import Image
        except ImportError:
            self.skipTest('Pixel test runs in browser job')
        with tempfile.TemporaryDirectory() as d:
            a,b = Path(d)/'a.png',Path(d)/'b.png'
            Image.new('RGB',(10,10),'red').save(a)
            Image.new('RGB',(10,10),'white').save(b)
            self.assertEqual(difference(a,a,(10,10)),0)
            self.assertEqual(difference(a,b,(10,10)),1)
            self.assertIsNone(difference(a,b,(20,20)))

class Controls(unittest.TestCase):
    def test_budget(self):
        from controls12 import budget,CAPS
        self.assertEqual(budget([CAPS]),CAPS)
        for k in CAPS:
            for n in (1,True,-1,None):
                with self.assertRaises(ValueError):
                    budget([{**CAPS,k:n}])
        with self.assertRaises(ValueError):
            budget([])
        with self.assertRaises(ValueError):
            budget([dict(CAPS,tokens=5)]*2,dict(CAPS,tokens=9))
    def test_regression(self):
        from controls12 import memory
        self.assertTrue(memory({'bug':'test'},['test']))
        self.assertFalse(memory({'bug':'test'},[]))
        self.assertFalse(memory({'bug':'test','other':'test'},['test']))
    def test_physical(self):
        from controls12 import records
        p=Path(__file__).resolve()
        entry=dict(file=p.name,head='a',model='Phone',os='1',physical=False)
        data=dict(head='a',proof=dict(ios=entry))
        self.assertIn('ios physical',records(data,p.parent))
        entry['physical']=True
        self.assertNotIn('ios physical',records(data,p.parent))
        entry['file']='../README_RU.md'
        self.assertIn('ios',records(data,p.parent))
    def test_no_overwrite(self):
        from controls12 import heal,ROOT
        with self.assertRaises(ValueError):
            heal(ROOT)
    def test_defect_needs_real_log(self):
        import tempfile
        from controls12 import records
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            data=dict(head='a',confirmed={'D1':'test_1'},passedTests=['test_1'],
                      regressionLogs={'D1':dict(head='a',file='results')})
            error='missing passing log: D1'
            self.assertIn(error,records(data,folder))
            (folder/'results').write_text('test_1 ... ok\n')
            self.assertNotIn(error,records(data,folder))
            (folder/'results').write_text('test_1 ... FAIL\n')
            self.assertIn(error,records(data,folder))

class VisualPrecision(unittest.TestCase):
    def test_saturated_colour_difference(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Browser job includes Pillow")
        from stack12 import difference
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            a,b = Path(d)/'a.png',Path(d)/'b.png'
            Image.new('RGB',(16,16),(0,0,0)).save(a)
            Image.new('RGB',(16,16),(0,0,90)).save(b)
            self.assertEqual(difference(a,b,(16,16)),1)

    def test_small_channel_difference_is_ignored(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Browser job includes Pillow")
        from stack12 import difference
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            a,b = Path(d)/'a.png',Path(d)/'b.png'
            Image.new('RGB',(16,16),(40,40,40)).save(a)
            Image.new('RGB',(16,16),(52,28,40)).save(b)
            self.assertEqual(difference(a,b,(16,16)),0)
