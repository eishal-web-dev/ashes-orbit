# Ashes Orbit 0.2

[Open the observation lab](https://eishal-web-dev.github.io/ashes-orbit/) · [Astropy archive](https://github.com/astropy/astropy-data/tree/gh-pages/tutorials/FITS-images) · [SkyBoT API](https://ssp.imcce.fr/webservices/skybot/api/conesearch/)

Ashes Space Research's independent browser tool for screening astronomical images. No NASA or IASC affiliation. Open dist/index.html locally or serve dist with a static HTTP server. No build or account required.

## Try three separate checks

1. **M13** downloads three blue exposures from 5 May 2013. Blink the sequence or run motion detection. These raw frames lack WCS. Bright residuals can be stars, noise or registration artifacts.
2. **Horsehead** downloads a single Digitized Sky Survey image from 22 December 1990. Click a pixel to populate RA and Dec. This image uses the approximate TAN header, omitting the detailed DSS plate distortion. The UTC estimate adds half the header's 65-minute exposure to DATE-OBS. A single image cannot establish motion.
3. **Try catalog example** fills independent test coordinates for 2013 PW139 on 31 May 2020 at 00:00 UTC. Press **Search SkyBoT**. A nearby prediction alone cannot confirm an identity. Compare predicted motion and positions over multiple exposures. A blank result cannot establish a discovery.

The public examples are retrieved directly from Astropy's data repository. Original survey rights and credits remain with the data providers. SkyBoT is provided by IMCCE / Paris Observatory. Archive and catalog services require internet access. Images remain in memory on your device. Only an explicit catalog search sends the query coordinates, epoch, radius and observatory code to SkyBoT. Export decisions before closing the tab. Session JSON includes original FITS headers, which may contain identifying information.

## Working with observations

Import ordered frames with equal dimensions. Supports PNG, JPEG, WebP and uncompressed 2D primary FITS (BITPIX 8, 16, 32, -32, -64, up to 16 megapixels each). Optional alignment searches integer offsets within six pixels. Positive local peaks above the reference-difference noise threshold are screened independently, up to 30 per frame. There is no automatic track linking, plate solving or trained classifier.

Inspect a peak to populate the catalog form. Display pixels are zero-based with the origin at top left. Equatorial J2000/ICRS TAN in degrees with CD or PC plus CDELT is supported. No SIP, TPV or other distortion correction. Verify the UTC midpoint and observatory code before searching. For UTC headers the tool uses DATE-AVG or DATE-OBS plus half EXPTIME in seconds, falling back to MJD-OBS or a start time when available. Unspecified time scales are assumed UTC. Code 500 is geocentric. Parallax can be significant. The search returns up to 20 nearest asteroid predictions with a 120 arcsecond positional uncertainty filter. SkyBoT predictions are displayed separately from exported measurements.

Run the offline checks with Node.js using `node test.js`. Apache-2.0 license for code. See LICENSE.
