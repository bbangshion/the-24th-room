"""Read only the expected artifacts from the same workflow on main.
No git checkout, extraction of site files or shell evaluation of archive inputs."""
import hashlib, json, os, re, subprocess, sys, tarfile, tempfile, zipfile
from pathlib import Path, PurePosixPath

def check(value, message):
    if not value:
        raise ValueError(message)

def get(path, out=None):
    repo=os.environ['GITHUB_REPOSITORY']
    check(repo=='bbangshion/the-24th-room','repository mismatch')
    cmd=['gh','api','repos/'+repo+'/actions/'+path]
    if out:
        with open(out,'wb') as f:
            subprocess.run(cmd,check=True,stdout=f,timeout=110)
    else:
        return json.loads(subprocess.check_output(cmd,timeout=30))

def verified(art):
    run=art.get('workflow_run') or {}
    if run.get('head_branch')!='main' or run.get('repository_id')!=run.get('head_repository_id'):return False
    rid=int(run['id'])
    if rid>=int(os.environ['GITHUB_RUN_ID']):return False
    r=get('runs/'+str(rid))
    return (r['path']=='.github/workflows/auto-sync-v15.yml' and r['event'] in ['push','schedule','workflow_dispatch']
      and r['head_branch']=='main' and r['head_repository']['full_name']==os.environ['GITHUB_REPOSITORY'])

def download(art, name, dest, limit):
    check(0<art['size_in_bytes']<=limit+1048576 and not art['expired'],'invalid artifact size')
    with tempfile.TemporaryDirectory() as d:
        f=Path(d)/'store.zip'
        get('artifacts/'+str(int(art['id']))+'/zip',f)
        if art.get('digest'):
            with open(f,'rb') as src:
                check(art['digest']=='sha256:'+hashlib.file_digest(src,'sha256').hexdigest(),'artifact digest')
        with zipfile.ZipFile(f) as z:
            check(z.namelist()==[name] and 0<z.getinfo(name).file_size<=limit,'invalid artifact shape')
            with z.open(name) as src,open(dest,'wb') as out:
                while chunk:=src.read(1024*1024):out.write(chunk)

def inspect_tar(path,seal):
    seen={}
    manifest=None
    total=0
    with tarfile.open(path,'r:') as archive:
        for entry in archive:
            p=PurePosixPath(entry.name)
            check(not p.is_absolute() and '..' not in p.parts and (entry.isdir() or entry.isfile()),'unsafe archive entry')
            if entry.isdir():continue
            n=str(p)
            check(n not in seen,'duplicate archive entry')
            total+=entry.size
            check(total<=1024**3,'oversized archive')
            with archive.extractfile(entry) as stream:
                seen[n]=(entry.size,hashlib.file_digest(stream,'sha256').hexdigest())
            if n=='data/release220.json':
                check(entry.size<=65536,'manifest size')
                manifest=archive.extractfile(entry).read()
    check(manifest and hashlib.sha256(manifest).hexdigest()==seal and 'index.html' in seen,'wrong rollback site')
    data=json.loads(manifest)
    check(data['version']=='22.0' and len(data['checks'])>=10 and all(seen.get(i['path'])==(i['bytes'],i['sha256']) for i in data['checks']),'missing or damaged rollback files')
    return data['release']

def restore(receipt, run_id):
    seal=receipt['seal']
    check(receipt['mode']=='publish' and re.fullmatch(r'[0-9a-f]{64}',seal) and receipt['release'].split('-')[0]==str(run_id),'unverified receipt')
    pages=[a for a in get('runs/'+str(run_id)+'/artifacts?per_page=100')['artifacts'] if a['name']=='github-pages' and not a['expired']]
    if len(pages)!=1:return False
    download(pages[0],'artifact.tar','artifact.tar',1024**3)
    check(inspect_tar('artifact.tar',seal)==receipt['release'],'recovery release mismatch')
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:print('seal='+seal,file=f)
    print('Recovery verified for',receipt['release'])
    return True

def main(mode):
    check(mode in ('history','restore'),'mode')
    history=mode=='history'
    key='wav-monitor-220' if history else 'wav-good-220'
    artifacts=get('artifacts?per_page=30&name='+key)['artifacts']
    for a in sorted(artifacts,key=lambda x:x['id'],reverse=True):
        if a['expired'] or a['name']!=key or not verified(a):continue
        if history:
            download(a,'history220.json','history220.json',4*1024*1024)
            return
        download(a,'receipt220.json','recovery220.json',65536)
        if restore(json.loads(Path('recovery220.json').read_text()),int(a['workflow_run']['id'])):return
    if history:
        print('No prior observation history. Starting with an ungraded window.')
    else:
        raise SystemExit('::error::No previous verified Pages bundle available. Automatic rollback stopped.')

if __name__=='__main__':main(sys.argv[1])
