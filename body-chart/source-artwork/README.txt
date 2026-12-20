Interactive Body Chart 3.3.7 - source of the generated files
=========================================================

Everything in this plugin is shipped as readable source code, except the generated files listed below,
which are rebuilt from the files in this folder (the .pot file with WP-CLI). Nothing is minified,
bundled or transpiled: the PHP, JavaScript and CSS files (assets/js/viewer.js, editor.js, block.js,
assets/css/*.css, includes/*.php, block/block.json) are the original code and can be edited directly.
WordPress never loads this folder.

Generated files
---------------
assets/js/artwork.js
    The artwork library: each layer's id, name, viewBox, image file, clickable parts (SVG paths) and
    paint order, plus a tiny blurred placeholder per layer (image.lqip, a data:image/webp;base64 URI)
    that shows while the full image loads.
    Source: artwork-library.json (readable JSON, full-precision paths) and lqip/*.webp.

includes/artwork-index.php
    The layer and part ids with their names, used to validate saved charts on the server.
    Source: artwork-library.json.

languages/interactive-body-chart-anatomy.pot
    The translation template, made with WP-CLI from the plugin's PHP and JavaScript:
    wp i18n make-pot . languages/interactive-body-chart-anatomy.pot --slug=interactive-body-chart-anatomy --domain=interactive-body-chart-anatomy

Files in this folder
--------------------
artwork-library.json  the layers and parts (the source of both generated files)
lqip/*.webp           the blurred placeholders, one per layer (32 pixels wide, about 1 KB each)
build-artwork.js      the build script (Node.js 18 or newer, standard library only, no npm packages)

Rebuild (from the plugin folder)
--------------------------------
node source/build-artwork.js            writes assets/js/artwork.js and includes/artwork-index.php
node source/build-artwork.js --check    confirms the shipped files equal a rebuild, byte for byte

What the script does: it keeps id, label, viewBox, image, parts and paint for each layer, rounds the
numbers in each SVG path to one decimal place, inlines lqip/<image>.webp as image.lqip, and writes the
library as one line of compact JSON (window.IBCA_ARTWORK = {...};) after a header comment.

The placeholders
----------------
The placeholder files in lqip/ are part of the source: build-artwork.js embeds them as they are. To
remake one, start from the layer image the plugin ships (assets/artwork/<layer>.webp):

1. Open assets/artwork/<layer>.webp and convert it to RGBA.
2. Resize it once, with a Lanczos filter, to 32 pixels wide. The height keeps the aspect ratio:
   round(original height x 32 / original width), which gives 55 pixels for both layers here.
3. Save it as lqip/<layer>.webp in the lossy WebP format with quality 60, alpha quality 70 and
   compression method 6.

For example, with Python and Pillow (pip install Pillow):

    from PIL import Image
    im = Image.open('assets/artwork/male-front.webp').convert('RGBA')
    im = im.resize((32, round(im.height * 32 / im.width)), Image.LANCZOS)
    im.save('source/lqip/male-front.webp', 'WEBP', quality=60, alpha_quality=70, method=6)

With Pillow 13 and libwebp 1.6 the result is byte for byte the included file; other versions can encode
a few bytes differently, which changes only the placeholder data in artwork.js.

The images in assets/artwork/ (the layers, the "Lighter images" copies in light/ and the layer icons in
icons/) are the artwork itself, not compiled code.
