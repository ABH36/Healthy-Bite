"""Allergen tags and English ingredients of products sold in India, which the CSV export lacks.

Needs: pip install duckdb
Run:   python scripts/indiaDetails.py      (writes data/india-details.jsonl, then: npm run import:india -- check)

Reads only the needed columns of the official Open Food Facts Parquet file, not all 8 GB.
It works in steps. After a problem, run it again: finished steps are kept.
"""
import glob
import json
import os
import time
import urllib.request

import duckdb

DATASET = 'https://huggingface.co/datasets/openfoodfacts/product-database'
FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data').replace('\\', '/')
STEP = 250_000
TRIES = 8


def retry(action):
    for attempt in range(1, TRIES + 1):
        try:
            return action()
        except Exception as error:  # network trouble comes in many forms
            if attempt == TRIES:
                raise
            print(f'  trying again ({str(error)[:90]})', flush=True)
            time.sleep(15 * attempt)


def latest_version():
    with urllib.request.urlopen('https://huggingface.co/api/datasets/openfoodfacts/product-database', timeout=60) as answer:
        return json.load(answer)['sha']


def direct_url(version):
    # The page forwards to a file server. Asking it once instead of for every small piece keeps within its limits.
    request = urllib.request.Request(f'{DATASET}/resolve/{version}/food.parquet', method='HEAD')
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.url


# All steps must read the same version of the file, also after a restart
version_file = f'{FOLDER}/india-details.version'
if os.path.exists(version_file):
    version = open(version_file).read()
else:
    version = retry(latest_version)
    open(version_file, 'w').write(version)

db = duckdb.connect()
db.execute("INSTALL httpfs; LOAD httpfs; SET memory_limit='1500MB'; SET http_timeout=120000; SET http_retries=5; SET parquet_metadata_cache=true; SET enable_http_metadata_cache=true; SET allow_asterisks_in_http_paths=true")
url = None


def run(sql):
    global url

    def attempt():
        global url
        url = url or retry(lambda: direct_url(version))
        try:
            return db.execute(sql.replace('$FILE', f"'{url}'")).fetchall()
        except Exception:
            url = None  # the address may have expired
            raise
    return retry(attempt)


rows = run('SELECT num_rows FROM parquet_file_metadata($FILE)')[0][0]
for start in range(0, rows, STEP):
    part = f'{FOLDER}/india-details-{start:08d}.part'
    if os.path.exists(part):
        continue
    began = time.time()
    run(f"""
        COPY (
            SELECT code, allergens_tags, traces_tags, last_modified_t,
                   list_filter(ingredients_text, lambda x: x.lang IN ('main', 'en')) AS texts
            FROM read_parquet($FILE, file_row_number = true)
            WHERE file_row_number >= {start} AND file_row_number < {start + STEP} AND list_contains(countries_tags, 'en:india')
        ) TO '{part}.new' (FORMAT json)
    """)
    os.replace(f'{part}.new', part)
    print(f'{min(start + STEP, rows)} of {rows} rows, {time.time() - began:.0f} s', flush=True)

parts = sorted(glob.glob(f'{FOLDER}/india-details-*.part'))
target = f'{FOLDER}/india-details.jsonl'
with open(f'{target}.new', 'wb') as out:
    for part in parts:
        with open(part, 'rb') as piece:
            out.write(piece.read())
os.replace(f'{target}.new', target)
for file in [*parts, version_file]:
    os.remove(file)
print(db.execute(f"SELECT count(*) || ' products, ' || count(*) FILTER (len(allergens_tags) > 0) || ' with allergen tags' FROM read_json('{target}')").fetchone()[0])
