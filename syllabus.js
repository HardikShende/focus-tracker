// ==========================================================================
// Cadence — Syllabus Tracker UI Module (classic script, zero build step)
// Renders topic-level syllabus grouped by subject with add, status, reorder,
// and hide/unhide controls using safe DOM creation (never innerHTML).
// ==========================================================================
(function (root, factory) {
  let core = root && root.DFTCore ? root.DFTCore : null;
  if (!core && typeof require === "function") {
    core = require("./core.js");
  }
  const api = factory(core);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DFTSyllabus = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (DFTCore) {
  "use strict";

  const uiState = {
    showHidden: false,
    selectedSubject: "",
    feedbackText: "",
    feedbackType: "",
    draftName: "",
  };

  function getOrderedSubjects(labels, topics) {
    const ordered = [];
    const seen = Object.create(null);

    const addIfMissing = function (raw) {
      if (typeof raw !== "string") {
        return;
      }
      const trimmed = raw.trim();
      if (trimmed.length === 0) {
        return;
      }
      const key = trimmed.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        ordered.push(trimmed);
      }
    };

    const labelList = Array.isArray(labels) ? labels : [];
    for (let i = 0; i < labelList.length; i += 1) {
      addIfMissing(labelList[i]);
    }
    const topicList = Array.isArray(topics) ? topics : [];
    for (let i = 0; i < topicList.length; i += 1) {
      if (topicList[i]) {
        addIfMissing(topicList[i].subject);
      }
    }
    if (ordered.length === 0) {
      ordered.push("General");
    }
    return ordered;
  }

  function sortTopicsByOrder(topics) {
    return topics.slice().sort(function (a, b) {
      if (a.order !== b.order) {
        return a.order - b.order;
      }
      if (a.createdAt !== b.createdAt) {
        return a.createdAt - b.createdAt;
      }
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function findNextDueRevisionForTopic(topic, revisionQueue) {
    if (!topic || !Array.isArray(revisionQueue) || revisionQueue.length === 0) {
      return null;
    }
    const subjectKey = topic.subject.trim().toLowerCase();
    const nameKey = topic.name.trim().toLowerCase();
    let earliest = null;
    for (let i = 0; i < revisionQueue.length; i += 1) {
      const item = revisionQueue[i];
      if (!item || item.completedAt !== null || typeof item.dueDate !== "string") {
        continue;
      }
      if (String(item.subject || "").trim().toLowerCase() !== subjectKey) {
        continue;
      }
      const itemTopic = String(item.topic || "").trim().toLowerCase();
      if (
        itemTopic.length === 0 ||
        (itemTopic !== nameKey && itemTopic.indexOf(nameKey) === -1)
      ) {
        continue;
      }
      if (!earliest || item.dueDate < earliest.dueDate) {
        earliest = item;
      }
    }
    return earliest;
  }

  function createSubjectDot(subjectName, getSubjectInk) {
    const dot = document.createElement("span");
    dot.className = "subject-dot";
    dot.setAttribute("aria-hidden", "true");
    const ink =
      typeof getSubjectInk === "function"
        ? getSubjectInk(subjectName)
        : DFTCore.getSubjectInk(subjectName);
    if (ink && ink.id) {
      dot.setAttribute("data-ink", ink.id);
    }
    return dot;
  }

  function formatShortDueDate(dateString) {
    if (!DFTCore || typeof DFTCore.formatReadableDate !== "function") {
      return dateString;
    }
    const readable = DFTCore.formatReadableDate(dateString);
    return readable || dateString;
  }

  function render(container, ctx) {
    if (!container || !ctx) {
      return;
    }
    const labels = Array.isArray(ctx.labels) ? ctx.labels : [];
    const topics = Array.isArray(ctx.topics) ? ctx.topics : [];
    const revisionQueue = Array.isArray(ctx.revisionQueue) ? ctx.revisionQueue : [];
    const subjects = getOrderedSubjects(labels, topics);

    if (!uiState.selectedSubject || subjects.indexOf(uiState.selectedSubject) === -1) {
      uiState.selectedSubject = subjects[0];
    }

    const stats = DFTCore.getSyllabusCoverageStats(topics);
    if (stats.hiddenCount === 0 && uiState.showHidden) {
      uiState.showHidden = false;
    }

    container.textContent = "";

    // Header
    const header = document.createElement("header");
    header.className = "view-header syllabus-view-header";

    const titleBlock = document.createElement("div");
    titleBlock.className = "syllabus-title-block";

    const titleCluster = document.createElement("div");
    titleCluster.className = "syllabus-title-cluster";

    const heading = document.createElement("h1");
    heading.id = "syllabus-heading";
    heading.className = "view-title";
    heading.textContent = "Syllabus";
    titleCluster.appendChild(heading);

    const summary = document.createElement("span");
    summary.id = "syllabus-coverage-summary";
    summary.className = "syllabus-summary tabular-nums";
    summary.textContent =
      stats.covered +
      stats.proficient +
      " / " +
      stats.total +
      " covered · " +
      stats.percentCovered +
      "%";
    titleCluster.appendChild(summary);
    titleBlock.appendChild(titleCluster);

    if (ctx.activePack && typeof ctx.activePack === "object") {
      const packMeta = document.createElement("p");
      packMeta.id = "syllabus-pack-meta";
      packMeta.className = "syllabus-pack-meta tabular-nums";
      const parts = [];
      if (ctx.activePack.shortName) {
        parts.push(ctx.activePack.shortName);
      }
      if (ctx.activePack.pattern) {
        parts.push(ctx.activePack.pattern);
      }
      if (ctx.activePack.typicalMonth) {
        parts.push("Typical: " + ctx.activePack.typicalMonth);
      }
      packMeta.textContent = parts.join(" · ");
      titleBlock.appendChild(packMeta);
    }

    header.appendChild(titleBlock);

    const headerActions = document.createElement("div");
    headerActions.className = "syllabus-header-actions";

    if (typeof ctx.onOpenExamPacks === "function") {
      const packsBtn = document.createElement("button");
      packsBtn.type = "button";
      packsBtn.id = "syllabus-exam-packs-btn";
      packsBtn.className = "btn btn-secondary btn-compact";
      packsBtn.textContent = "Exam packs";
      packsBtn.addEventListener("click", function () {
        ctx.onOpenExamPacks();
      });
      headerActions.appendChild(packsBtn);
    }

    if (stats.hiddenCount > 0) {
      const hiddenToggle = document.createElement("button");
      hiddenToggle.type = "button";
      hiddenToggle.id = "syllabus-show-hidden-btn";
      hiddenToggle.className = "btn btn-secondary btn-compact syllabus-hidden-toggle";
      hiddenToggle.setAttribute("aria-pressed", uiState.showHidden ? "true" : "false");
      hiddenToggle.textContent = uiState.showHidden
        ? "Hide hidden (" + stats.hiddenCount + ")"
        : "Show hidden (" + stats.hiddenCount + ")";
      hiddenToggle.addEventListener("click", function () {
        uiState.showHidden = !uiState.showHidden;
        render(container, ctx);
      });
      headerActions.appendChild(hiddenToggle);
    }

    header.appendChild(headerActions);
    container.appendChild(header);

    // Inline Add Topic Form
    const addPanel = document.createElement("section");
    addPanel.className = "panel syllabus-add-panel";
    addPanel.setAttribute("aria-label", "Add syllabus topic");

    const form = document.createElement("form");
    form.id = "syllabus-add-form";
    form.className = "syllabus-add-form";
    form.setAttribute("novalidate", "");

    const subjectLabel = document.createElement("label");
    subjectLabel.className = "visually-hidden";
    subjectLabel.setAttribute("for", "syllabus-subject-select");
    subjectLabel.textContent = "Subject";

    const subjectSelect = document.createElement("select");
    subjectSelect.id = "syllabus-subject-select";
    subjectSelect.className = "text-input syllabus-subject-select";
    subjectSelect.setAttribute("aria-label", "Topic subject");
    for (let i = 0; i < subjects.length; i += 1) {
      const option = document.createElement("option");
      option.value = subjects[i];
      option.textContent = subjects[i];
      if (subjects[i] === uiState.selectedSubject) {
        option.selected = true;
      }
      subjectSelect.appendChild(option);
    }
    subjectSelect.addEventListener("change", function () {
      uiState.selectedSubject = subjectSelect.value;
    });

    const inputLabel = document.createElement("label");
    inputLabel.className = "visually-hidden";
    inputLabel.setAttribute("for", "syllabus-topic-input");
    inputLabel.textContent = "Topic name";

    const topicInput = document.createElement("input");
    topicInput.type = "text";
    topicInput.id = "syllabus-topic-input";
    topicInput.className = "text-input syllabus-topic-input";
    topicInput.placeholder = "Add topic";
    topicInput.maxLength = DFTCore.LIMITS.MAX_TOPIC_NAME_LENGTH;
    topicInput.setAttribute("autocomplete", "off");
    topicInput.value = uiState.draftName;
    topicInput.addEventListener("input", function () {
      uiState.draftName = topicInput.value;
      if (uiState.feedbackText) {
        uiState.feedbackText = "";
        uiState.feedbackType = "";
        feedbackEl.textContent = "";
        feedbackEl.className = "feedback-line syllabus-feedback";
      }
    });

    const addBtn = document.createElement("button");
    addBtn.type = "submit";
    addBtn.id = "syllabus-add-btn";
    addBtn.className = "btn btn-primary btn-compact syllabus-add-btn";
    addBtn.textContent = "Add";

    const feedbackEl = document.createElement("p");
    feedbackEl.id = "syllabus-add-feedback";
    feedbackEl.className =
      "feedback-line syllabus-feedback" +
      (uiState.feedbackType ? " is-" + uiState.feedbackType : "");
    feedbackEl.setAttribute("aria-live", "polite");
    feedbackEl.textContent = uiState.feedbackText;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const chosenSubject = subjectSelect.value;
      const rawName = topicInput.value;
      uiState.selectedSubject = chosenSubject;
      if (typeof ctx.onAddTopic === "function") {
        const result = ctx.onAddTopic({
          subject: chosenSubject,
          name: rawName,
        });
        if (result && !result.ok) {
          uiState.draftName = rawName;
          uiState.feedbackText = result.error || "Could not add topic.";
          uiState.feedbackType = "error";
          feedbackEl.textContent = uiState.feedbackText;
          feedbackEl.className = "feedback-line syllabus-feedback is-error";
          topicInput.focus();
          return;
        }
      }
      uiState.draftName = "";
      uiState.feedbackText = "";
      uiState.feedbackType = "";
    });

    form.appendChild(subjectLabel);
    form.appendChild(subjectSelect);
    form.appendChild(inputLabel);
    form.appendChild(topicInput);
    form.appendChild(addBtn);
    addPanel.appendChild(form);
    addPanel.appendChild(feedbackEl);
    container.appendChild(addPanel);

    // Subject Groups
    const groupsWrap = document.createElement("div");
    groupsWrap.id = "syllabus-groups";
    groupsWrap.className = "syllabus-groups";

    for (let s = 0; s < subjects.length; s += 1) {
      const subjectName = subjects[s];
      const subjectKey = subjectName.toLowerCase();
      const allForSubject = sortTopicsByOrder(
        topics.filter(function (t) {
          return t && String(t.subject || "").trim().toLowerCase() === subjectKey;
        })
      );
      const visibleTopics = allForSubject.filter(function (t) {
        return !t.hidden;
      });
      const hiddenTopics = allForSubject.filter(function (t) {
        return t.hidden;
      });
      const subjectStats = DFTCore.getSyllabusCoverageStats(visibleTopics);

      const group = document.createElement("section");
      group.className = "panel syllabus-group";
      group.setAttribute("data-subject", subjectName);

      const groupHeader = document.createElement("div");
      groupHeader.className = "panel-header syllabus-group-header";

      const subjectTitle = document.createElement("div");
      subjectTitle.className = "syllabus-subject-title";
      subjectTitle.appendChild(createSubjectDot(subjectName, ctx.getSubjectInk));
      const titleText = document.createElement("h2");
      titleText.className = "panel-title";
      titleText.textContent = subjectName;
      subjectTitle.appendChild(titleText);

      const countMeta = document.createElement("span");
      countMeta.className = "panel-meta tabular-nums";
      countMeta.textContent =
        subjectStats.covered + subjectStats.proficient + " / " + subjectStats.total;

      groupHeader.appendChild(subjectTitle);
      groupHeader.appendChild(countMeta);
      group.appendChild(groupHeader);

      const displayTopics = uiState.showHidden
        ? visibleTopics.concat(hiddenTopics)
        : visibleTopics;

      if (displayTopics.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-inline syllabus-empty-line";
        empty.textContent = "No topics yet";
        group.appendChild(empty);
      } else {
        const list = document.createElement("ul");
        list.className = "syllabus-topic-list";
        list.setAttribute("aria-label", subjectName + " topics");

        for (let i = 0; i < displayTopics.length; i += 1) {
          const topic = displayTopics[i];
          const isHidden = Boolean(topic.hidden);
          const visibleIndex = !isHidden ? visibleTopics.indexOf(topic) : -1;

          const row = document.createElement("li");
          row.className = "syllabus-topic-row" + (isHidden ? " is-hidden" : "");
          row.setAttribute("data-topic-id", topic.id);

          const info = document.createElement("div");
          info.className = "syllabus-topic-info";

          const nameLine = document.createElement("div");
          nameLine.className = "syllabus-topic-name-line";
          const nameEl = document.createElement("span");
          nameEl.className = "syllabus-topic-name";
          nameEl.textContent = topic.name;
          nameLine.appendChild(nameEl);
          if (isHidden) {
            const hiddenTag = document.createElement("span");
            hiddenTag.className = "syllabus-hidden-tag";
            hiddenTag.textContent = "Hidden";
            nameLine.appendChild(hiddenTag);
          }
          info.appendChild(nameLine);

          const metaParts = [];
          const nextRev = findNextDueRevisionForTopic(topic, revisionQueue);
          if (nextRev) {
            metaParts.push("Next revision: " + formatShortDueDate(nextRev.dueDate));
          }
          const clarityLabel = DFTCore.formatConfidenceLabel(topic.lastConfidence);
          if (clarityLabel) {
            metaParts.push("Last clarity: " + clarityLabel);
          }
          if (metaParts.length > 0) {
            const metaLine = document.createElement("span");
            metaLine.className = "syllabus-topic-meta tabular-nums";
            metaLine.textContent = metaParts.join(" · ");
            info.appendChild(metaLine);
          }

          const controls = document.createElement("div");
          controls.className = "syllabus-topic-controls";

          const statusGroup = document.createElement("div");
          statusGroup.className = "syllabus-status-group";
          statusGroup.setAttribute("role", "group");
          statusGroup.setAttribute("aria-label", "Status for " + topic.name);

          for (let st = 0; st < DFTCore.VALID_TOPIC_STATUSES.length; st += 1) {
            const statusKey = DFTCore.VALID_TOPIC_STATUSES[st];
            const statusBtn = document.createElement("button");
            statusBtn.type = "button";
            statusBtn.className = "syllabus-status-btn";
            statusBtn.setAttribute("data-topic-status", statusKey);
            statusBtn.setAttribute("aria-pressed", topic.status === statusKey ? "true" : "false");
            statusBtn.textContent = DFTCore.formatTopicStatus(statusKey);
            statusBtn.addEventListener("click", (function (id, nextStatus) {
              return function () {
                if (typeof ctx.onSetStatus === "function") {
                  ctx.onSetStatus(id, nextStatus);
                }
              };
            })(topic.id, statusKey));
            statusGroup.appendChild(statusBtn);
          }

          const actionGroup = document.createElement("div");
          actionGroup.className = "syllabus-action-group";

          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "btn btn-quiet btn-compact syllabus-order-btn";
          upBtn.textContent = "↑";
          upBtn.setAttribute("aria-label", "Move " + topic.name + " up");
          upBtn.disabled = isHidden || visibleIndex <= 0;
          upBtn.addEventListener("click", (function (id) {
            return function () {
              if (typeof ctx.onReorder === "function") {
                ctx.onReorder(id, "up");
              }
            };
          })(topic.id));

          const downBtn = document.createElement("button");
          downBtn.type = "button";
          downBtn.className = "btn btn-quiet btn-compact syllabus-order-btn";
          downBtn.textContent = "↓";
          downBtn.setAttribute("aria-label", "Move " + topic.name + " down");
          downBtn.disabled = isHidden || visibleIndex === -1 || visibleIndex >= visibleTopics.length - 1;
          downBtn.addEventListener("click", (function (id) {
            return function () {
              if (typeof ctx.onReorder === "function") {
                ctx.onReorder(id, "down");
              }
            };
          })(topic.id));

          const hideBtn = document.createElement("button");
          hideBtn.type = "button";
          hideBtn.className = "btn btn-quiet btn-compact syllabus-hide-btn";
          hideBtn.textContent = isHidden ? "Unhide" : "Hide";
          hideBtn.setAttribute(
            "aria-label",
            (isHidden ? "Unhide " : "Hide ") + topic.name
          );
          hideBtn.addEventListener("click", (function (id) {
            return function () {
              if (typeof ctx.onToggleHidden === "function") {
                ctx.onToggleHidden(id);
              }
            };
          })(topic.id));

          actionGroup.appendChild(upBtn);
          actionGroup.appendChild(downBtn);
          actionGroup.appendChild(hideBtn);

          controls.appendChild(statusGroup);
          controls.appendChild(actionGroup);

          row.appendChild(info);
          row.appendChild(controls);
          list.appendChild(row);
        }

        group.appendChild(list);
      }

      groupsWrap.appendChild(group);
    }

    container.appendChild(groupsWrap);
  }

  return {
    render: render,
  };
});
