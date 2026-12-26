import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, time,os,sys,traceback
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',**({"proxy_options":os.environ["HTTPS_PROXY"]} if "HTTPS_PROXY" in os.environ else {}),**({"tls_ca_file_path":os.environ["SSL_CERT_FILE"]} if "SSL_CERT_FILE" in os.environ else {}))
# Mammiyur temple 10.59905N 76.0361E, 3 km radius. pip install pyarrow shapely
R='overturemaps-us-west-2/release/2026-12-16.0/'
B=(76.004,10.565,76.069,10.630)
f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])
for t in ['transportation/type=segment','places/type=place','base/type=water','base/type=land_use','base/type=infrastructure','base/type=land','buildings/type=building']:
    a,b=t.split('/'); t0=time.time(); n=b.split('=')[1]
    if os.path.exists(n+'.parquet'): continue
    try:
        d=ds.dataset(R+'theme='+t,filesystem=s3,format='parquet')
        T=d.to_table(filter=f); pq.write_table(T,n+'.parquet'); print(n,T.num_rows,round(time.time()-t0),flush=True)
    except Exception: traceback.print_exc()
