from pathlib import Path
from PIL import Image
import tempfile,json,subprocess,unittest,copy
ROOT=Path(__file__).resolve().parents[1]
class Pipeline(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.p=Path(self.tmp.name)
  im=Image.new('RGBA',(64,64));im.paste((200,150,100,255),(11,17,40,52));im.save(self.p/'part.png')
  self.m={'id':'test-pack','version':1,'standard':'FOLMER_HUMANOID_V1','kind':'equipment','equipment':[{'id':'plate','image':'part.png','pivot':[20,22],'scale':1,'slots':['chest_armor']}]}
 def tearDown(self):self.tmp.cleanup()
 def run_pack(self,m=None,success=True):
  (self.p/'manifest.json').write_text(json.dumps(m or self.m));r=subprocess.run(['python3',str(ROOT/'tools/asset-pipeline/import-pack.py'),'--input',str(self.p/'manifest.json'),'--output',str(self.p/'out')],capture_output=True,text=True)
  self.assertEqual(r.returncode,0 if success else 1,r.stderr);return r
 def test_trim_preserves_pivot(self):
  self.run_pack();out=json.loads((self.p/'out/manifest.runtime.json').read_text());f=out['frames']['plate'];self.assertEqual(f['trim'],[11,17]);self.assertEqual(out['equipment'][0]['pivot'],[20,22]);self.assertEqual([f['trim'][i]-out['equipment'][0]['pivot'][i] for i in [0,1]],[-9,-5]);self.assertEqual(f['sourceSize'],[64,64])
 def test_slicing(self):
  sheet=Image.new('RGBA',(128,64));sheet.alpha_composite(Image.open(self.p/'part.png'),(64,0));sheet.save(self.p/'sheet.png');m=copy.deepcopy(self.m);m['sheet']={'image':'sheet.png','columns':2,'rows':1};del m['equipment'][0]['image'];m['equipment'][0]['cell']=[1,0];self.run_pack(m);f=json.loads((self.p/'out/manifest.runtime.json').read_text())['frames']['plate'];self.assertEqual(f['trim'],[11,17])
 def test_rejects_bad_inputs(self):
  for field,value in [('pivot',[None,0]),('scale',0),('slots',['bogus'])]:
   m=copy.deepcopy(self.m);m['equipment'][0][field]=value;self.run_pack(m,False)
  m=copy.deepcopy(self.m);m['version']=2;self.run_pack(m,False)
  m=copy.deepcopy(self.m);m['equipment'][0]['image']='missing.png';self.run_pack(m,False)
  m=copy.deepcopy(self.m);m['equipment']*=2;self.run_pack(m,False)
  m=copy.deepcopy(self.m);m['kind']='body';self.run_pack(m,False)
  Image.new('RGBA',(64,64),'red').save(self.p/'part.png');self.run_pack(success=False)
  Image.new('RGBA',(64,64)).save(self.p/'part.png');self.run_pack(success=False)
 def test_geometry_references(self):
  m=copy.deepcopy(self.m);m['mutations']=[{'id':'bad','replacements':{'head':'plate'}}];self.run_pack(m,False)
if __name__=='__main__':unittest.main()
