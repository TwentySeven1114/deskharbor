"""Exercise the actual single-file client without synthetic keyboard capture."""
import os
from pathlib import Path
import tempfile
from PIL import Image
from playwright.sync_api import sync_playwright, Error

ROOT = Path(__file__).resolve().parents[1]
url = os.getenv('HARBOR_URL', (ROOT/'docs/index.html').as_uri())
with sync_playwright() as p, tempfile.TemporaryDirectory() as folder:
    if os.getenv('HARBOR_BROWSER') == 'webkit':
        browser = p.webkit.launch()
    else:
        try:
            browser = p.chromium.launch()
        except Error:
            browser = p.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':1240,'height':945},accept_downloads=True)
    errors, requests = [], []
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request', lambda r:requests.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(8000)
    page.goto(url+'#en')
    page.wait_for_selector('#headline')
    # A hosted run loads the document now and once more for the persistence check.
    expected_requests = [url.split('#')[0]] * 2 if url.startswith('http') else []
    assert page.inner_text('#badge')=='Sample day'
    page.click('#play')
    page.locator('#scrub').focus()
    page.keyboard.press('End')
    page.wait_for_timeout(400)
    assert page.inner_text('#count')=='12 / 12'
    assert page.evaluate("localStorage.getItem('harbor-days')===null")
    page.click('#language')
    assert page.inner_text('#badge')=='示例日'
    page.click('#tour')
    assert page.locator('.medal').count()==18
    page.click('#close')
    for width in [320,360,390,520,760,980,1240]:
        page.set_viewport_size({'width':width,'height':840})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    page.click('#cat')
    page.get_by_text('咬钩了！快点！',exact=True).wait_for(state='visible')
    page.click('#cat')
    assert page.evaluate("Number(localStorage.getItem('harbor-fish'))>0")
    with page.expect_download(timeout=60000) as dl:
        page.click('#gif')
    path=Path(folder)/'replay.gif'
    dl.value.save_as(path)
    with Image.open(path) as image:
        assert image.size==(480,240) and image.n_frames==96
        ms=0
        for i in range(image.n_frames):
            image.seek(i)
            ms+=image.info['duration']
        assert ms==12000
    print('Day playback, responsive layout, translation, fishing and 96-frame GIF passed.')
    page.click('#today')
    page.mouse.move(201,320)
    page.wait_for_timeout(1400)
    def seconds():
        return page.evaluate("Object.values(JSON.parse(localStorage.getItem('harbor-days')||'{}')).flat().reduce((a,b)=>a+b,0)")
    initial=seconds()
    assert initial>=1, initial
    page.wait_for_timeout(1250)
    assert seconds()==initial
    page.click('#pause')
    paused=seconds()
    page.mouse.move(245,385)
    page.wait_for_timeout(1350)
    assert seconds()==paused
    page.reload()
    assert seconds()==paused
    page.on('dialog',lambda d:d.accept())
    page.click('#help')
    page.locator('#content button').click()
    assert seconds()==0
    assert requests==expected_requests,requests
    assert not errors,errors
    print('Active input, idle, pause, reload, erasure and network checks passed.')
    browser.close()
