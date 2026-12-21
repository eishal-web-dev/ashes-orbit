# How many moving sources make it through all four frames?

Run from the repository root on Node 18+ without installing packages.

```sh
node tests/validate-motion.js
node validate-motion.js > comparison.json
node validate-motion.js --development > development.json
node validate-motion.js /path/to/observations.json > field-results.json
```

The first command creates temporary simulated FITS files. The second compares the
0.7 stationary-star suppression mode with an experimental method on the same
synthetic sequences. The last command takes local images, with a manifest like
the example below. No command submits observations or changes model weights.

## Synthetic comparison

With Node 24.24.0, seeds 201–220, the current scanner recovered 7 of 180 injected
tracks (3.9%) and the experimental scanner recovered 101 (56.1%). Applying
the existing RMS and source-score thresholds retained 4 and 62 respectively.
This is a stress test of the pixel pipeline, **not a telescope accuracy estimate**.

Each row has 20 injected tracks. The numbers are counts of complete recoveries.

| Speed, px/frame | Peak above background, raw noise units | Current | Experimental | Experimental after scoring |
|---:|---:|---:|---:|---:|
| 2 | 3 | 0 | 0 | 0 |
| 2 | 7 | 0 | 11 | 0 |
| 2 | 15 | 0 | 18 | 16 |
| 6 | 3 | 0 | 1 | 0 |
| 6 | 7 | 1 | 16 | 2 |
| 6 | 15 | 2 | 19 | 18 |
| 14 | 3 | 0 | 0 | 0 |
| 14 | 7 | 2 | 16 | 7 |
| 14 | 15 | 2 | 20 | 19 |

Neither method returned an unmatched four-position track in this run, including
20 negative controls. Partial tracks are separate (14 current, 19 experimental).
Candidate load increased from 1,966 to 3,420 peaks. With only 20 distinct
backgrounds and few accidental alignments, precision here says little about
false positives on real fields. The faintest group remains a major limitation.
Retain low-scoring candidates for review.

### Protocol

- Seeds 101–120 are for development. The comparison uses a separate fixed set.
  Per seed, repeat a 112×112 field with 22 stars, independent Gaussian pixel
  noise per exposure, four transient spots per frame and integer pointing offsets.
  The injected source has a Gaussian width of 1.3 px and moves linearly. Repeat
  nine speed/brightness pairs plus a control without the moving source. Trials
  sharing a seed are paired, not independent observations. There is no realistic
  seeing variation, trailing, instrument defect model or photon counting noise.
- The current scan vetoes peaks near persistent bright pixels. This can suppress
  slow sources and objects crossing stars. The experimental scan aligns the four
  frames, subtracts the median of the other three at each pixel and finds peaks
  on the residual image. Both use the existing smoothing, a 5-sigma threshold on
  their respective maps, a 30-peak cap per frame and the same motion linker.
- Match all four positions within 2 px each in original display coordinates.
  Maximum-cardinality one-to-one assignment avoids duplicate credit. Each
  method reports complete tracks, then the subset with RMS ≤0.8 px, then
  those also scoring ≥0.5 on every original image patch. These checks omit
  catalog matching and sky calibration. They are not discovery criteria.
- Recall = matched / labelled. Precision = matched / complete predictions
  only on exhaustive simulations. Undefined fractions are null. Per-sequence
  counts accompany the aggregate results.

## Testing an independent field

Use four chronological single-image primary FITS files with valid UTC timestamps,
matching dimensions, similar backgrounds and translations within ±6 pixels.
Prepare labels from independently verified positions before viewing the output.
Use original, unregistered **zero-based display pixels from the top left**.
Convert one-based FITS coordinates as x = X − 1 and y = height − Y.

Example structure only, with fictional filenames and coordinates:

```json
{
  "provenance": "Replace with archive, exposure IDs, label source and calibration details",
  "sequences": [{
    "files": ["a.fits", "b.fits", "c.fits", "d.fits"],
    "labels": [{"id": "example", "xy": [[30,40],[36,41],[42,42],[48,43]]}]
  }]
}
```

Paths are relative to the manifest. An empty labels array means no reference
tracks were supplied for that sequence. Local unmatched tracks may be unlabelled
objects, so precision stays null. Identical decoded pixels within the manifest
and known development filenames are rejected. Pixel hashes are for auditing
repeat runs on the same platform. Renaming a training file, reprocessing it or
using an overlapping field can bypass the filename check. Verify provenance,
sky region and observing nights manually. Exclude the original o9172g Pan-STARRS
sequence and any frames used to tune settings. Report all preselected fields,
including misses, and reserve new fields for any subsequent tuning cycle.
