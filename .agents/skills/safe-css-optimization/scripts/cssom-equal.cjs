// Usage: node cssom-equal.cjs before.css after.css  (CHROME=/path/to/chrome optional)
const {chromium}=require('playwright'),fs=require('fs');
const [a,b]=process.argv.slice(2);
if(!b){console.error('Usage: node cssom-equal.cjs before.css after.css');process.exit(2)}
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'});
 const page=await browser.newPage();
 const dump=file=>page.evaluate(css=>{const s=new CSSStyleSheet();s.replaceSync(css);
  const walk=r=>[...r].map(x=>x.cssRules&&x.cssRules.length?[x.conditionText||x.name||x.selectorText,x.style?x.style.cssText:'',walk(x.cssRules)]:x.cssText);
  return JSON.stringify(walk(s.cssRules)).replace(/(--[\w-]+):\s+/g,'$1:')},fs.readFileSync(file,'utf8'));
 const x=await dump(a),y=await dump(b);await browser.close();
 if(x===y){console.log('IDENTICAL');return}
 let i=0;while(x[i]===y[i])i++;
 console.log('DIFFERENT at '+i+'\n< '+x.slice(i-100,i+100)+'\n> '+y.slice(i-100,i+100));process.exitCode=1;
})();
