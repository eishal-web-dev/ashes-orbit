# Recovering 433 Eros in real telescope images

This is a development check on one asteroid on one night. The browser app is unchanged.

## Reproduce

Run from the repository root with Node, curl and a fresh temporary directory. Downloads total about 93 MB. No images are bundled.

```sh
set -eu
node tests/wide-motion.js
frames=$(mktemp -d)
node check-eros.js --urls > "$frames/urls"
while read -r url; do
  curl -fsSL "$url" -o "$frames/${url##*/}"
done < "$frames/urls"
node check-eros.js "$frames"
```

The runner checks all 22 upstream Git blob IDs and prints seven JSON records. It calculates exposure midpoints from DATE-BEG and DATE-END in UT after checking EXPTIME. This time adapter is local to the benchmark.

## Reference measurements

The [PDP observing data](https://github.com/lfinnerty/PDP-Asteroid-Orbits/tree/1959ce5a4c65f873f3865a531c345e4f605b4fce/pdp_asteroids/imagedata) contain calibrated Nickel images from September 2023. We used the approximate first-frame locations in the observing spreadsheet "Notes on data for PDP Team 8.xlsx". Starting at 2068, 2078, 2086, 2149 and 2154, the one-based FITS seeds are (510,496), (550,498), (561,498), (600,531) and (589,528). Use the 2068 seed for 2073 and the 2078 seed for 2083.

For each frame, smooth the raw FITS array with a Gaussian of sigma 1.5 pixels. Take the brightest local maximum in an 11 by 11 neighbourhood within 100 pixels of the seed, above the median plus four median absolute deviations. Convert its FITS position to display coordinates (X−1, 1024−Y). The runner stores these integer labels separately from detection. A nearby brighter star could bias this procedure. These image measurements are independent of the tracker but have no external ephemeris verification.

## Results

A match requires a track within two pixels of the label in every frame. The table reports matches after the geometry and source score filters in [the benchmark](MOTION_VALIDATION.md). Span is the displacement of the labelled peak after experimental star alignment, rounded to two decimals.

| Frame IDs | Current | Median residual | Wide alignment | Span in pixels |
| --- | --- | --- | --- | --- |
| 2068–2071 | Miss | Miss | Miss | 0.95 |
| 2078–2081 | Miss | Miss | Miss | 1.20 |
| 2086–2089 | Miss | Miss | Miss | 0.72 |
| 2149–2152 | Miss | Miss | Miss | 1.99 |
| 2154–2157 | Miss | Miss | Miss | 1.23 |
| 2068, 2073, 2078, 2083 | Miss | Miss | Match | 6.44 |
| 2149, 2152, 2154, 2157 | Miss | Miss | Insufficient stars | — |

All five consecutive sets had measured spans below the linker's three-pixel minimum. Two additional complete tracks in 2086–2089 failed subsequent filters. Only Eros was labelled, so unmatched tracks cannot establish a false-positive rate.

The last two sets were selected after examining the data and reuse frames. They are exploratory. In the successful set, estimated horizontal offsets reached 37 pixels, outside the current six-pixel search. The experimental scan uses up to 60 bright peaks per frame, a translation search of ±128 pixels per axis and at least five distinct agreeing pairs. It also changes candidate selection, so the improvement cannot be attributed to alignment alone. Blurring, rotation and sparse fields may defeat this method.

Two local runs produced identical JSON. Before considering deployment, test fixed settings on a different night with external astrometry and negative controls.
