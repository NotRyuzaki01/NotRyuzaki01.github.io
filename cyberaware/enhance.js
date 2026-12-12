// CyberAware — "Exploited now" developer guidance layer.
// Adds plain-language, developer-focused patch steps and direct links
// (NVD + CISA KEV) to each actively-exploited vulnerability card.
(function () {
  var list = document.getElementById("kevList");
  if (!list) return;

  var style = document.createElement("style");
  style.textContent =
    ".kev .dev-steps{margin:12px 0 4px;padding:14px 16px;border:1px solid var(--line,#273544);" +
    "border-radius:10px;background:rgba(112,245,229,.05)}" +
    ".kev .dev-steps h4{margin:0 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--accent,#70f5e5)}" +
    ".kev .dev-steps ol{margin:0;padding-left:20px;color:var(--muted,#a5b4c6);font-size:14px;line-height:1.55}" +
    ".kev .dev-steps li{margin:4px 0}" +
    ".kev .dev-steps code{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;" +
    "background:rgba(255,255,255,.07);padding:1px 6px;border-radius:5px;color:var(--text,#f0f6fc)}" +
    ".kev .kev-links{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:12px;font-size:14px;font-weight:600}" +
    ".kev .kev-links a{color:var(--accent,#70f5e5);text-decoration:none}" +
    ".kev .kev-links a:hover{text-decoration:underline}";
  document.head.appendChild(style);

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function enhance(card) {
    if (card.dataset.enhanced) return;
    var mono = card.querySelector(".mono");
    var title = card.querySelector("h3");
    if (!mono || !title) return;
    var cve = mono.textContent.trim();
    if (!/^CVE-\d{4}-\d+$/.test(cve)) return;
    card.dataset.enhanced = "1";

    // "Vendor Product — Vulnerability Name" -> vendor + product
    var head = title.textContent.split("—")[0].trim();
    var product = head.replace(/^\S+\s+/, "") || head;

    var steps =
      '<div class="dev-steps"><h4>What to do (for developers)</h4><ol>' +
      "<li><b>Check if you run it.</b> Search your dependency lockfiles, Docker images, and servers for <code>" +
        esc(product) + "</code> — if it is not in your stack, you are not exposed.</li>" +
      "<li><b>Update to the patched version.</b> Open the NVD link below, follow the vendor advisory to the fixed release, bump the dependency or package, then redeploy and restart the service so the old code is actually gone.</li>" +
      "<li><b>No patch yet?</b> Disable the feature, remove the package, or take the service off the public internet until a fix ships. Do not leave a known-exploited flaw reachable.</li>" +
      "<li><b>Assume it may already have been probed.</b> If this was internet-facing before you patched, check access logs around the disclosure date and rotate any secrets, API keys, or sessions the service could reach.</li>" +
      "</ol></div>" +
      '<div class="kev-links">' +
      '<a href="https://nvd.nist.gov/vuln/detail/' + esc(cve) + '" target="_blank" rel="noopener">NVD details &amp; vendor advisory →</a>' +
      '<a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=' + esc(cve) +
        '" target="_blank" rel="noopener">CISA KEV entry →</a>' +
      "</div>";

    var tip = card.querySelector("details.tip");
    if (tip) {
      var summary = tip.querySelector("summary");
      if (summary) summary.textContent = "Official CISA required action";
      tip.insertAdjacentHTML("beforebegin", steps);
    } else {
      card.insertAdjacentHTML("beforeend", steps);
    }
  }

  function run() {
    list.querySelectorAll(".kev").forEach(enhance);
  }
  run();
  new MutationObserver(run).observe(list, { childList: true });
})();
