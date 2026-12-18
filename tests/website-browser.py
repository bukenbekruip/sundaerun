"""Check the supplied brand site and game roundtrip under a GitHub Pages project path."""
import argparse,asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa/expansion/website';BASE='http://127.0.0.1:4183/sundaerun/';SITE_PATH='website/';RETURN_PATH='website/index.html'
async def main():
 OUT.mkdir(parents=True,exist_ok=True);r={'checks':[],'page_errors':[],'http_errors':[],'console_errors':[]}
 def check(ok,label):
  if not ok:raise AssertionError(label)
  r['checks'].append(label);print('PASS '+label,flush=True)
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  try:
   p=await b.new_page();p.on('pageerror',lambda e:r['page_errors'].append(str(e)));p.on('console',lambda e:r['console_errors'].append(e.text) if e.type=='error' else None);p.on('response',lambda x:r['http_errors'].append(x.url) if x.status>=400 else None)
   for w,h in [(390,844),(1440,1000)]:
    await p.set_viewport_size({'width':w,'height':h})
    for name in ['index','culture','garage','community','events','shop','about','privacy','play']:
     response=await p.goto(BASE+SITE_PATH+name+'.html',wait_until='networkidle')
     check(response.status==200,f'{w}/{name}: HTML responds 200 under project path')
     await p.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))")
     check(await p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),f'{w}/{name}: no horizontal overflow')
     check(await p.locator('main h1').count()==1,f'{w}/{name}: main page heading present')
     # Every relative link must resolve to a shipped page or an existing in-page anchor.
     missing=await p.evaluate("""async()=>{let bad=[];for(const a of document.querySelectorAll('a[href]')){let u=new URL(a.href);if(u.origin!==location.origin)continue;if(u.pathname===location.pathname&&u.hash){if(!document.getElementById(u.hash.slice(1)))bad.push(u.href);continue}const response=await fetch(u);if(!response.ok)bad.push(u.href)}return bad}""")
     check(not missing,f'{w}/{name}: all local navigation destinations exist')
     if w==390:
      await p.locator('.menu-button').click();await expect(p.locator('.nav')).to_have_class('nav open');await expect(p.locator('.menu-button')).to_have_attribute('aria-expanded','true');await p.locator('.menu-button').click()
     if name in ('index','garage','shop','play'):await p.screenshot(path=str(OUT/f'{name}-{w}.jpg'),full_page=True,type='jpeg',quality=85)
    await p.get_by_role('link',name='Open Sundae Run Garage',exact=False).click()
    await p.wait_for_function("()=>{let e=document.querySelector('#car-image');return e.complete&&e.naturalWidth>0&&document.querySelector('#scene').getAttribute('aria-busy')==='false'}",polling=100)
    check(await p.locator('[data-vehicle]').count()==6,f'{w}: website Play launches the six-car game')
    await p.locator('[data-vehicle="m3"]').click(no_wait_after=True)
    await p.wait_for_function("()=>document.querySelector('#car-image').dataset.variant==='m3:blue:sr-01'&&document.querySelector('#scene').getAttribute('aria-busy')==='false'",polling=100)
    await p.locator('#club-open').click();await p.locator('#brand-website').click()
    await expect(p).to_have_url(BASE+RETURN_PATH);check(True,f'{w}: game links back to the brand website')
   await p.goto(BASE+SITE_PATH+'index.html');await p.locator('.feature-card').filter(has_text='Read Issue 01').click();await expect(p.locator('#journal')).to_be_visible();await expect(p.locator('.jr-card')).to_have_count(5);check(True,'Home Culture feature opens Issue 01 directly')
   await p.goto(BASE+SITE_PATH+'community.html#join');await expect(p.locator('#join h2')).to_contain_text('isn’t open yet');await expect(p.locator('#join form, #join input')).to_have_count(0);await expect(p.locator('#join a[href="events.html"]')).to_be_visible();await expect(p.locator('#join a[href="culture.html#journal"]')).to_be_visible();check(True,'Community clearly shows the signup is closed and links to live features')
   await p.goto(BASE+SITE_PATH+'shop.html');await p.get_by_role('link',name='See community updates').click();await expect(p.locator('#join h2')).to_be_visible();check(True,'Shop launch updates work without suggesting checkout or collecting data')
   check(not r['page_errors'] and not r['http_errors'] and not r['console_errors'],'Website and game roundtrip have no page or HTTP errors')
   r['status']='passed'
  except Exception:
   r['status']='failed';raise
  finally:
   r['passed_checks']=len(r['checks']);(OUT/'website-results.json').write_text(json.dumps(r,indent=2)+'\n');await b.close()
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--base-url',default=BASE);parser.add_argument('--site-path',default=SITE_PATH);parser.add_argument('--return-path',default=RETURN_PATH);parser.add_argument('--output',type=Path,default=ROOT/'qa/rs3-interiors/website');args=parser.parse_args();BASE=args.base_url.rstrip('/')+'/';SITE_PATH=args.site_path;RETURN_PATH=args.return_path;OUT=args.output;asyncio.run(main())
