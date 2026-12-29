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
  const mapState = { selectedId: null, marking: false, openSubject: null };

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

  function renderMap(container, ctx) {
    if (ctx.litTopicId) {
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
    const map = DFTCore.buildSyllabusMap(ctx.topics, ctx.sessions, now, ctx.mockTests);
    const marking = mapState.marking && !ctx.isPreview;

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
    container.classList.toggle("is-marking", marking);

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
    intro.appendChild(heading);
    intro.appendChild(line);
    header.appendChild(intro);

    const tileButtons = Object.create(null);
    const paintTile = function (tile) {
      paintMemory(tileButtons[tile.topic.id], tile.topic, tile.memory);
    };

    if (marking) {
      heading.textContent = "What do you know?";
      line.textContent = "Tap every topic you’ve already studied. Tap again to undo.";
    }

    container.appendChild(header);

    // Map
    const board = el("div", "map-board");
    let position = 0;
    map.groups.forEach(function (group) {
      const row = el("section", "map-row");
      const title = el("h2", "map-subject");
      const isOpen = marking || mapState.openSubject === group.subject;
      const toggleSubject = function () {
        mapState.openSubject = isOpen ? null : group.subject;
        mapState.selectedId = null;
        redraw();
      };
      row.classList.toggle("is-open", isOpen);
      let titleBox = title;
      if (compact && !marking) {
        titleBox = mapButton("map-subject-btn", "", toggleSubject);
        titleBox.setAttribute("aria-expanded", isOpen ? "true" : "false");
        title.appendChild(titleBox);
      }
      titleBox.appendChild(el("span", "", group.subject));
      titleBox.appendChild(el(
        "span",
        "map-count",
        Math.round(group.doneMinutes / 60) + " of " + Math.round(group.neededMinutes / 60) + "h"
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
          if (marking) {
            ctx.onSetKnown(topic.id, topic.status === "not_covered");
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
        if (topic.id === mapState.selectedId && !marking) {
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
      row.appendChild(tiles);
      board.appendChild(row);
    });
    container.appendChild(board);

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
    } else if (selected && !compact) {
      fillTopic(side);
    } else {
      fillNext(side);
    }
    if (ctx.isPreview || marking) {
      side.classList.add("is-sticky");
    }
    container.appendChild(side);
    if (selected && compact) {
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

    function fillNext(side) {
      const next = el("div", "map-next-box");
      side.appendChild(next);
      next.appendChild(el("h2", "map-side-title", "Study next"));
      const list = el("ul", "map-next");
      const addItem = function (subject, name, reason, onClick) {
        const item = el("li", "");
        const button = mapButton("map-next-btn", "", onClick);
        button.appendChild(createSubjectDot(subject, ctx.getSubjectInk));
        const words = el("span", "map-next-words");
        words.appendChild(el("strong", "", name));
        words.appendChild(el("span", "", subject + ". " + reason));
        button.appendChild(words);
        button.appendChild(el("span", "map-next-go", "Start"));
        item.appendChild(button);
        list.appendChild(item);
      };
      // Revisions the student planned for today come before the app's own picks.
      const planned = ctx.dueRevisions.slice(0, 2);
      planned.forEach(function (revision) {
        addItem(revision.subject, revision.topic, "You planned to revise this", function () {
          ctx.onStartRevision(revision);
        });
      });
      DFTCore.pickNextTopics(map, 3).slice(0, 3 - planned.length).forEach(function (tile) {
        addItem(tile.topic.subject, tile.topic.name, describeNext(tile.memory), function () {
          ctx.onStudy(tile.topic.id);
        });
      });
      next.appendChild(list);
      const more = el("div", "map-more");
      side.appendChild(more);
      const hoursLeft = (map.neededMinutes - map.doneMinutes) / 60;
      const pace = DFTCore.getSyllabusPace(hoursLeft, daysLeft);
      if (pace) {
        more.appendChild(
          el(
            "p",
            "map-side-text",
            "About " + plural(Math.ceil(hoursLeft), "hour") + " of syllabus left. " + plural(pace.perWeek, "hour") +
              " a week keeps the last " + pace.revisionDays + " days free for revision."
          )
        );
      } else if (map.covered === map.total && map.total > 0) {
        more.appendChild(el("p", "map-side-text", "Every topic is covered. Now keep it lit."));
      }
      const links = el("div", "map-links");
      links.appendChild(
        mapButton("map-link", "Mark what I know", function () {
          mapState.marking = true;
          redraw();
          window.scrollTo(0, 0);
        })
      );
      links.appendChild(mapButton("map-link", "Edit topics", ctx.onEditTopics));
      if (ctx.onShare) {
        links.appendChild(mapButton("map-link", "Share", ctx.onShare));
      }
      more.appendChild(links);
    }
  }

  return {
    describeMemory: describeMemory,
    describeHours: describeHours,
    describeNext: describeNext,
    paintMemory: paintMemory,
    renderMap: renderMap,
    render: render,
  };
});
