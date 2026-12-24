// 첫 화면이 그려지기 전에 밝기와 오르내림 색을 정한다 (깜빡임 방지)
(function () {
  var s = {};
  try { s = (JSON.parse(localStorage.getItem("coin-lounge-v1") || "{}") || {}).settings || {}; } catch (e) {}
  var d = document.documentElement.dataset;
  d.theme = s.theme === "light" || (s.theme !== "dark" && matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
  d.color = s.color === "global" ? "global" : "kr";
})();
