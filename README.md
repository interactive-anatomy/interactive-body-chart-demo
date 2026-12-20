# Interactive Body Chart - JavaScript demo

A live, editable demo of [Interactive Body Chart](https://www.humananatomyillustrations.com/): a clickable human anatomy chart built with pure Vanilla JavaScript. No libraries, no build step.

**Live demo (GitHub Pages):** [https://interactive-anatomy.github.io/interactive-body-chart-demo/](https://interactive-anatomy.github.io/interactive-body-chart-demo/)

**Live example on CodePen:** [https://codepen.io/interactive-anatomy/pen/ZYKdMmL](https://codepen.io/interactive-anatomy/pen/ZYKdMmL)

- Product site and free download: https://www.humananatomyillustrations.com/
- WordPress plugin (free, WordPress.org): https://wordpress.org/plugins/interactive-body-chart-anatomy/
- JavaScript documentation: https://www.humananatomyillustrations.com/docs/javascript.html

## What the demo shows

- A chart with the Male Front and Female Front layers and a layer switcher.
- A second, independent chart on the same page (Female Front only).
- One-line plain-text tooltips on hover or tap, custom part colors, and links that open on click.
- A small click log that listens to the `ibca:click` event.

## Files

```
index.html        demo page
style.css         page styles (the chart has its own stylesheet)
config.js         chart settings: layers, parts, tooltips, links, colors
app.js            creates the charts and logs click events
body-chart/       front-end files of the free plugin (GPLv2 or later)
  assets/css/body-chart.css
  assets/js/body-chart-artwork.js
  assets/js/body-chart.js
  assets/artwork/  illustrations and layer icons
LICENSE           GPLv2
```

## Run it

Open `index.html` in a browser, or serve the folder with any static server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Add a chart to your own page

```html
<link rel="stylesheet" href="body-chart/assets/css/body-chart.css">

<div id="body-chart"></div>

<script src="body-chart/assets/js/body-chart-artwork.js"></script>
<script src="body-chart/assets/js/body-chart.js"></script>
<script src="config.js"></script>
<script>
  IBCA.create('#body-chart', window.BODY_CHART_CONFIG);
</script>
```

The chart finds its illustrations next to its own script (`assets/artwork/`), so the same files also work when loaded from a CDN such as jsDelivr.

The files in `body-chart/` are the front-end files of the free WordPress.org plugin, used here without WordPress. They expose the chart API as `window.IBCA`. The free Vanilla JS package from humananatomyillustrations.com uses the same API under the name `window.BodyChart`.

### Part settings

Parts use the key `"layer/part-id"`, for example `"male-front/head"`.

| Key | Meaning |
| --- | --- |
| `tooltip` | One line of plain text. `""` hides the tooltip. Leave it out to show the part name in capitals. |
| `action` | `"none"` or `"link"` |
| `url`, `newTab` | Link address and whether it opens in a new tab |
| `fill`, `fillOpacity`, `hover`, `active`, `stroke` | Colors for this part |

Male Front part ids: head, eye-r, eye-l, nose, mouth, ear-r, ear-l, neck, chest, abdomen, pelvis, shoulder-r, shoulder-l, arm-r, arm-l, elbow-r, elbow-l, forearm-r, forearm-l, wrist-r, wrist-l, hand-r, hand-l, thigh-r, thigh-l, knee-r, knee-l, leg-r, leg-l, ankle-r, ankle-l, foot-r, foot-l. Female Front adds breasts. (`-r` and `-l` are the person's right and left.)

### Events

```js
document.addEventListener('ibca:click', function (event) {
  console.log(event.detail.key, event.detail.view);
});
```

## Free vs Pro

| Feature | Free | Pro |
| --- | --- | --- |
| Layers | 2 layers: Male Front, Female Front | 8 layers: Male Front/Back, Female Front/Back, Internal Organs, Muscular Front/Back, Skeleton |
| Tooltips | One-line plain text | Rich HTML tooltips |
| Links | Yes | Yes |
| Popups (modal windows) | No | Yes (Pro only) |
| Clickable pins | No | Yes |
| Regions | No | Yes |
| Zoom and pan | No | Yes |
| Several charts on one page | Yes | Yes |
| Price | Free | One-time $69 Regular / $199 Commercial |

Pro is available at https://www.humananatomyillustrations.com/.

## Use it in WordPress

Install the free plugin from [WordPress.org](https://wordpress.org/plugins/interactive-body-chart-anatomy/), build charts in its dashboard with a live preview, and place them with a shortcode or the Body Chart block.

## License

The chart files in `body-chart/` are licensed under GPLv2 or later, the same license as the free plugin on WordPress.org. See [LICENSE](LICENSE) and [body-chart/NOTICE.txt](body-chart/NOTICE.txt).
