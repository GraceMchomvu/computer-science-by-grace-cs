/* Renders the 9618 Paper 1 topical packs from paper1/topics.json. */
(function () {
  "use strict";

  var list = document.getElementById("paper1-list");
  var summary = document.getElementById("paper1-summary");
  if (!list) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fileName(path) {
    return String(path || "").split("/").pop() || "file.pdf";
  }

  function render(data) {
    var topics = (data && data.topics) || [];
    if (!topics.length) {
      list.innerHTML = '<p class="empty">No topic packs yet.</p>';
      if (summary) summary.textContent = "No topic packs yet.";
      return;
    }
    var questions = 0;
    var marks = 0;
    topics.forEach(function (t) {
      questions += Number(t.questionCount) || 0;
      marks += Number(t.marks) || 0;
    });
    if (summary) {
      summary.textContent = topics.length + (topics.length === 1 ? " topic pack" : " topic packs")
        + " · " + questions + " questions · " + marks + " marks";
    }
    list.innerHTML = topics.map(function (t) {
      var points = (t.syllabus || []).map(function (s) {
        return "<li>" + esc(s) + "</li>";
      }).join("");
      var qCount = Number(t.questionCount) || 0;
      var markCount = Number(t.marks) || 0;
      return ''
        + '<article class="paper1-card" id="' + esc(t.id || "") + '">'
        + '<div class="paper1-kicker"><span class="pill" style="--acc:var(--amber)">Topic ' + esc(t.topicNumber) + '</span>'
        + '<span class="pill" style="--acc:var(--peri)">Free mark scheme</span></div>'
        + "<h2>" + esc(t.title) + "</h2>"
        + '<p class="paper1-desc">' + esc(t.description) + "</p>"
        + (points ? '<ul class="paper1-syllabus">' + points + "</ul>" : "")
        + '<p class="paper1-facts"><span>' + esc(qCount) + " questions</span><span>" + esc(markCount) + " marks</span><span>" + esc(t.years) + "</span></p>"
        + '<div class="paper1-actions">'
        + '<a class="btn btn-view" href="' + esc(t.questions) + '" download="' + esc(fileName(t.questions)) + '">Download questions</a>'
        + '<a class="btn btn-ms" href="' + esc(t.markScheme) + '" download="' + esc(fileName(t.markScheme)) + '">Download mark scheme</a>'
        + "</div></article>";
    }).join("");
  }

  fetch("paper1/topics.json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("load");
      return r.json();
    })
    .then(render)
    .catch(function () {
      list.innerHTML = '<p class="empty">The topic list could not be loaded. Refresh the page.</p>';
    });
})();
