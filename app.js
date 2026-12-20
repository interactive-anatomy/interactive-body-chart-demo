/* Demo page logic: create the charts and log click events. */
(function () {
  "use strict";

  // The free JavaScript package from humananatomyillustrations.com exposes the same API as
  // window.BodyChart. This demo uses the free WordPress.org front-end files, where it is window.IBCA.
  var BodyChart = window.BodyChart || window.IBCA;
  if (!BodyChart) {
    console.error("Interactive Body Chart: the chart script did not load.");
    return;
  }

  var mainChart = BodyChart.create("#body-chart", window.BODY_CHART_CONFIG);
  var femaleChart = BodyChart.create("#female-chart", window.FEMALE_CHART_CONFIG);
  window.demoCharts = { main: mainChart, female: femaleChart };

  var log = document.getElementById("click-log");
  document.addEventListener("ibca:click", function (event) {
    var d = event.detail || {};
    if (!log) { return; }
    var empty = log.querySelector(".empty");
    if (empty) { empty.remove(); }
    var li = document.createElement("li");
    var data = d.data || {};
    var name = data.label || d.key || "part";
    li.textContent = name + (d.view ? " (" + d.view + ")" : "");
    log.insertBefore(li, log.firstChild);
    while (log.children.length > 8) { log.removeChild(log.lastChild); }
  });
})();
