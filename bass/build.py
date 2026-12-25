"""Rebuild standalone bass HTML from the same source files as the server."""
from pathlib import Path
import json,base64
folder=Path(__file__).parent
def bundle(web):
    data={name:json.loads((folder/(name+'.json')).read_text(encoding='utf-8')) for name in ('repertoire','backings','exercices')}
    web=web.replace('<link rel="stylesheet" href="bass/style.css">','<style>'+ (folder/'style.css').read_text(encoding='utf-8')+'</style>')
    for n in ('catalog','core','studio','app'):
        code=(folder/(n+'.js')).read_text(encoding='utf-8')
        if n=='catalog':
            code='const embedded='+json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')+';\n'+code
        web=web.replace(f'<script src="bass/{n}.js"></script>','<script>\n'+code+'\n</script>')
    web=web.replace('studio.webp','data:image/webp;base64,'+base64.b64encode((folder/'studio.webp').read_bytes()).decode()).replace('</style>','.site{display:none!important}</style>')
    return web.replace('href="index.html"','href="#home"')
if __name__=='__main__':
    (folder.parent/'Basse_V4.html').write_text(bundle((folder.parent/'bass.html').read_text(encoding='utf-8')),encoding='utf-8')
