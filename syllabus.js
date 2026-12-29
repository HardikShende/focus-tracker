// ==========================================================================
// Paperlamp — Syllabus Tracker UI Module (classic script, zero build step)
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
    openTopicId: null,
    openSubject: null,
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

  // Rename or remove a subject. Its topics and study time go with the new name.
  function createSubjectEditor(subjectName, container, ctx) {
    const form = el("form", "syllabus-subject-editor");
    form.setAttribute("novalidate", "");
    const input = el("input", "text-input");
    input.type = "text";
    input.value = subjectName;
    input.maxLength = DFTCore.LIMITS.MAX_SUBJECT_LENGTH;
    input.setAttribute("aria-label", "Name of " + subjectName);
    const save = el("button", "btn btn-quiet btn-compact", "Rename");
    save.type = "submit";
    const remove = mapButton("btn btn-quiet btn-compact", "Remove subject", function () {
      uiState.openSubject = null;
      ctx.onRemoveSubject(subjectName);
    });
    remove.disabled = ctx.labels.length <= 1;
    const feedback = el("p", "feedback-line is-error");
    feedback.setAttribute("aria-live", "polite");
    [input, save, remove, feedback].forEach(function (node) {
      form.appendChild(node);
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      uiState.openSubject = null;
      if (uiState.selectedSubject === subjectName) {
        uiState.selectedSubject = input.value.trim();
      }
      const error = ctx.onRenameSubject(subjectName, input.value);
      if (error) {
        uiState.openSubject = subjectName;
        feedback.textContent = error;
        input.focus();
      }
    });
    return form;
  }

  function render(container, ctx) {
    if (!container || !ctx) {
      return;
    }
    const labels = Array.isArray(ctx.labels) ? ctx.labels : [];
    const topics = Array.isArray(ctx.topics) ? ctx.topics : [];
    const revisionQueue = Array.isArray(ctx.revisionQueue) ? ctx.revisionQueue : [];
    const subjects = getOrderedSubjects(
      ctx.labels,
      topics.filter(function (topic) {
        return uiState.showHidden || !topic.hidden;
      })
    );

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
    heading.textContent = "Subjects and topics";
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

    if (typeof ctx.onBack === "function") {
      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.id = "syllabus-back-btn";
      backBtn.className = "btn btn-secondary btn-compact";
      backBtn.textContent = "Back to map";
      backBtn.addEventListener("click", ctx.onBack);
      headerActions.appendChild(backBtn);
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

    // Add a subject. Its first topics go in with the form below.
    const subjectForm = el("form", "syllabus-add-form syllabus-subject-form");
    subjectForm.setAttribute("novalidate", "");
    const newSubject = el("input", "text-input syllabus-topic-input");
    newSubject.id = "syllabus-new-subject";
    newSubject.type = "text";
    newSubject.placeholder = "New subject";
    newSubject.maxLength = DFTCore.LIMITS.MAX_SUBJECT_LENGTH;
    newSubject.setAttribute("aria-label", "New subject");
    newSubject.setAttribute("autocomplete", "off");
    const addSubject = el("button", "btn btn-primary btn-compact syllabus-add-btn", "Add subject");
    addSubject.type = "submit";
    subjectForm.appendChild(newSubject);
    subjectForm.appendChild(addSubject);
    const subjectFeedback = el("p", "feedback-line syllabus-feedback is-error");
    subjectFeedback.setAttribute("aria-live", "polite");
    subjectForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = newSubject.value.trim();
      uiState.selectedSubject = name;
      const error = ctx.onAddSubject(name);
      if (error) {
        subjectFeedback.textContent = error;
        newSubject.focus();
      } else {
        document.getElementById("syllabus-topic-input").focus();
      }
    });
    container.appendChild(subjectForm);
    container.appendChild(subjectFeedback);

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
    topicInput.placeholder = "New topic";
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
    addBtn.textContent = "Add topic";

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

      const isSubjectOpen = uiState.openSubject === subjectName;
      const editSubject = mapButton("map-link syllabus-subject-edit", isSubjectOpen ? "Close" : "Edit", function () {
        uiState.openSubject = isSubjectOpen ? null : subjectName;
        render(container, ctx);
      });
      editSubject.setAttribute("aria-label", (isSubjectOpen ? "Close " : "Edit ") + subjectName);
      const groupMeta = el("div", "syllabus-subject-meta");
      groupMeta.appendChild(countMeta);
      groupMeta.appendChild(editSubject);
      groupHeader.appendChild(subjectTitle);
      groupHeader.appendChild(groupMeta);
      group.appendChild(groupHeader);
      if (isSubjectOpen) {
        group.appendChild(createSubjectEditor(subjectName, container, ctx));
      }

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

          // The row is the button; its controls stay out of sight until it is open.
          const isOpen = uiState.openTopicId === topic.id;
          const info = document.createElement("button");
          info.type = "button";
          info.className = "syllabus-topic-info";
          info.setAttribute("aria-expanded", isOpen ? "true" : "false");
          info.addEventListener("click", function () {
            uiState.openTopicId = isOpen ? null : topic.id;
            render(container, ctx);
          });

          const nameLine = document.createElement("span");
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
          if (topic.status !== "not_covered" || topic.studiedMinutes > 0) {
            const statusTag = document.createElement("span");
            statusTag.className = "syllabus-status-tag";
            statusTag.textContent =
              topic.status === "not_covered" ? describeHours(topic) : DFTCore.formatTopicStatus(topic.status);
            nameLine.appendChild(statusTag);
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
          controls.hidden = !isOpen;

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
            statusBtn.disabled = statusKey === "not_covered" && Boolean(topic.isCoveredByStudy);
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
          upBtn.textContent = "Move up";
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
          downBtn.textContent = "Move down";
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

          const hoursLabel = document.createElement("label");
          hoursLabel.className = "pomodoro-field syllabus-hours";
          hoursLabel.textContent = "Hours needed";
          const hoursInput = document.createElement("input");
          hoursInput.type = "number";
          hoursInput.min = "0.5";
          hoursInput.max = "100";
          hoursInput.step = "0.5";
          hoursInput.setAttribute("inputmode", "decimal");
          hoursInput.setAttribute("aria-label", "Hours needed for " + topic.name);
          hoursInput.value = formatHours(topic.neededMinutes);
          hoursInput.addEventListener("change", function () {
            ctx.onSetHours(topic.id, hoursInput.value);
          });
          hoursLabel.appendChild(hoursInput);

          controls.appendChild(statusGroup);
          controls.appendChild(hoursLabel);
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

  // ==========================================================================
  // Syllabus map: one row per subject, one tile per topic, brighter = fresher
  // ==========================================================================
  const mapState = {
    selectedId: null,
    marking: false,
    openSubject: null,
    day: "", // The day shown in the plan
    planning: false, // Tapping a topic adds it to that day
    draft: null, // The planned item being changed
    showAll: false,
  };
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const PLAN_MINUTES = 60;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  function mapButton(className, text, onClick) {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function plural(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
  }

  function describeMemory(memory) {
    if (memory.missed) {
      return "Wrong in a mock, " + (memory.state === "new" ? "not studied yet" : "study it again");
    }
    if (memory.state === "new") {
      return "Not started";
    }
    const seen =
      memory.daysSince === 0
        ? "Studied today"
        : memory.daysSince === 1
          ? "Last studied yesterday"
          : "Last studied " + memory.daysSince + " days ago";
    return memory.state === "fading" ? seen + ", fading" : seen;
  }

  function formatHours(minutes) {
    return String(Math.round(minutes / 6) / 10);
  }

  function describeHours(memory) {
    const minutes = Math.round(memory.studiedMinutes);
    return (minutes < 60 ? minutes + " min" : formatHours(minutes)) + " of " + formatHours(memory.neededMinutes) + " hours";
  }

  // Why a topic is suggested, in one short line.
  function describeNext(memory) {
    if (memory.missed || memory.coverage >= 1) {
      return describeMemory(memory);
    }
    if (memory.state === "new") {
      return "Not started, about " + formatHours(memory.neededMinutes) + " hours";
    }
    return (memory.state === "fading" ? "Fading, " : "") + describeHours(memory);
  }

  // How a tile shows a topic: it fills with the hours studied, and the colour fades with
  // memory. The map and the timer both use it.
  function paintMemory(button, topic, memory) {
    const isCovered = memory.coverage >= 1;
    // Half-filled tiles never get so bright that the name on them is hard to read.
    const glow = Math.min(isCovered ? 100 : 79, 20 + memory.strength * 80);
    const isUnderWay = memory.state !== "new" && !isCovered;
    button.setAttribute("data-memory", memory.state);
    button.setAttribute(
      "aria-label",
      topic.name + ". " + describeMemory(memory) + (isUnderWay ? ". " + describeHours(memory) : "")
    );
    button.style.setProperty("--glow", Math.round(glow) + "%");
    button.style.setProperty("--covered", (isCovered ? 100 : Math.max(5, memory.coverage * 100)) + "%");
    button.classList.toggle("is-bright", isCovered && memory.strength > 0.74);
  }

  // The Map tab always opens on today, not on whatever was open last.
  function openHome() {
    mapState.day = "";
    mapState.selectedId = null;
    mapState.draft = null;
    mapState.planning = false;
    mapState.showAll = false;
  }

  function openPlanner() {
    openHome();
    mapState.planning = true;
  }

  function getDayName(date, today) {
    return date === today ? "today" : DAY_NAMES[new Date(date + "T12:00:00").getDay()];
  }

  function formatMinutes(minutes) {
    // Whole minutes only, never rounded up, so every page shows the same total.
    return minutes < 1 ? "0m" : DFTCore.fmtSessionDur(Math.floor(minutes + 1e-6) * 60);
  }

  function formatTime(time) {
    const hour = Number(time.slice(0, 2));
    return (hour % 12 || 12) + time.slice(2) + (hour < 12 ? " am" : " pm");
  }

  function numberField(labelText, type, value, attributes) {
    const label = el("label", "pomodoro-field", labelText);
    const input = el("input", "");
    input.type = type;
    input.value = value;
    Object.keys(attributes || {}).forEach(function (name) {
      input.setAttribute(name, attributes[name]);
    });
    label.appendChild(input);
    return { label: label, input: input };
  }

  function renderMap(container, ctx) {
    if (ctx.litTopicId) {
      mapState.planning = false;
      mapState.marking = false; // Coming back from a session: show the map itself.
    }
    const redraw = function () {
      renderMap(container, ctx);
    };
    // On a phone, subjects start as colour strips and open to show topic names.
    const compact = window.matchMedia("(max-width: 1023px)").matches && !ctx.isPreview;
    const litTopic = ctx.topics.find(function (topic) {
      return topic.id === ctx.litTopicId;
    });
    if (litTopic) {
      mapState.openSubject = litTopic.subject;
    }
    const now = Date.now();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const daysLeft =
      !ctx.exam.date
        ? null
        : Math.round((new Date(ctx.exam.date + "T00:00:00") - today) / 86400000);
    const map = DFTCore.buildSyllabusMap(ctx.topics, ctx.sessions, now, ctx.mockTests, ctx.labels);
    const marking = mapState.marking && !ctx.isPreview && !ctx.wrongMock;
    const planning = mapState.planning && !marking && !ctx.isPreview && !ctx.wrongMock;
    // Tapping the topics that went wrong in one mock.
    const correcting = Boolean(ctx.wrongMock);
    const picking = marking || planning || correcting;
    if (correcting) {
      const isCsat = ctx.wrongMock.paper === "csat";
      const ofPaper = map.groups.filter(function (group) {
        return (group.subject === "CSAT") === isCsat;
      });
      map.groups = ofPaper.length > 0 ? ofPaper : map.groups;
    }
    const todayDate = DFTCore.getLocalDateString(today);
    if (mapState.day < todayDate) {
      mapState.day = todayDate;
    }
    const planItems = ctx.planner.items;
    const topicById = Object.create(null);
    ctx.topics.forEach(function (topic) {
      topicById[topic.id] = topic;
    });
    const getPlan = function (date) {
      return DFTCore.getDayPlan(planItems, date, ctx.sessions).filter(function (item) {
        return !item.topicId || (topicById[item.topicId] && !topicById[item.topicId].hidden);
      });
    };
    const dayPlan = getPlan(mapState.day);
    const daysAhead = Math.round((new Date(mapState.day + "T12:00:00") - new Date(todayDate + "T12:00:00")) / 86400000);
    const weekStart = DFTCore.addLocalDays(todayDate, daysAhead - (daysAhead % 7));
    const findPlanned = function (plan, subject, topicId) {
      return plan.find(function (item) {
        return item.topicId === topicId && item.subject === subject;
      });
    };
    // One tap plans a topic (or a whole subject) for a day, the next takes it off again.
    const togglePlan = function (date, subject, topicId) {
      const planned = findPlanned(getPlan(date), subject, topicId);
      ctx.onSavePlan(
        planned
          ? DFTCore.removePlanItem(planItems, planned.id, date)
          : DFTCore.addPlanItem(planItems, { date: date, subject: subject, topicId: topicId, minutes: PLAN_MINUTES })
      );
    };

    let selected = null;
    map.groups.forEach(function (group) {
      group.tiles.forEach(function (tile) {
        if (tile.topic.id === mapState.selectedId) {
          selected = tile;
        }
      });
    });

    container.textContent = "";
    container.classList.toggle("is-preview", ctx.isPreview);
    container.classList.toggle("is-marking", picking);

    // Header: the one number that matters, then what it means.
    const header = el("header", "map-header");
    const intro = el("div", "map-intro");
    const heading = el("h1", "map-days");
    heading.id = "map-heading";
    const line = el("p", "map-line");
    if (daysLeft !== null && daysLeft >= 0) {
      heading.textContent = daysLeft === 0 ? "Exam day" : plural(daysLeft, "day");
      line.textContent = "to " + ctx.exam.name + ", " + DFTCore.formatReadableDate(ctx.exam.date);
    } else {
      heading.textContent = "Your syllabus";
      line.textContent = "Set your exam date in Profile to see your pace.";
    }
    const hoursLeft = (map.neededMinutes - map.doneMinutes) / 60;
    const pace = DFTCore.getSyllabusPace(hoursLeft, daysLeft);
    if (pace && !ctx.isPreview) {
      const needed = plural(DFTCore.getHoursPerDay(pace.perWeek), "hour") + " a day";
      const own = formatMinutes(ctx.goalMinutes) + " a day";
      line.textContent += ctx.isGoalAsked
        ? ". About " + needed + " finishes the syllabus in time."
        : ctx.goalMinutes * 7 >= pace.perWeek * 60
          ? ". Your " + own + " finishes the syllabus in time."
          : ". Finishing in time takes about " + needed + ", you plan " + own + ".";
    }
    intro.appendChild(heading);
    intro.appendChild(line);
    header.appendChild(intro);

    const tileButtons = Object.create(null);
    const paintTile = function (tile) {
      paintMemory(tileButtons[tile.topic.id], tile.topic, tile.memory);
    };

    let tools = null;
    if (correcting) {
      heading.textContent = "What went wrong?";
      line.textContent = "Tap the topics you got wrong in " + ctx.wrongMock.title + ".";
    } else if (marking) {
      heading.textContent = "What do you know?";
      line.textContent = "Tap every topic you’ve already studied. Tap again to undo.";
    } else if (planning) {
      heading.textContent = "Plan " + getDayName(mapState.day, todayDate);
      line.textContent = "Tap the topics you want to study. Tap a subject’s name to plan the whole subject.";
    } else if (!ctx.isPreview) {
      tools = el("div", "map-links map-tools");
      tools.appendChild(mapButton("map-link", "Edit subjects", ctx.onEditTopics));
      tools.appendChild(
        mapButton("map-link", "Mark what I know", function () {
          mapState.marking = true;
          mapState.selectedId = null;
          redraw();
          window.scrollTo(0, 0);
        })
      );
      if (ctx.onShare) {
        tools.appendChild(mapButton("map-link", "Share", ctx.onShare));
      }
    }

    container.appendChild(header);

    // Map
    const board = el("div", "map-board");
    let position = 0;
    map.groups.forEach(function (group) {
      const row = el("section", "map-row");
      const title = el("h2", "map-subject");
      const isOpen = picking || mapState.openSubject === group.subject;
      const toggleSubject = function () {
        mapState.openSubject = isOpen ? null : group.subject;
        mapState.selectedId = null;
        redraw();
      };
      row.classList.toggle("is-open", isOpen);
      let titleBox = title;
      if (planning) {
        const isPlanned = Boolean(findPlanned(dayPlan, group.subject, null));
        titleBox = mapButton("map-subject-btn", "", function () {
          togglePlan(mapState.day, group.subject, null);
        });
        titleBox.setAttribute("aria-pressed", isPlanned ? "true" : "false");
        title.appendChild(titleBox);
      } else if (compact && !picking) {
        titleBox = mapButton("map-subject-btn", "", toggleSubject);
        titleBox.setAttribute("aria-expanded", isOpen ? "true" : "false");
        title.appendChild(titleBox);
      }
      titleBox.appendChild(el("span", "", group.subject));
      titleBox.appendChild(el(
        "span",
        "map-count",
        DFTCore.isDailySubject(group.subject)
          ? "every day"
          : Math.round(group.doneMinutes / 60) + " of " + Math.round(group.neededMinutes / 60) + "h"
      ));
      row.appendChild(title);

      const tiles = el("div", "map-tiles");
      const ink = ctx.getSubjectInk(group.subject);
      if (ink && ink.id) {
        tiles.setAttribute("data-ink", ink.id);
      }
      group.tiles.forEach(function (tile) {
        const topic = tile.topic;
        const button = mapButton("map-tile", "", function () {
          if (correcting) {
            ctx.onToggleWrong(topic.id);
            return;
          }
          if (marking) {
            ctx.onSetKnown(topic.id, topic.status === "not_covered");
            return;
          }
          if (planning) {
            togglePlan(mapState.day, topic.subject, topic.id);
            return;
          }
          if (compact && !isOpen) {
            toggleSubject();
            return;
          }
          mapState.selectedId = mapState.selectedId === topic.id ? null : topic.id;
          redraw();
        });
        button.appendChild(el("span", "map-tile-name", topic.name));
        button.style.flexGrow = String(topic.weightage + 3);
        button.style.setProperty("--order", String(position));
        tileButtons[topic.id] = button;
        paintTile(tile);
        if (planning || correcting) {
          const isPicked = correcting
            ? ctx.wrongMock.weakTopicIds.includes(topic.id)
            : Boolean(findPlanned(dayPlan, topic.subject, topic.id));
          button.classList.toggle("is-selected", isPicked);
          button.setAttribute("aria-pressed", isPicked ? "true" : "false");
        } else if (topic.id === mapState.selectedId && !marking) {
          button.classList.add("is-selected");
        }
        if (topic.id === ctx.litTopicId) {
          button.classList.add("just-lit");
        }
        if (ctx.isPreview) {
          button.disabled = true;
        }
        position += 1;
        tiles.appendChild(button);
      });
      if (group.tiles.length === 0 && !marking && !correcting) {
        const addTopics = mapButton("map-tile map-add", "Add topics", function () {
          uiState.selectedSubject = group.subject;
          ctx.onEditTopics();
        });
        tiles.appendChild(addTopics);
      }
      row.appendChild(tiles);
      board.appendChild(row);
    });
    container.appendChild(board);
    if (tools) {
      container.appendChild(tools); // Under the map: needed now and then, not every day.
    }

    // Side panel: exactly one job at a time.
    const side = el("section", "map-side");
    side.setAttribute("aria-live", "polite");
    if (ctx.isPreview) {
      side.appendChild(el("h2", "map-side-title", "The whole Prelims syllabus, on one screen."));
      side.appendChild(
        el("p", "map-side-text", "Every topic fills with colour as you put in the hours. Every topic you leave alone slowly fades, just like your memory of it.")
      );
      const begin = mapButton("btn btn-primary map-main-btn", "Start my map", function () {
        mapState.marking = true;
        ctx.onBegin();
        window.scrollTo(0, 0);
      });
      begin.id = "map-begin";
      side.appendChild(begin);
    } else if (correcting) {
      side.appendChild(el("h2", "map-side-title", plural(ctx.wrongMock.weakTopicIds.length, "topic") + " wrong"));
      side.appendChild(
        el("p", "map-side-text", "They fade on your map and come up in your day until you study them again.")
      );
      side.appendChild(mapButton("btn btn-primary map-main-btn", "Done", ctx.onWrongDone));
    } else if (marking) {
      side.appendChild(el("h2", "map-side-title", plural(map.covered, "topic") + " covered"));
      side.appendChild(
        el("p", "map-side-text", "Be honest. This stays on your device, and it decides what to study next.")
      );
      side.appendChild(
        mapButton("btn btn-primary map-main-btn", "Done", function () {
          mapState.marking = false;
          redraw();
          window.scrollTo(0, 0);
        })
      );
    } else if (planning) {
      fillPlanning(side);
    } else if (selected && !compact) {
      fillTopic(side);
    } else {
      fillDay(side);
      if (ctx.isBackupDue) {
        side.appendChild(createBackupNote());
      }
    }
    if (ctx.isPreview || picking) {
      side.classList.add("is-sticky");
    }
    container.appendChild(side);
    if (selected && compact && !picking) {
      const sheet = el("section", "map-side is-topic");
      fillTopic(sheet);
      container.appendChild(sheet);
    }

    function fillTopic(side) {
      const topic = selected.topic;
      side.appendChild(el("p", "map-side-subject", topic.subject));
      side.appendChild(el("h2", "map-side-title", topic.name));
      const visits = selected.memory.visits;
      side.appendChild(
        el(
          "p",
          "map-side-text",
          describeMemory(selected.memory) + (visits > 1 ? ". Studied on " + visits + " days." : ".")
        )
      );
      if (selected.memory.coverage < 1) {
        side.appendChild(
          el(
            "p",
            "map-side-text",
            selected.memory.studiedMinutes > 0
              ? describeHours(selected.memory) + " done."
              : "It usually takes about " + formatHours(selected.memory.neededMinutes) + " hours."
          )
        );
      }
      side.appendChild(
        mapButton("btn btn-primary map-main-btn", "Study this now", function () {
          mapState.selectedId = null;
          ctx.onStudy(topic.id);
        })
      );
      side.appendChild(el("p", "plan-label", "Plan it for"));
      side.appendChild(
        createWeek({
          isOn: function (date) {
            return Boolean(findPlanned(getPlan(date), topic.subject, topic.id));
          },
          onTap: function (date) {
            togglePlan(date, topic.subject, topic.id);
          },
        })
      );
      const links = el("div", "map-links");
      links.appendChild(
        mapButton("map-link", "I studied this offline", function () {
          ctx.onLogOffline(topic);
        })
      );
      if (selected.memory.coverage < 1) {
        links.appendChild(
          mapButton("map-link", "I’ve finished this topic", function () {
            ctx.onSetKnown(topic.id, true);
          })
        );
      }
      links.appendChild(
        mapButton("map-link", "Close", function () {
          mapState.selectedId = null;
          redraw();
        })
      );
      side.appendChild(links);
    }

    // The seven days around the chosen one, counted from today. Small squares show the subjects planned for each.
    function createWeek(options) {
      const week = el("div", "plan-week");
      week.setAttribute("role", "group");
      week.setAttribute("aria-label", "Days to plan");
      for (let day = 0; day < 7; day += 1) {
        const date = DFTCore.addLocalDays(weekStart, day);
        const plan = getPlan(date);
        const name = getDayName(date, "");
        const button = mapButton("plan-day", "", function () {
          options.onTap(date);
        });
        button.setAttribute("aria-pressed", options.isOn(date) ? "true" : "false");
        button.setAttribute(
          "aria-label",
          (date === todayDate ? "Today, " : "") + name + " " + Number(date.slice(8)) + ", " + plan.length + " planned"
        );
        button.appendChild(el("span", "", name.slice(0, 3)));
        button.appendChild(el("strong", "", String(Number(date.slice(8)))));
        const marks = el("span", "plan-marks");
        plan.slice(0, 4).forEach(function (item) {
          marks.appendChild(createSubjectDot(item.subject, ctx.getSubjectInk));
        });
        button.appendChild(marks);
        week.appendChild(button);
      }
      return week;
    }

    function createDayPicker() {
      return createWeek({
        isOn: function (date) {
          return date === mapState.day;
        },
        onTap: function (date) {
          mapState.day = date;
          mapState.draft = null;
          mapState.showAll = false;
          redraw();
        },
      });
    }

    function getItemName(item) {
      return item.topicId ? topicById[item.topicId].name : item.subject;
    }

    function getPlannedMinutes(plan) {
      return plan.reduce(function (sum, item) {
        return sum + item.minutes;
      }, 0);
    }

    // A row is a tile in the subject's colour that fills as the minutes get done.
    function createPlanRow(options) {
      const row = el("li", "plan-row");
      const ink = ctx.getSubjectInk(options.subject);
      row.setAttribute("data-ink", ink.id);
      row.style.setProperty("--filled", Math.round((options.share || 0) * 100) + "%");
      const words = mapButton("plan-words", "", options.onOpen);
      words.appendChild(el("strong", "", options.name));
      words.appendChild(el("span", "", options.detail));
      row.appendChild(words);
      if (options.onStart) {
        const start = mapButton("plan-start", "Start", options.onStart);
        start.setAttribute("aria-label", "Start " + options.name);
        row.appendChild(start);
      }
      return row;
    }

    function openPicker() {
      mapState.planning = true;
      mapState.selectedId = null;
      mapState.draft = null;
      redraw();
      window.scrollTo(0, 0);
    }

    // The home screen's plan: one day, what is on it, and what to revise.
    function fillDay(side) {
      const isToday = mapState.day === todayDate;
      const box = el("div", "plan-box");
      side.appendChild(box);
      const head = el("div", "plan-head");
      const readable = DFTCore.formatReadableDate(mapState.day).replace(/ \d{4}$/, "");
      head.appendChild(
        el("h2", "map-side-title", isToday ? "Today" : getDayName(mapState.day, todayDate) + ", " + readable)
      );
      head.appendChild(
        el(
          "span",
          "plan-total",
          isToday
            ? formatMinutes(ctx.todaySeconds / 60) + " of " + formatMinutes(ctx.goalMinutes)
            : dayPlan.length > 0
              ? formatMinutes(getPlannedMinutes(dayPlan))
              : ""
        )
      );
      box.appendChild(head);
      if (isToday && ctx.isGoalAsked) {
        box.appendChild(createGoalQuestion());
        if (planItems.length === 0 && ctx.sessions.length === 0) {
          return; // One question first. The plan is built on its answer.
        }
      }
      box.appendChild(createDayPicker());

      const list = el("ul", "plan-list");
      const hasNews = isToday && ctx.planner.news.on;
      const isNewsRead = hasNews && ctx.planner.news.days.includes(todayDate);
      if (hasNews && !isNewsRead) {
        list.appendChild(createNewsRow(false));
      }
      const revisions = ctx.getRevisionsOn(mapState.day);
      revisions.forEach(function (revision) {
        list.appendChild(
          createPlanRow({
            subject: revision.subject,
            name: revision.topic,
            detail: "You planned to revise this",
            onOpen: function () {
              const isOpen = mapState.draft !== null && mapState.draft.id === revision.id;
              mapState.draft = isOpen ? null : { id: revision.id };
              redraw();
            },
            onStart: isToday
              ? function () {
                  ctx.onStartRevision(revision);
                }
              : null,
          })
        );
        if (mapState.draft !== null && mapState.draft.id === revision.id) {
          list.appendChild(createRevisionEditor(revision));
        }
      });
      // What is done moves down, so the next thing to do is always on top.
      const ordered = dayPlan
        .filter(function (item) {
          return !item.isDone;
        })
        .concat(
          dayPlan.filter(function (item) {
            return item.isDone;
          })
        );
      const limit = compact ? 3 : 6;
      const isShort = ordered.length > limit && !mapState.showAll;
      (isShort ? ordered.slice(0, limit) : ordered).forEach(function (item) {
        const length =
          item.doneMinutes >= 1 && !item.isDone
            ? formatMinutes(item.doneMinutes) + " of " + formatMinutes(item.minutes)
            : formatMinutes(item.minutes);
        const isOpen = mapState.draft !== null && mapState.draft.id === item.id;
        const row = createPlanRow({
          subject: item.subject,
          name: getItemName(item),
          detail:
            (item.time ? formatTime(item.time) + ", " : "") +
            (item.topicId ? item.subject + ", " : "") +
            length +
            (item.isDone ? ", done" : ""),
          share: item.isDone ? 1 : item.doneMinutes / item.minutes,
          onOpen: function () {
            mapState.draft = isOpen
              ? null
              : { id: item.id, date: item.date, time: item.time, minutes: String(item.minutes), repeat: item.repeat };
            redraw();
          },
          onStart: isToday && !item.isDone
            ? function () {
                ctx.onStartPlanned(item);
              }
            : null,
        });
        row.classList.toggle("is-open", isOpen);
        list.appendChild(row);
        if (isOpen) {
          list.appendChild(createItemEditor(item));
        }
      });
      const isEmpty = revisions.length === 0 && ordered.length === 0;
      const hasFading = isToday && addFadingRows(list);
      if (isNewsRead) {
        list.appendChild(createNewsRow(true));
      }
      const isGoalDone = isToday && ctx.todaySeconds >= ctx.goalMinutes * 60;
      if (isEmpty) {
        box.appendChild(
          el(
            "p",
            "map-side-text",
            isGoalDone
              ? "You’ve done your " + formatMinutes(ctx.goalMinutes) + " for today."
              : "Nothing planned for " + getDayName(mapState.day, todayDate) + " yet."
          )
        );
      }
      if (list.children.length > 0) {
        box.appendChild(list);
      }

      const actions = el("div", "map-links plan-actions");
      if (isShort) {
        actions.appendChild(
          mapButton("map-link", "Show all " + ordered.length, function () {
            mapState.showAll = true;
            redraw();
          })
        );
      }
      const missed = isToday
        ? DFTCore.getUnfinishedPlan(planItems, ctx.sessions, todayDate).filter(function (item) {
            return !item.topicId || topicById[item.topicId];
          })
        : [];
      if (missed.length > 0) {
        actions.appendChild(
          mapButton("map-link", "Move " + missed.length + " unfinished to today", function () {
            ctx.onSavePlan(
              missed.reduce(function (items, item) {
                return DFTCore.updatePlanItem(items, item.id, { date: todayDate });
              }, planItems)
            );
          })
        );
      }
      let hasFreeDay = false;
      for (let day = 1; day < 7; day += 1) {
        const minutes = getPlannedMinutes(getPlan(DFTCore.addLocalDays(todayDate, day)));
        hasFreeDay = hasFreeDay || minutes < ctx.goalMinutes / 2;
      }
      // One strong button at most: the quickest way out of an empty day.
      const canFill = hasFreeDay && weekStart === todayDate;
      const isIdle = isEmpty && !isGoalDone;
      if (isIdle) {
        box.appendChild(
          canFill
            ? mapButton("btn btn-primary map-main-btn", "Plan my week for me", ctx.onFillWeek)
            : mapButton("btn btn-primary map-main-btn", "Choose topics", openPicker)
        );
      }
      if (!isIdle || canFill) {
        actions.appendChild(mapButton("map-link", isEmpty ? "Choose topics" : "Add topics", openPicker));
      }
      if (canFill && !isIdle) {
        actions.appendChild(mapButton("map-link", "Plan my week for me", ctx.onFillWeek));
      }
      const goTo = function (label, date) {
        actions.appendChild(
          mapButton("map-link", label, function () {
            mapState.day = date;
            mapState.draft = null;
            redraw();
          })
        );
      };
      goTo(weekStart === todayDate ? "Next week" : "Week after", DFTCore.addLocalDays(weekStart, 7));
      if (weekStart !== todayDate) {
        goTo("Back to today", todayDate);
      }
      if (hasFading && !ctx.planner.reminder.on) {
        actions.appendChild(mapButton("map-link", "Remind me every day", ctx.onSetReminder));
      }
      box.appendChild(actions);
    }

    // Asked once, on the day itself. The daily goal, the weekly hours and the plan follow it.
    function createGoalQuestion() {
      const question = el("div", "goal-question");
      question.appendChild(el("p", "map-side-text", "How many hours can you study a day?"));
      const choices = el("div", "goal-choices");
      choices.setAttribute("role", "group");
      choices.setAttribute("aria-label", "Hours a day");
      [2, 3, 4, 6, 8, 10].forEach(function (hours) {
        const button = mapButton("map-link", String(hours), function () {
          ctx.onSetGoal(hours * 60);
        });
        button.setAttribute("aria-label", hours + " hours a day");
        choices.appendChild(button);
      });
      question.appendChild(choices);
      question.appendChild(el("p", "plan-label", "Count an ordinary day. You can change it in Profile."));
      return question;
    }

    // Reading the paper is a habit, not a topic to finish: it has no hours, only a daily tick.
    function createNewsRow(isRead) {
      const days = ctx.planner.news.days;
      const weekAgo = DFTCore.addLocalDays(todayDate, -6);
      const count = days.filter(function (date) {
        return date >= weekAgo && date <= todayDate;
      }).length;
      const row = el("li", "plan-row is-daily");
      row.setAttribute("data-ink", ctx.getSubjectInk("Current Affairs").id);
      row.style.setProperty("--filled", isRead ? "100%" : "0%");
      const words = el("div", "plan-words");
      words.appendChild(el("strong", "", "Newspaper"));
      words.appendChild(el("span", "", count === 0 ? "Every day" : "Read on " + count + " of the last 7 days"));
      row.appendChild(words);
      const tick = mapButton("plan-start", isRead ? "Read ✓" : "Read", ctx.onToggleNews);
      tick.setAttribute("aria-pressed", isRead ? "true" : "false");
      tick.setAttribute("aria-label", "Newspaper read today");
      row.appendChild(tick);
      return row;
    }

    // Revisions planned by hand before the day plan took them over.
    function createRevisionEditor(revision) {
      const editor = el("li", "plan-editor");
      const actions = el("div", "map-links plan-actions");
      [["I’ve revised this", ctx.onRevisionDone], ["Remove", ctx.onRemoveRevision]].forEach(function (choice) {
        actions.appendChild(
          mapButton("map-link", choice[0], function () {
            mapState.draft = null;
            choice[1](revision.id);
          })
        );
      });
      editor.appendChild(actions);
      return editor;
    }

    function createBackupNote() {
      const note = el("div", "map-note");
      note.appendChild(
        el("p", "map-side-text", "Your study is saved only on this " + (compact ? "phone" : "device") + ". Keep a copy somewhere else.")
      );
      const actions = el("div", "map-links plan-actions");
      actions.appendChild(mapButton("map-link", "Save a copy", ctx.onBackup));
      actions.appendChild(mapButton("map-link", "Later", ctx.onBackupLater));
      note.appendChild(actions);
      return note;
    }

    // Topics that have started to fade are suggested at the end of the day, worst first.
    function addFadingRows(list) {
      const fading = DFTCore.getTopicsToRevise(map).filter(function (tile) {
        return !findPlanned(dayPlan, tile.topic.subject, tile.topic.id);
      });
      fading.slice(0, compact ? 1 : 3).forEach(function (tile) {
        const memory = tile.memory;
        list.appendChild(
          createPlanRow({
            subject: tile.topic.subject,
            name: tile.topic.name,
            detail: memory.missed
              ? describeMemory(memory)
              : "Time to revise, " + plural(memory.daysSince, "day") + " ago",
            onOpen: function () {
              mapState.selectedId = tile.topic.id;
              redraw();
            },
            onStart: function () {
              ctx.onStudy(tile.topic.id);
            },
          })
        );
      });
      return fading.length > 0;
    }

    // Nothing is saved until Save, so typing a date or a time never redraws the screen.
    function createItemEditor(item) {
      const draft = mapState.draft;
      const editor = el("li", "plan-editor");
      const day = numberField("Day", "date", draft.date, { min: todayDate });
      const time = numberField("Time", "time", draft.time);
      const length = numberField("Min", "number", draft.minutes, { min: "5", max: "720", inputmode: "numeric" });
      [[day, "date"], [time, "time"], [length, "minutes"]].forEach(function (pair) {
        pair[0].input.addEventListener("input", function () {
          draft[pair[1]] = pair[0].input.value;
        });
      });
      const isRepeating = item.repeat !== "none";
      if (!isRepeating) {
        editor.appendChild(day.label);
      }
      const pair = el("div", "plan-pair");
      pair.appendChild(time.label);
      pair.appendChild(length.label);
      editor.appendChild(pair);
      const repeats = el("div", "pomodoro-fields");
      repeats.setAttribute("role", "group");
      repeats.setAttribute("aria-label", "Repeat");
      [["none", "Once"], ["daily", "Daily"], ["weekly", "Weekly"]].forEach(function (choice) {
        const button = mapButton("pomodoro-type", choice[1], function () {
          draft.repeat = choice[0];
          Array.from(repeats.children).forEach(function (other) {
            other.setAttribute("aria-pressed", other === button ? "true" : "false");
          });
        });
        button.setAttribute("aria-pressed", draft.repeat === choice[0] ? "true" : "false");
        repeats.appendChild(button);
      });
      editor.appendChild(repeats);
      const actions = el("div", "map-links plan-actions");
      actions.appendChild(
        mapButton("map-link is-strong", "Save", function () {
          const minutes = Number(draft.minutes);
          const patch = { time: draft.time, repeat: draft.repeat };
          if (minutes >= 5 && minutes <= 720) {
            patch.minutes = minutes;
          }
          if (!isRepeating && draft.date >= todayDate) {
            patch.date = draft.date;
            mapState.day = draft.date;
          } else if (isRepeating && draft.repeat === "none") {
            patch.date = mapState.day; // It now happens only on the day that is open.
            patch.until = null;
          }
          mapState.draft = null;
          ctx.onSavePlan(DFTCore.updatePlanItem(planItems, item.id, patch));
        })
      );
      actions.appendChild(
        mapButton("map-link", isRepeating ? "Remove from here on" : "Remove", function () {
          mapState.draft = null;
          ctx.onSavePlan(DFTCore.removePlanItem(planItems, item.id, mapState.day), "Removed " + getItemName(item));
        })
      );
      editor.appendChild(actions);
      return editor;
    }

    function fillPlanning(side) {
      const head = el("div", "plan-head");
      head.appendChild(
        el("h2", "map-side-title", dayPlan.length === 0 ? "Nothing planned" : dayPlan.length + " planned")
      );
      head.appendChild(
        el("span", "plan-total", dayPlan.length === 0 ? "" : formatMinutes(getPlannedMinutes(dayPlan)))
      );
      side.appendChild(head);
      side.appendChild(createDayPicker());
      const list = el("ul", "plan-list");
      dayPlan.forEach(function (item) {
        list.appendChild(
          createPlanRow({
            subject: item.subject,
            name: getItemName(item),
            detail: (item.topicId ? item.subject + ", " : "Whole subject, ") + formatMinutes(item.minutes),
            onOpen: function () {
              togglePlan(mapState.day, item.subject, item.topicId);
            },
          })
        );
      });
      if (!compact) {
        side.appendChild(list);
      }
      side.appendChild(
        mapButton("btn btn-primary map-main-btn", "Done", function () {
          mapState.planning = false;
          redraw();
          window.scrollTo(0, 0);
        })
      );
    }
  }

  return {
    describeMemory: describeMemory,
    openHome: openHome,
    openPlanner: openPlanner,
    formatTime: formatTime,
    describeHours: describeHours,
    describeNext: describeNext,
    paintMemory: paintMemory,
    renderMap: renderMap,
    render: render,
  };
});
