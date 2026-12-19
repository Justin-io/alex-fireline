# Wildfire Prediction Project — Dataset Inventory

**Scanned Workspace:** `D:\fireline_datasets`  
**Audit Date:** 2026-12-20  
**Total Files Found:** 43  
**Total Size on Disk:** 183,795,699 bytes (175.28 MB)  
**Modifications Made:** None (read-only audit; this report is the only file created)

---

## Executive Summary

> **Key Finding:** **No cleaned, preprocessed, or model-ready datasets exist inside `D:\fireline_datasets`.**  
> All usable data files currently on disk are **raw downloaded source files**, **upstream metadata/schema files**, or **incomplete partial downloads**. Likewise, there are **no data-cleaning/preprocessing scripts** in this directory—only the download/cataloging script ([setup_and_download.py](file:///D:/fireline_datasets/scripts/setup_and_download.py)) and an upstream dataset loader ([eo4wildfires.py](file:///D:/fireline_datasets/metadata_only/eo4wildfires/eo4wildfires.py)).

- **Complete, usable raw data files:** ~52.5 MB (excluding the truncated `dogrib\Data.csv`)
- **Incomplete / partial / truncated files:** ~122.0 MB (`.part` = 79.50 MB, `.incomplete` = 40.00 MB, truncated `Data.csv` = 2.50 MB)
- **Catalog, scripts, notebooks, and documentation:** ~0.78 MB
- **Formats present:** `.csv`, `.json`, `.db` (+ `.db-wal`/`.db-shm`), `.zip`, `.gz`, `.dat`, `.asc`, `.part`, `.incomplete`, `.py`, `.ipynb`, `.md`, `.names`, `.metadata`, `.gitignore`, extensionless (`SHA256SUMS`)
- **Formats NOT found:** `.geojson`, `.parquet`, `.tif` / `.tiff` (GeoTIFF), `.nc` (NetCDF), `.xlsx`

---

## 1. Summary by File Format

| Extension | File Count | Total Bytes | Total MB | Notes |
| :--- | ---: | ---: | ---: | :--- |
| `.csv` | 12 | 52,037,766 | 49.63 MB | Raw tabular, weather time series, physics tables, metadata (1 truncated) |
| `.part` | 2 | 83,361,810 | 79.50 MB | Incomplete HTTP downloads (`eval.zarr.zip.part`, `IgnitionPoints.csv.part`) |
| `.incomplete` | 1 | 41,943,040 | 40.00 MB | Incomplete Hugging Face cache blob |
| `.dat` | 1 | 4,883,340 | 4.66 MB | Cell2Fire Dogrib landscape data (79,611 lines) |
| `.db-wal` | 1 | 428,512 | 0.41 MB | SQLite Write-Ahead Log for `fireline_catalog.db` |
| `.json` | 2 | 349,169 | 0.33 MB | NASA EONET wildfires JSON + MPEFire grid schema |
| `.ipynb` | 1 | 285,300 | 0.27 MB | Upstream EO4WildFires tutorial notebook |
| `.asc` | 1 | 196,099 | 0.19 MB | Cell2Fire Dogrib ASCII raster grid (357×223, 100 m cell size) |
| `.gz` | 3 | 91,853 | 0.09 MB | Gzipped EO4WildFires split filename lists (`.csv.gz`) |
| `.md` | 9 | 74,783 | 0.07 MB | Upstream READMEs and license |
| `.py` | 2 | 52,866 | 0.05 MB | Downloader script + upstream HF loader script |
| `.db-shm` | 1 | 32,768 | 0.03 MB | SQLite shared-memory file |
| `.db` | 1 | 28,672 | 0.03 MB | SQLite dataset registry (`fireline_catalog.db`) |
| `.zip` | 2 | 23,869 | 0.02 MB | Raw UCI benchmark ZIP archives |
| `.names` | 1 | 3,420 | 0.00 MB | UCI Montesinho dataset description |
| *(none)* | 1 | 2,327 | 0.00 MB | `MPEFire\SHA256SUMS` |
| `.metadata` | 1 | 104 | 0.00 MB | HF cache metadata |
| `.gitignore` | 1 | 1 | 0.00 MB | HF cache `.gitignore` |
| **Total** | **43** | **183,795,699** | **175.28 MB** | |

---

## 2. Cleaned & Processed Datasets

**None found.**

No files matching cleaned, normalized, merged, feature-engineered, or model-ready outputs (e.g., canonical 64×64 Ooty/Nilgiris grids, cleaned CSV/Parquet tables, processed GeoTIFFs/NetCDFs) exist anywhere under `D:\fireline_datasets`.

If you cleaned datasets previously, they may be stored outside `D:\fireline_datasets` (e.g., in another folder on `D:\` or in a different project directory/cloud drive/notebook environment).

---

## 3. Original (Raw) Downloaded Datasets

### A. Ooty / Nilgiris Regional API Slices (`D:\fireline_datasets\collections\ooty_nilgiris\`)

| File Path | Format | Size (Bytes) | Size | Rows / Structure | Status |
| :--- | :--- | ---: | ---: | :--- | :--- |
| [nasa_eonet_wildfires_500.json](file:///D:/fireline_datasets/collections/ooty_nilgiris/nasa_eonet_wildfires_500.json) | JSON | 348,337 | 340.17 KB | 500 wildfire events (global, open + closed) | Complete (raw) |
| [nasa_power_ooty_daily_2022_2025.csv](file:///D:/fireline_datasets/collections/ooty_nilgiris/nasa_power_ooty_daily_2022_2025.csv) | CSV | 84,000 | 82.03 KB | 1,478 lines (includes `-BEGIN HEADER-` block; ends `2025-12-31`) | Complete (raw) |
| [nasa_power_ooty_hourly_2025_fire_season.csv](file:///D:/fireline_datasets/collections/ooty_nilgiris/nasa_power_ooty_hourly_2025_fire_season.csv) | CSV | 141,823 | 138.50 KB | 3,638 lines (includes `-BEGIN HEADER-` block; ends `2025-05-31 23:00`) | Complete (raw) |

### B. Standalone Tabular Benchmarks (`D:\fireline_datasets\standalone\uci_forest_fires\`)

| File Path | Format | Size (Bytes) | Size | Rows / Structure | Status |
| :--- | :--- | ---: | ---: | :--- | :--- |
| [forest_fires.zip](file:///D:/fireline_datasets/standalone/uci_forest_fires/forest_fires.zip) | ZIP | 8,932 | 8.72 KB | Archive of UCI Montesinho Forest Fires | Complete (raw) |
| [forestfires.csv](file:///D:/fireline_datasets/standalone/uci_forest_fires/montesinho/forestfires.csv) | CSV | 25,478 | 24.88 KB | 518 lines (header + 517 rows) | Complete (raw, extracted) |
| [forestfires.names](file:///D:/fireline_datasets/standalone/uci_forest_fires/montesinho/forestfires.names) | NAMES | 3,420 | 3.34 KB | UCI dataset documentation | Complete |
| [algerian_forest_fires.zip](file:///D:/fireline_datasets/standalone/uci_forest_fires/algerian_forest_fires.zip) | ZIP | 14,937 | 14.59 KB | Archive of UCI Algerian Forest Fires | Complete (raw) |
| [Algerian_forest_fires_dataset_UPDATE.csv](file:///D:/fireline_datasets/standalone/uci_forest_fires/algerian/Algerian_forest_fires_dataset_UPDATE.csv) | CSV | 14,759 | 14.41 KB | 249 lines (Bejaia & Sidi Bel-Abbes regions, raw section headers) | Complete (raw, extracted) |

### C. Physics Reference Datasets (`D:\fireline_datasets\physics_reference\cell2fire\`)

| File Path | Format | Size (Bytes) | Size | Rows / Structure | Status |
| :--- | :--- | ---: | ---: | :--- | :--- |
| [bp6_training_data.csv](file:///D:/fireline_datasets/physics_reference/cell2fire/humnetlab/bp6_training_data.csv) | CSV | 22,859,323 | 21.80 MB | 218,881 lines (BehavePlus/Rothermel ROS table) | Complete (raw) |
| [fbp_training_data.csv](file:///D:/fireline_datasets/physics_reference/cell2fire/humnetlab/fbp_training_data.csv) | CSV | 17,526,402 | 16.71 MB | 345,601 lines (Canadian FBP ROS table) | Complete (raw) |
| [Data.dat](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/Data.dat) | DAT | 4,883,340 | 4.66 MB | 79,611 lines (matches 357×223 = 79,611 Dogrib cells) | Complete (raw) |
| [Forest.asc](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/Forest.asc) | ASC | 196,099 | 191.50 KB | ESRI ASCII grid (`ncols 357`, `nrows 223`, `cellsize 100`, `NODATA_value -9999`) | Complete (raw) |
| [Data.csv](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/Data.csv) | CSV | 2,621,440 | 2.50 MB | **41,951 lines** (truncated mid-row at exact 2.50 MB / 512 KB chunk boundary) | **TRUNCATED / CORRUPT** |
| [IgnitionPoints.csv.part](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/IgnitionPoints.csv.part) | PART | 18 | 18 B | `Year,Ncell\n1,66850` (not renamed from `.part`) | **INCOMPLETE (.part)** |

### D. Metadata, Schema & Index Files (`D:\fireline_datasets\metadata_only\`)

| File Path | Format | Size (Bytes) | Size | Details |
| :--- | :--- | ---: | ---: | :--- |
| [wildfire_global\metadata.csv](file:///D:/fireline_datasets/metadata_only/wildfire_global/metadata.csv) | CSV | 5,760,888 | 5.49 MB | 5,879 lines (metadata only; 94,678 image chips skipped) |
| [wildfire_global\metadata_asia.csv](file:///D:/fireline_datasets/metadata_only/wildfire_global/metadata_asia.csv) | CSV | 985,573 | 962.47 KB | 997 lines |
| [wildfire_global\metadata_europe.csv](file:///D:/fireline_datasets/metadata_only/wildfire_global/metadata_europe.csv) | CSV | 990,887 | 967.66 KB | 1,001 lines |
| [wildfire_global\metadata_north_america.csv](file:///D:/fireline_datasets/metadata_only/wildfire_global/metadata_north_america.csv) | CSV | 1,007,808 | 984.19 KB | 1,001 lines |
| [wildfire_global\README.md](file:///D:/fireline_datasets/metadata_only/wildfire_global/README.md) | MD | 3,262 | 3.19 KB | Dataset card |
| [eo4wildfires\files_train.csv.gz](file:///D:/fireline_datasets/metadata_only/eo4wildfires/files_train.csv.gz) | CSV.GZ | 58,010 | 56.65 KB | 20,307 NetCDF filenames (`.nc` archive skipped) |
| [eo4wildfires\files_val.csv.gz](file:///D:/fireline_datasets/metadata_only/eo4wildfires/files_val.csv.gz) | CSV.GZ | 15,094 | 14.74 KB | 5,077 NetCDF filenames |
| [eo4wildfires\files_test.csv.gz](file:///D:/fireline_datasets/metadata_only/eo4wildfires/files_test.csv.gz) | CSV.GZ | 18,749 | 18.31 KB | 6,346 NetCDF filenames |
| [eo4wildfires\how-to-use-eo4wildfires.ipynb](file:///D:/fireline_datasets/metadata_only/eo4wildfires/how-to-use-eo4wildfires.ipynb) | IPYNB | 285,300 | 278.61 KB | Upstream tutorial notebook |
| [eo4wildfires\eo4wildfires.py](file:///D:/fireline_datasets/metadata_only/eo4wildfires/eo4wildfires.py) | PY | 10,289 | 10.05 KB | Upstream HF dataset loader script |
| [eo4wildfires\README.md](file:///D:/fireline_datasets/metadata_only/eo4wildfires/README.md) | MD | 5,179 | 5.06 KB | Dataset card |
| [MPEFire\channels.csv](file:///D:/fireline_datasets/metadata_only/MPEFire/channels.csv) | CSV | 19,385 | 18.93 KB | 56 lines (channel schema) |
| [MPEFire\grid.json](file:///D:/fireline_datasets/metadata_only/MPEFire/grid.json) | JSON | 832 | 832 B | Grid CRS/bounds/transform schema |
| [MPEFire\SHA256SUMS](file:///D:/fireline_datasets/metadata_only/MPEFire/SHA256SUMS) | *(none)* | 2,327 | 2.27 KB | Remote checksums |
| [MPEFire\README.md](file:///D:/fireline_datasets/metadata_only/MPEFire/README.md) | MD | 18,588 | 18.15 KB | Dataset card |
| [MPEFire\LICENSE.md](file:///D:/fireline_datasets/metadata_only/MPEFire/LICENSE.md) | MD | 5,497 | 5.37 KB | License |
| [HF-FIREFUSION-CASCADES\README.md](file:///D:/fireline_datasets/metadata_only/HF-FIREFUSION-CASCADES/README.md) | MD | 17,765 | 17.35 KB | README only (310.69 GB repo skipped) |
| [HF-FIREFUSION-WA\README.md](file:///D:/fireline_datasets/metadata_only/HF-FIREFUSION-WA/README.md) | MD | 17,427 | 17.02 KB | README only (201.82 GB repo skipped) |
| [HF-FIRERISK-MIRROR\README.md](file:///D:/fireline_datasets/metadata_only/HF-FIRERISK-MIRROR/README.md) | MD | 549 | 549 B | README only (14.11 GB repo skipped) |
| [HF-WILDFIRES-CEMS\README.md](file:///D:/fireline_datasets/metadata_only/HF-WILDFIRES-CEMS/README.md) | MD | 5,299 | 5.17 KB | README only (17.10 GB repo skipped) |

### E. SQLite Catalog Database (`D:\fireline_datasets\`)

| File Path | Format | Size (Bytes) | Size | Details |
| :--- | :--- | ---: | ---: | :--- |
| [fireline_catalog.db](file:///D:/fireline_datasets/fireline_catalog.db) | SQLite | 28,672 | 28.00 KB | Tables: `dataset_source` (12 rows), `source_asset` (32 rows), `grid_spec` (1 row: `GRID-FIRELINE-64x64-OOTY`) |
| [fireline_catalog.db-wal](file:///D:/fireline_datasets/fireline_catalog.db-wal) | SQLite WAL | 428,512 | 418.47 KB | Uncheckpointed Write-Ahead Log containing recent updates |
| [fireline_catalog.db-shm](file:///D:/fireline_datasets/fireline_catalog.db-shm) | SQLite SHM | 32,768 | 32.00 KB | SQLite shared-memory index |

---

## 4. Incomplete, Partial, Truncated & Missing Datasets

### A. Partial / Corrupt Files Currently on Disk

| File Path | Size (Bytes) | Size | Issue |
| :--- | ---: | ---: | :--- |
| [eval.zarr.zip.part](file:///D:/fireline_datasets/standalone/next-day-wildfire-spread/data/eval.zarr.zip.part) | 83,361,792 | 79.50 MB | Incomplete download of `TheRootOf3/next-day-wildfire-spread` eval split |
| [Tz8JVk12YR4lUCC5zJ08DfVhpys=....incomplete](file:///D:/fireline_datasets/standalone/next-day-wildfire-spread/.cache/huggingface/download/data/Tz8JVk12YR4lUCC5zJ08DfVhpys=.b089efc31e092992d3536ed0a7ebc37951bf6b3796086107da730df5736ce661.incomplete) | 41,943,040 | 40.00 MB | Incomplete Hugging Face cache download blob |
| [Data.csv](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/Data.csv) | 2,621,440 | 2.50 MB | **Silently truncated mid-row** (exact 512 KB multiple; 41,951 lines vs 79,611 cells in `Forest.asc` and `Data.dat`). Registered in `fireline_catalog.db` as if complete. |
| [IgnitionPoints.csv.part](file:///D:/fireline_datasets/physics_reference/cell2fire/dogrib/IgnitionPoints.csv.part) | 18 | 18 B | Still has `.part` extension (contains `Year,Ncell\n1,66850`) |

Other non-data metadata files in `standalone\next-day-wildfire-spread\`:
- [README.md](file:///D:/fireline_datasets/standalone/next-day-wildfire-spread/README.md) (1,217 bytes)
- [README.md.metadata](file:///D:/fireline_datasets/standalone/next-day-wildfire-spread/.cache/huggingface/download/README.md.metadata) (104 bytes)
- [.gitignore](file:///D:/fireline_datasets/standalone/next-day-wildfire-spread/.cache/huggingface/.gitignore) (1 byte)

### B. Planned Datasets in `setup_and_download.py` That Are Missing

`setup_and_download.py` defines 9 download phases plus 20 portal/auth-gated entries, but only **12** sources were recorded in `fireline_catalog.db`. The following are **missing from disk**:

| Phase | Dataset / Expected File(s) | Status |
| :--- | :--- | :--- |
| Phase 2 | `collections\ooty_nilgiris\open_meteo_era5_ooty_hourly_2024_2025.json` | Missing |
| Phase 2 | `collections\ooty_nilgiris\osm_ooty_nilgiris_layers.json` | Missing |
| Phase 3 | `metadata_only\WildfireSpreadTS\WildfireSpreadTS_Documentation.pdf` | Missing (empty folder exists) |
| Phase 5 | `standalone\GFED5.1\GFED5.1_code.zip`, `GFED5.1_ecosystem.zip` | Missing (folder does not exist) |
| Phase 6 | `standalone\next-day-wildfire-spread\data\eval.zarr.zip`, `test.zarr.zip`, `train.zarr.zip` | Incomplete (`eval.zarr.zip.part` only; `train`/`test` missing) |
| Phase 7 | `samples\ImpactMesh-Fire\` (`val/MASK.tar`, `val/DEM.tar`, `val/S2RGB.tar`, split `.txt` files) | Missing (`samples\` folder is empty) |
| Phase 8 | `samples\FireRisk\` (`data/train-00009-of-00024.parquet`) | Missing (`samples\` folder is empty) |
| Phase 9 | `standalone\GFED5.1\GFED5.1_monthly.zip` | Missing (folder does not exist) |
| Catalog | 20 portal/auth-gated/skipped sources (NASA FIRMS, FSI India, MODIS MCD64A1, GlobFire, Global Fire Atlas, ESA Fire CCI, GWIS, EFFIS, CDS ERA5, ECMWF Fuel, ESA WorldCover, MODIS MCD12Q1, USGS LANDFIRE, Copernicus DEM, NASADEM, WorldPop, WDPCA, Bhuvan, Sen2Fire, Kaggle NDWS mirror) | Not registered in `fireline_catalog.db` (script never completed) |

---

## 5. Scripts Found

| File Path | Size (Bytes) | Role |
| :--- | ---: | :--- |
| [setup_and_download.py](file:///D:/fireline_datasets/scripts/setup_and_download.py) | 42,577 | Resumable HTTP downloader & SQLite catalog builder for `D:\fireline_datasets`. **Not** a data-cleaning or preprocessing script. |
| [eo4wildfires.py](file:///D:/fireline_datasets/metadata_only/eo4wildfires/eo4wildfires.py) | 10,289 | Upstream Hugging Face dataset loader script (downloaded as metadata only). |

**Preprocessing / cleaning scripts found:** **None.**
