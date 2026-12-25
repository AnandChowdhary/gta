import duckdb,sys
rel,name,w,s,e,n=sys.argv[1:7]
c=duckdb.connect(); c.execute("install httpfs;load httpfs;install spatial;load spatial;set s3_region='us-west-2';set threads=2")
c.execute(f"""copy (select id,height,num_floors,names.primary as name,class,sources[1].dataset as ds,ST_AsText(geometry) wkt from read_parquet('s3://overturemaps-us-west-2/{rel}/theme=buildings/type=building/*',hive_partitioning=1)
where bbox.xmin between {w} and {e} and bbox.ymin between {s} and {n}) to 'data/ov_{name}.csv' (header)""")
print(name,c.execute(f"select ds,count(*),count(height),count(num_floors) from 'data/ov_{name}.csv' group by 1").fetchall())
