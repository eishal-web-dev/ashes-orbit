# Ashes Orbit 0.8

[Open the observation lab](https://eishal-web-dev.github.io/ashes-orbit/) · [Astropy archive](https://github.com/astropy/astropy-data/tree/gh-pages/tutorials/FITS-images) · [SkyBoT API](https://ssp.imcce.fr/webservices/skybot/api/conesearch/)

Ashes Space Research's independent browser tool for screening astronomical images. No NASA or IASC affiliation. Open dist/index.html locally or serve dist with a static HTTP server. No build or account required.

## Resume an observation in 0.8

Expand **Saved sessions** in the lab, name the observation and choose **Save a copy**. Each save creates a separate checkpoint. Resume from the same browser profile and site. This replaces the current workspace after confirmation. Delete removes the saved copy only.

Images, headers, fitted solutions, detection results, review decisions and viewer settings stay in browser storage. Live comparisons and submitter details are excluded. Repeat live checks after resuming. The bundled field can still use its reference snapshot. Keep original files separately. Browser storage has limits and can be cleared. Use a private device and a dedicated local server for sensitive observations because pages on the same origin share storage.

For the browser regression check, serve with `python -m http.server 8012 --directory dist` and run `python tests/session.py` with Python Playwright and its Chromium installed.

## Research dashboard in version 0.7

Load **Pan-STARRS · 4 exposures**, then run detection. The dashboard shows 8 of 70 peaks linked into two tracks, both with possible catalog matches, and zero tracks in the follow-up queue. Select a bar to display its frame. Counts update when review decisions or catalog checks change. A linked track can be real even if the shape or source model scores it poorly.

### Follow-up screening

For imported images, check the MPC station and radius and run Match all tracks. Only a completed, current comparison with no common prediction can enter the follow-up queue. A track needs at least four timed, calibrated positions, RMS at most 0.8 px and source scores at least 0.5 at every position. These are heuristic thresholds. Failed checks, missing calibration and unchecked tracks are labeled separately. Changes to station or radius require a matching comparison. A catalog miss can reflect poor timing, astrometry, gaps in predictions or artifacts. Verify independently and follow your campaign procedures. The software never submits a discovery.

### Experimental source model

Run `node train-survey.js /path/to/files` with the same four original images used by the telescope test below. This regenerates dist/survey-model.js. A logistic classifier uses core and surrounding brightness relative to local background in 13×13 raw patches. Training used 63 patches centered on peaks within 1.2″ of Gaia stars and 63 nearby background patches from the first three exposures. Repeated stars are present in training. Background controls are offset by 32 pixels and exclude nearby detected peaks.

The fourth exposure supplied eight different held-out stars and eight background controls. All 16 were classified correctly in this one field. The eight measured positions on the two known asteroid tracks also exceeded the threshold. These small checks do not measure asteroid detection accuracy or generalization to other instruments. Trails, saturation and faint sources can score poorly. The separate Shape column still uses the original synthetic residual classifier. No candidates are deleted by either model.

### Local MPC observation drafts

Open **Export MPC observations** in the dashboard. Choose a timed and calibrated track, verify the station in Known asteroid search, then verify detector mode and astrometric catalog. The demo has no exportable coordinates. The Pan-STARRS example uses F51, CCD and Gaia3 and is for practice only. For local observations, optionally enter the true submitter, measurer and telescope details to produce an observation block. This feature assumes a fixed ground station. It does not handle satellite, roving or occultation records.

The download uses ADES 2022 XML and session-local track identifiers. It never assigns an official designation from the catalog. Each file is one track. Check ID uniqueness, observation rights, instrument details, time scale, exposure midpoint, field calibration, centroids and required metadata independently. Precision displayed is numeric formatting. Example outputs were checked locally against the [general and submission schemas](https://github.com/IAU-ADES/ADES-Master/tree/f4158f96a049b83dfcf848fa33eaac4391db9460/xsd). Schema checks do not guarantee MPC acceptance. See [MPC submission guidance](https://docs.minorplanetcenter.net/mpc-ops-docs/observations/ades-format/) and [field codes](https://docs.minorplanetcenter.net/mpc-ops-docs/observations/valid-ades-values/).

## Review tools in 0.6

- **All-position matching.** An object must appear inside the specified radius at every exposure. Candidates are joined by number or, if unnumbered, name, then sorted by RMS angular separation. Several candidates may qualify. A positional match is preliminary. No match cannot establish a discovery.
- **Reference test.** The SkyBoT snapshot in `dist/match.js` uses the [IMCCE cone search](https://ssp.imcce.fr/webservices/skybot/api/conesearch/) with F51, 490″ radius at RA 71.5108°, Dec 19.5794°, asteroid filter 100 and uncertainty filter 120″ at each 2020-11-19 UTC midpoint. It is applied only for the built-in Pan-STARRS data where the query cones fit inside the cached field. T01 matches (64254) 2001 TX168 at 0.46″ RMS. T02 matches (351338) 2004 XR163 at 0.28″ RMS. These are residuals against the saved predictions. Live results may vary.
- **Review order.** Scores out of 100 combine 45 points times the fraction of frames covered, 40 times max(0, 1 − RMS in pixels / 1.2), and 15 for increasing UTC estimates. This heuristic prioritizes coherent paths for inspection. It is independent of catalog identity and does not estimate discovery probability.
- **Sky map.** Select a track to fit it to the view. Choose a point or frame button to read RA, Dec and UTC, then inspect the image. The local east-left projection uses wrapped RA differences scaled by cosine of the reference declination. Only calibrated tracks appear. Use for small fields away from the poles.
- **Observation report.** Download standalone HTML from Motion tracks or Research reports. Open it locally and print or save as PDF. It includes settings, frame provenance, calibration, observations, candidate comparisons and unlinked peaks. No report is submitted.


## Follow two known asteroids in version 0.6

Select **Pan-STARRS · 4 exposures** in the observation lab. The app downloads 47 MB of [Pan-STARRS 1 FITS exposures hosted by heyJatin/Astro.py](https://github.com/heyJatin/Astro.py/tree/main/demo_fits) from 19 November 2020. The original files stay with the host. The first load and analysis can take several seconds on a desktop.

1. Wait for all four frames to match Gaia stars. Choose **Run motion detection** with the preset 5 sigma threshold, registration and stationary-star suppression.
2. Under **Motion tracks**, inspect T01 and T02. The app automatically compares all measured positions to a saved SkyBoT field for the four exposures. Check UTC and F51 before requesting a live update.
3. Scroll to **Orbit explorer**. Move the time and tilt sliders to explore 64254 (2001 TX168) and five other objects. The fixed JPL elements are independent of the measured tracks.

### Repeat the telescope image test

Download the four o9172g*.fits files from the linked directory with their original names. Run `node check-survey.js /path/to/files`. This deliberately removes all headers during coordinate solving. It keeps the observation times for tracking. The four fits used 32, 28, 39 and 38 reference stars with 0.46–0.65 pixel in-sample RMS. The test recovered two four-position paths. One path agreed within 0.54 and 0.36 arcseconds of the first and last [SkyBoT](https://ssp.imcce.fr/webservices/skybot/api/conesearch/) predictions for 64254 at F51 on 2020-11-19 at 12:46:17.390 and 13:40:50.588 UTC. The test stores those two predictions and checks a two-arcsecond tolerance offline. Catalog predictions can change. A single field cannot establish overall sensitivity or a false-positive rate.

- **Four-frame screening** finds local maxima after a 5×5 box average. Its threshold uses the smoothed background and half the 16th–84th percentile spread. A peak is suppressed if at least two other registered images are bright at a common pixel within a three-pixel neighborhood. At most 30 peaks per frame survive. Slow objects, crowded regions, changes in seeing and image shifts beyond six pixels can cause errors. The displayed difference image and shape score still use pairwise subtraction.
- **Solve from patterns** matches triangle side ratios in the brightest 55 image peaks against up to 60 field stars and checks both image parities before fitting a TAN projection. No WCS or initial pixel scale is needed. A reference catalog covering the same small field is required. There is no all-sky index. Use a CSV sorted by increasing magnitude with RA and Dec in degrees in the first two columns. The built-in survey field uses 100 Gaia DR3 stars from a 0.13° cone at (71.5108°, 19.5794°). The solver is designed for similar scales on both axes. Verify the fit independently.
- **Orbit explorer** uses [JPL SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) full-precision elements at their supplied epochs, advances mean anomaly with mean motion and solves Kepler’s equation. The view is heliocentric and uses the ecliptic plane. Dashed rings show distance in astronomical units. No perturbations, light-time or observer projection are included. Dates are approximate model dates. Use an ephemeris for pointing.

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

Run motion detection on the four-frame simulation to see six peaks form two three-position paths. With exactly three exposures the reference frame is also searched against the last, so all three can contribute. In standard mode longer sequences use the first image only as reference. Frame buttons inspect the original peaks. Rejection excludes a peak, recomputes all tracks and clears earlier live comparisons. Export review before rerunning or leaving.

The linker subtracts translation offsets, fits constant velocity in display pixels and uses elapsed seconds when every timestamp increases. Otherwise it assumes equal frame spacing and reports pixels per frame. Seeds span 1–120 pixels in consecutive frames. Extension requires a detection within 2.5 pixels of the prediction. Tracks need three consecutive positions, at least 3 pixels total displacement and RMS residual at most 1.2 pixels. Longer tracks then smaller residuals take priority when detections overlap. Crossings, missing detections, curved paths, saturation and registration errors can cause misses or false tracks.

For calibrated tracks with increasing timestamps, check the header times, observatory and radius before using **Match live** for one track or **Match all tracks** for the eligible set. Each request sends one measured sky position, header-derived time, observatory and radius to SkyBoT. Editing the manual search coordinates or time does not change track measurements. Stop cancels pending requests. Failed checks retain prior results with their original source label. Rebuilding tracks clears live comparisons.

### Reproducible injection check

Download M13_blue_0001.fits through M13_blue_0003.fits from the Astropy archive linked above, then run `node check-m13.js /path/to/files`. The unmodified images yielded zero tracks at 5 sigma. In memory, the test added one simulated source at x = 200, 212, 223 and y = 200. It recovered one track at 1 pixel/second over 23 seconds. This is a controlled test on real backgrounds. End-to-end detection on images of confirmed asteroids remains unmeasured.

## Screening and calibration in 0.4

**Shape screening.** A logistic model scores 9×9 difference patches using concentration, ellipticity, asymmetry, negative flux and width. Run `node train.js` to regenerate the weights with 3,000 synthetic examples and evaluate on 1,000 more from the same generator. These simple simulated point sources, spikes, streaks and dipoles do not characterize real survey accuracy. Scores below 0.5 flag possible artifacts. Fast objects may trail. Inspect the original pixels before rejecting anything. Edge cases without scores stay visible. The optional filter only hides rows in the analysis table. Review decisions, tracking and exports retain all rows.

**Guided astrometry.** Load Horsehead, expand Refine sky coordinates and press Fit current frame. The bundled Gaia star list yielded 12 matches with 0.94 px in-sample RMS. For other frames, load a local CSV with numeric RA and Dec in degrees in columns one and two, up to 5,000 rows and 2 MB. Repeat per exposure. A close initial TAN header is necessary. The algorithm searches within six pixels, estimates centroids, fits an affine transformation in a tangent plane and clips residuals above two pixels. At least eight spread-out matches and RMS at most 1.2 px are required. This is not blind solving. Crowding, proper motion, saturation and distortion can bias the fit. Independently check against other stars before using coordinates. Restore header discards the fit. Neither action writes to the FITS file. Run `node check-horse.js /path/to/HorseHead.fits` for the archive check.

**Known-object benchmark.** Run `node benchmark.js`. The fixture contains 290 Gaia DR3 CCD measurements for numbered objects 1, 4, 7, 15 and 20. Grouping by object and transit gives 42 sequences with at least three samples and two shorter groups. The linker recovered 35 complete sequences and two partial sequences, missing five. Each sequence uses relative times, local small-angle coordinates at 0.03 arcsec per virtual pixel, zero registration offsets and no unrelated sources. Results depend on this scale, sampling and the existing pixel thresholds. This checks linking of measured positions only. It cannot establish detection precision, identification accuracy or sky survey completeness.

### Data attribution

This work has made use of data from the European Space Agency (ESA) mission [Gaia](https://www.cosmos.esa.int/gaia), processed by the Gaia Data Processing and Analysis Consortium (DPAC). Funding for the DPAC has been provided by national institutions, in particular the institutions participating in the Gaia Multilateral Agreement. See [Gaia DR3](https://doi.org/10.5270/esa-qa4lep3) and the [ESA Gaia Archive](https://gea.esac.esa.int/archive/). The Apache license applies to the software. The Gaia data retain their original attribution.

The fixture samples number_mp, epoch, ra, dec and transit_id from gaiadr3.sso_observation. The Horsehead list samples ra, dec and phot_g_mean_mag from gaiadr3.gaia_source within 0.16 degrees of (85.27497, −2.458265), with G below 14.5.
