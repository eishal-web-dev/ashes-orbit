# Ashes Orbit 0.4

[Open the observation lab](https://eishal-web-dev.github.io/ashes-orbit/) · [Astropy archive](https://github.com/astropy/astropy-data/tree/gh-pages/tutorials/FITS-images) · [SkyBoT API](https://ssp.imcce.fr/webservices/skybot/api/conesearch/)

Ashes Space Research's independent browser tool for screening astronomical images. No NASA or IASC affiliation. Open dist/index.html locally or serve dist with a static HTTP server. No build or account required.

## Try three separate checks

1. **M13** downloads three blue exposures from 5 May 2013. Blink the sequence or run motion detection. These raw frames lack WCS. Bright residuals can be stars, noise or registration artifacts.
2. **Horsehead** downloads a single Digitized Sky Survey image from 22 December 1990. Click a pixel to populate RA and Dec. This image uses the approximate TAN header, omitting the detailed DSS plate distortion. The UTC estimate adds half the header's 65-minute exposure to DATE-OBS. A single image cannot establish motion.
3. **Try catalog example** fills independent test coordinates for 2013 PW139 on 31 May 2020 at 00:00 UTC. Press **Search SkyBoT**. A nearby prediction alone cannot confirm an identity. Compare predicted motion and positions over multiple exposures. A blank result cannot establish a discovery.

The public examples are retrieved directly from Astropy's data repository. Original survey rights and credits remain with the data providers. SkyBoT is provided by IMCCE / Paris Observatory. Archive and catalog services require internet access. Images remain in memory on your device. Only an explicit catalog search sends the query coordinates, epoch, radius and observatory code to SkyBoT. Export decisions before closing the tab. Session JSON includes original FITS headers, which may contain identifying information.

## Working with observations

Import ordered frames with equal dimensions. Supports PNG, JPEG, WebP and uncompressed 2D primary FITS (BITPIX 8, 16, 32, -32, -64, up to 16 megapixels each). Optional alignment searches integer offsets within six pixels. Positive local peaks above the reference-difference noise threshold are screened independently, up to 30 per frame. The optional shape filter only affects the analysis table.

Inspect a peak to populate the catalog form. Display pixels are zero-based with the origin at top left. Equatorial J2000/ICRS TAN in degrees with CD or PC plus CDELT is supported. No SIP, TPV or other distortion correction. Verify the UTC midpoint and observatory code before searching. For UTC headers the tool uses DATE-AVG or DATE-OBS plus half EXPTIME in seconds, falling back to MJD-OBS or a start time when available. Unspecified time scales are assumed UTC. Code 500 is geocentric. Parallax can be significant. The search returns up to 20 nearest asteroid predictions with a 120 arcsecond positional uncertainty filter. SkyBoT predictions are displayed separately from exported measurements.

Run the offline checks with Node.js using `node test.js`. Apache-2.0 license for code. See LICENSE.

## Motion tracks in 0.3

Run motion detection on the four-frame simulation to see six peaks form two three-position paths. With exactly three exposures the reference frame is also searched against the last, so all three can contribute. Longer sequences use the first image only as reference. Frame buttons inspect the original peaks. Rejection excludes a peak, recomputes all tracks and clears earlier endpoint comparisons. Export review before rerunning or leaving.

The linker subtracts translation offsets, fits constant velocity in display pixels and uses elapsed seconds when every timestamp increases. Otherwise it assumes equal frame spacing and reports pixels per frame. Seeds span 1–120 pixels in consecutive frames. Extension requires a detection within 2.5 pixels of the prediction. Tracks need three consecutive positions, at least 3 pixels total displacement and RMS residual at most 1.2 pixels. Longer tracks then smaller residuals take priority when detections overlap. Crossings, missing detections, curved paths, saturation and registration errors can cause misses or false tracks.

For time-ordered, coordinate-calibrated tracks, verify header times, observatory and radius before pressing Match endpoints. This sends the first and last sky positions and their header-derived times to SkyBoT, independently of manually edited RA/Dec/time fields. It lists shared predictions by number or name. It does not verify intermediate positions or establish identity. Session JSON and the text review include successful endpoint comparisons.

### Reproducible injection check

Download M13_blue_0001.fits through M13_blue_0003.fits from the Astropy archive linked above, then run `node check-m13.js /path/to/files`. The unmodified images yielded zero tracks at 5 sigma. In memory, the test added one simulated source at x = 200, 212, 223 and y = 200. It recovered one track at 1 pixel/second over 23 seconds. This is a controlled test on real backgrounds. End-to-end detection on images of confirmed asteroids remains unmeasured.

## Screening and calibration in 0.4

**Shape screening.** A logistic model scores 9×9 difference patches using concentration, ellipticity, asymmetry, negative flux and width. Run `node train.js` to regenerate the weights with 3,000 synthetic examples and evaluate on 1,000 more from the same generator. These simple simulated point sources, spikes, streaks and dipoles do not characterize real survey accuracy. Scores below 0.5 flag possible artifacts. Fast objects may trail. Inspect the original pixels before rejecting anything. Edge cases without scores stay visible. The optional filter only hides rows in the analysis table. Review decisions, tracking and exports retain all rows.

**Guided astrometry.** Load Horsehead, expand Refine sky coordinates and press Fit current frame. The bundled Gaia star list yielded 12 matches with 0.94 px in-sample RMS. For other frames, load a local CSV with numeric RA and Dec in degrees in columns one and two, up to 5,000 rows and 2 MB. Repeat per exposure. A close initial TAN header is necessary. The algorithm searches within six pixels, estimates centroids, fits an affine transformation in a tangent plane and clips residuals above two pixels. At least eight spread-out matches and RMS at most 1.2 px are required. This is not blind solving. Crowding, proper motion, saturation and distortion can bias the fit. Independently check against other stars before using coordinates. Restore header discards the fit. Neither action writes to the FITS file. Run `node check-horse.js /path/to/HorseHead.fits` for the archive check.

**Known-object benchmark.** Run `node benchmark.js`. The fixture contains 290 Gaia DR3 CCD measurements for numbered objects 1, 4, 7, 15 and 20. Grouping by object and transit gives 42 sequences with at least three samples and two shorter groups. The linker recovered 35 complete sequences and two partial sequences, missing five. Each sequence uses relative times, local small-angle coordinates at 0.03 arcsec per virtual pixel, zero registration offsets and no unrelated sources. Results depend on this scale, sampling and the existing pixel thresholds. This checks linking of measured positions only. It cannot establish detection precision, identification accuracy or sky survey completeness.

### Data attribution

This work has made use of data from the European Space Agency (ESA) mission [Gaia](https://www.cosmos.esa.int/gaia), processed by the Gaia Data Processing and Analysis Consortium (DPAC). Funding for the DPAC has been provided by national institutions, in particular the institutions participating in the Gaia Multilateral Agreement. See [Gaia DR3](https://doi.org/10.5270/esa-qa4lep3) and the [ESA Gaia Archive](https://gea.esac.esa.int/archive/). The Apache license applies to the software. The Gaia data retain their original attribution.

The fixture samples number_mp, epoch, ra, dec and transit_id from gaiadr3.sso_observation. The Horsehead list samples ra, dec and phot_g_mean_mag from gaiadr3.gaia_source within 0.16 degrees of (85.27497, −2.458265), with G below 14.5.
