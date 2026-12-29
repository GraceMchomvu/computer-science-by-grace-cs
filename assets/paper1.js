/* Inserts 9618 Paper 1 topical packs beside the matching topic.
   Reads paper1/topics.json. Links only to the protected reader. */
(function () {
  "use strict";

  var page = (location.pathname || "").split("/").pop().replace(/\.html$/, "");
  if (!page) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function docId(value) {
    return String(value || "").replace(/[^a-f0-9]/gi, "").slice(0, 12).toLowerCase();
  }

  function card(topic) {
    var questions = docId(topic.questionsDoc);
    var scheme = docId(topic.markSchemeDoc);
    if (!questions && !scheme) return "";
    var bits = (topic.syllabus || []).concat([
      topic.questionCount ? topic.questionCount + " questions" : "",
      topic.marks ? topic.marks + " marks" : "",
      topic.years || ""
    ]).filter(Boolean);
    var search = [
      "topical past paper questions",
      "mark scheme",
      "paper 1",
      topic.title,
      topic.topicNumber,
      (topic.syllabus || []).join(" "),
      topic.years
    ].join(" ").toLowerCase();
    var actions = "";
    if (questions) {
      actions += '<a class="btn btn-sm btn-view" href="reader.html?doc=' + questions + '">Topical past paper questions<span class="sr-only">: ' + esc(topic.title) + "</span></a>";
    }
    if (scheme) {
      actions += '<a class="btn btn-sm btn-ms" href="reader.html?doc=' + scheme + '">Mark scheme<span class="sr-only">: ' + esc(topic.title) + "</span></a>";
    }
    return ''
      + '<li class="card paper1-pack" id="pack-' + esc(topic.id || questions) + '" data-types="pastpaper" data-search="' + esc(search) + '">'
      + '<div class="card-top"><span class="badge b-pastpaper">Past-paper practice</span><span class="badge b-ms">Free mark scheme</span></div>'
      + "<h3>" + esc(topic.title) + "</h3>"
      + '<p class="meta">' + esc(bits.join(" · ")) + "</p>"
      + '<div class="card-foot"><span class="size">' + esc(topic.questionCount || "") + " questions · " + esc(topic.marks || "") + " marks</span>"
      + '<span class="card-actions">' + actions + "</span></div></li>";
  }

  fetch("paper1/topics.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("load"); return r.json(); })
    .then(function (data) {
      (data.topics || []).forEach(function (topic) {
        if ((topic.page || "") !== page) return;
        var section = document.getElementById(topic.section || "");
        if (!section) return;
        var list = section.querySelector("ul.cards");
        if (!list) {
          list = document.createElement("ul");
          list.className = "cards";
          section.appendChild(list);
        }
        var html = card(topic);
        if (!html) return;
        if ((topic.section || "") === "s-002" && list.querySelector(".card")) {
          list.insertAdjacentHTML("beforeend", html);
        } else {
          list.insertAdjacentHTML("afterbegin", html);
        }
      });
      document.dispatchEvent(new CustomEvent("cs:packs"));
    })
    .catch(function () {});
})();
