// "Save to ApplyTrack" bookmarklet. It runs in the user's own browser on the
// job page they have open, so it works on boards that block server-side
// imports (JobStreet sits behind a bot challenge). It only reads the page and
// opens /applications/new with what it found; nothing is saved until the user
// submits the form.
//
// Kept as plain ES5-ish source (no bundler output) because it is pasted into a
// javascript: URL. Read order: schema.org JobPosting JSON-LD, then the page's own
// labels (JobStreet's data-automation attributes), then the page title.

const SOURCE = `(function () {
  var p = new URLSearchParams();
  p.set("url", location.href);
  var og = document.querySelector('meta[property="og:title"]');
  p.set("title", ((og && og.content) || document.title || "").slice(0, 300));

  var job = null;
  var visit = function (n) {
    if (job || !n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(visit); return; }
    var t = n["@type"];
    if (t === "JobPosting" || (Array.isArray(t) && t.indexOf("JobPosting") > -1)) { job = n; return; }
    if (n["@graph"]) visit(n["@graph"]);
  };
  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
    try { visit(JSON.parse(s.textContent)); } catch (e) {}
  });
  if (job) {
    var org = job.hiringOrganization;
    p.set("ld", JSON.stringify({
      "@type": "JobPosting",
      title: job.title,
      hiringOrganization: typeof org === "string" ? org : org && { name: org.name },
      jobLocation: job.jobLocation,
      jobLocationType: job.jobLocationType,
      baseSalary: job.baseSalary
    }).slice(0, 3000));
  }

  var pick = function (selectors) {
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      var text = el && (el.innerText || el.textContent || "").trim();
      if (text) return text.slice(0, 200);
    }
    return "";
  };
  var fields = {
    role: ['[data-automation="job-detail-title"]', "h1"],
    company: ['[data-automation="advertiser-name"]'],
    location: ['[data-automation="job-detail-location"]'],
    salary: ['[data-automation="job-detail-salary"]']
  };
  for (var key in fields) { var value = pick(fields[key]); if (value) p.set(key, value); }

  window.open(__ORIGIN__ + "/applications/new?" + p.toString(), "_blank");
})();`;

/** The javascript: URL for the bookmark, pointing at this app's origin. */
export function bookmarkletHref(origin: string) {
  const code = SOURCE.replace("__ORIGIN__", JSON.stringify(origin))
    .replace(/\n\s*/g, " ")
    .replace(/\s{2,}/g, " ");
  return `javascript:${encodeURIComponent(code)}`;
}

/** Raw source, for tests that run it against a page. */
export const BOOKMARKLET_SOURCE = SOURCE;
