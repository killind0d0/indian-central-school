/* Indian Central School — Session 2027–28 Spotlight Modal & Cookie/Privacy Consent
 * Loaded with `defer` on all 9 public HTML pages.
 * Zero external dependencies. Honors sessionStorage / localStorage safely.
 */
(function () {
  "use strict";

  var SPOTLIGHT_DISMISS_KEY = "ics_admission_modal_dismissed_2027_28";
  var CONSENT_STORAGE_KEY = "ics_consent_v1";
  var SPOTLIGHT_DELAY_MS = 3500;

  var activeModals = 0;
  var prevBodyOverflow = "";
  var spotlightEl = null;
  var spotlightTimer = null;
  var spotlightLastFocus = null;
  var consentBarEl = null;
  var consentModalEl = null;
  var consentLastFocus = null;

  function safeGet(store, key) {
    try {
      return store ? store.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeSet(store, key, val) {
    try {
      if (store) store.setItem(key, val);
    } catch (e) {
      // Ignore storage quota/privacy restrictions
    }
  }

  function lockScroll() {
    if (activeModals === 0) {
      prevBodyOverflow = document.body.style.overflow || "";
      document.body.style.overflow = "hidden";
    }
    activeModals += 1;
  }

  function unlockScroll() {
    activeModals = Math.max(0, activeModals - 1);
    if (activeModals === 0) {
      document.body.style.overflow = prevBodyOverflow;
    }
  }

  function isAdmissionsPage() {
    var path = (window.location.pathname || "").toLowerCase();
    return path.endsWith("/admissions.html") || path === "admissions.html" || path.endsWith("/admissions");
  }

  /* ------------------------------------------------------------------------
   * A. CONSENT STATE & THIRD-PARTY COUNTER ENFORCEMENT
   * ------------------------------------------------------------------------ */

  function readConsent() {
    var raw = safeGet(window.localStorage, CONSENT_STORAGE_KEY);
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && typeof parsed.essential === "boolean") {
        return {
          essential: true,
          mediaCounter: Boolean(parsed.mediaCounter),
          enquiryNotice: Boolean(parsed.enquiryNotice),
          savedAt: parsed.savedAt || "",
          version: 1,
        };
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function saveConsent(mediaCounter, enquiryNotice) {
    var record = {
      essential: true,
      mediaCounter: Boolean(mediaCounter),
      enquiryNotice: Boolean(enquiryNotice),
      savedAt: new Date().toISOString(),
      version: 1,
    };
    safeSet(window.localStorage, CONSENT_STORAGE_KEY, JSON.stringify(record));
    applyConsentEffects(record);
    hideConsentBar();
    return record;
  }

  function applyConsentEffects(consent) {
    if (!consent) return;
    var counterLinks = document.querySelectorAll('a[href*="hitwebcounter.com"]');
    for (var i = 0; i < counterLinks.length; i++) {
      var link = counterLinks[i];
      var existingNote = link.parentElement
        ? link.parentElement.querySelector(".ics-counter-paused")
        : null;

      if (consent.mediaCounter === false) {
        link.style.display = "none";
        link.setAttribute("aria-hidden", "true");
        if (!existingNote && link.parentElement) {
          var note = document.createElement("span");
          note.className = "ics-counter-paused";
          note.textContent = "Counter paused";
          link.parentElement.appendChild(note);
        }
      } else {
        link.style.display = "";
        link.removeAttribute("aria-hidden");
        if (existingNote) {
          existingNote.remove();
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
   * B. FULL-SCREEN BLURRED ADMISSIONS OPEN 2027–28 SPOTLIGHT MODAL
   * ------------------------------------------------------------------------ */

  var SESSION_CUTOFF_YEAR = 2027;
  var SESSION_CUTOFF_MONTH = 3; // March (1-indexed)
  var SESSION_CUTOFF_DAY = 31;
  var SESSION_CUTOFF_LABEL = "March 31, 2027";

  var CLASS_ELIGIBILITY = [
    { id: "nursery", label: "Play Group / Nursery", minAge: 3, formGroup: "Nursery / LKG / UKG", focus: "Sensory exploration & verbal discovery", evalType: "Informal friendly interaction" },
    { id: "lkg", label: "LKG", minAge: 4, formGroup: "Nursery / LKG / UKG", focus: "Phonics, numeracy & handwriting", evalType: "Informal friendly interaction" },
    { id: "ukg", label: "UKG", minAge: 5, formGroup: "Nursery / LKG / UKG", focus: "Phonics, numeracy & handwriting", evalType: "Informal friendly interaction" },
    { id: "class-1", label: "Class 1", minAge: 6, formGroup: "Class 1 to 3", focus: "English, EVS, Mathematics & Computers", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-2", label: "Class 2", minAge: 7, formGroup: "Class 1 to 3", focus: "English, EVS, Mathematics & Computers", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-3", label: "Class 3", minAge: 8, formGroup: "Class 1 to 3", focus: "English, EVS, Mathematics & Computers", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-4", label: "Class 4", minAge: 9, formGroup: "Class 4 to 5", focus: "English, EVS, Mathematics & Computers", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-5", label: "Class 5", minAge: 10, formGroup: "Class 4 to 5", focus: "English, EVS, Mathematics & Computers", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-6", label: "Class 6", minAge: 11, formGroup: "Class 6 to 8", focus: "Physics, Chemistry, Biology, S.St. & IT", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-7", label: "Class 7", minAge: 12, formGroup: "Class 6 to 8", focus: "Physics, Chemistry, Biology, S.St. & IT", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-8", label: "Class 8", minAge: 13, formGroup: "Class 6 to 8", focus: "Physics, Chemistry, Biology, S.St. & IT", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-9", label: "Class 9", minAge: 14, formGroup: "Class 9 to 10", focus: "CBSE Board syllabus & mentor coaching", evalType: "Baseline evaluation (English & Maths)" },
    { id: "class-10", label: "Class 10", minAge: 15, formGroup: "Class 9 to 10", focus: "CBSE Board syllabus & mentor coaching", evalType: "Baseline evaluation (English & Maths)" }
  ];

  function findClassById(id) {
    for (var i = 0; i < CLASS_ELIGIBILITY.length; i++) {
      if (CLASS_ELIGIBILITY[i].id === id) return CLASS_ELIGIBILITY[i];
    }
    return null;
  }

  function computeAgeAsOfCutoff(dobStr) {
    if (!dobStr || typeof dobStr !== "string") return null;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobStr.trim());
    if (!match) return null;
    var y = parseInt(match[1], 10);
    var m = parseInt(match[2], 10);
    var d = parseInt(match[3], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
    var probe = new Date(y, m - 1, d);
    if (probe.getFullYear() !== y || probe.getMonth() !== m - 1 || probe.getDate() !== d) return null;

    var years = SESSION_CUTOFF_YEAR - y;
    var months = SESSION_CUTOFF_MONTH - m;
    var days = SESSION_CUTOFF_DAY - d;
    if (days < 0) months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years < 0) return { invalidFuture: true };
    return {
      invalidFuture: false,
      years: years,
      months: months,
      totalMonths: years * 12 + months
    };
  }

  function suggestClassForAge(totalMonths) {
    var best = null;
    for (var i = 0; i < CLASS_ELIGIBILITY.length; i++) {
      if (totalMonths >= CLASS_ELIGIBILITY[i].minAge * 12) {
        best = CLASS_ELIGIBILITY[i];
      }
    }
    return best;
  }

  function formatMonthsGap(diffMonths) {
    var yrs = Math.floor(diffMonths / 12);
    var mos = diffMonths % 12;
    var parts = [];
    if (yrs > 0) parts.push(yrs + (yrs === 1 ? " yr" : " yrs"));
    if (mos > 0) parts.push(mos + (mos === 1 ? " mo" : " mos"));
    return parts.join(", ") || "less than 1 mo";
  }

  function buildSpotlightModal() {
    var backdrop = document.createElement("div");
    backdrop.id = "ics-admission-spotlight";
    backdrop.className = "ics-spotlight-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "ics-spotlight-title");

    var optionsHtml = '<option value="">Select class (Nursery to Class X)</option>';
    for (var k = 0; k < CLASS_ELIGIBILITY.length; k++) {
      optionsHtml += '<option value="' + CLASS_ELIGIBILITY[k].id + '">' + CLASS_ELIGIBILITY[k].label + '</option>';
    }

    backdrop.innerHTML =
      '<div class="ics-spotlight-card" tabindex="-1">' +
      '  <div class="ics-spotlight-head">' +
      '    <div class="ics-spotlight-head-row">' +
      '      <div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
      '        <div class="ics-spotlight-crest">' +
      '          <img src="assets/logo.png" alt="Indian Central School Crest" style="width:100%;height:100%;object-fit:contain;" />' +
      '        </div>' +
      '        <div style="min-width:0;">' +
      '          <span class="ics-spotlight-badge">' +
      '            <span style="width:5.5px;height:5.5px;border-radius:9999px;background:#fbbf24;display:inline-block;flex-shrink:0;"></span>' +
      '            Admissions Open &bull; 2027&ndash;28' +
      '          </span>' +
      '          <h2 id="ics-spotlight-title" class="ics-spotlight-title">Indian Central School, Gaya Ji</h2>' +
      '        </div>' +
      '      </div>' +
      '      <button type="button" data-ics-spotlight-close aria-label="Close admission notice" class="ics-spotlight-close-x">&times;</button>' +
      '    </div>' +
      '    <p class="ics-spotlight-subtitle">Enrolments are open for Session 2027&ndash;28 (Nursery to Class X).</p>' +
      '  </div>' +
      '  <div class="ics-spotlight-body">' +
      '    <div class="ics-elig-box">' +
      '      <label for="ics-class-select" class="ics-elig-label">Check Eligibility by Class</label>' +
      '      <select id="ics-class-select" class="ics-elig-select">' + optionsHtml + '</select>' +
      '      <div id="ics-eligibility-panel" class="ics-elig-result" aria-live="polite">' +
      '        Select a class above to view minimum age, birth date cutoff (as of ' + SESSION_CUTOFF_LABEL + '), and curriculum focus.' +
      '      </div>' +
      '    </div>' +
      '    <div class="ics-spotlight-info-grid">' +
      '      <div class="ics-spotlight-info-card">' +
      '        <div class="ics-spotlight-info-k">Curriculum</div>' +
      '        <div class="ics-spotlight-info-v">English Medium &bull; CBSE-Pattern (Est. 2000)</div>' +
      '      </div>' +
      '      <div class="ics-spotlight-info-card">' +
      '        <div class="ics-spotlight-info-k">Key Facilities</div>' +
      '        <div class="ics-spotlight-info-v">GPS Bus Fleet &bull; Smart Classes &bull; Official Parent App</div>' +
      '      </div>' +
      '      <div class="ics-spotlight-info-card">' +
      '        <div class="ics-spotlight-info-k">Campuses</div>' +
      '        <div class="ics-spotlight-info-v" style="font-weight:600;">Old Branch (A.T. Gate) &amp; New Branch, Gaya &ndash; Sherghati Road</div>' +
      '      </div>' +
      '      <div class="ics-spotlight-info-card">' +
      '        <div class="ics-spotlight-info-k">Admission Helpline</div>' +
      '        <div class="ics-spotlight-info-v">' +
      '          <a href="tel:+917050254277" style="color:#07162c;text-decoration:none;">+91 70502 54277</a>, ' +
      '          <a href="tel:+917033614787" style="color:#07162c;text-decoration:none;">70336 14787</a> ' +
      '          <span style="font-weight:500;color:#64748b;font-size:11px;display:block;">Mon&ndash;Sat, 8:00 AM &ndash; 3:30 PM</span>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="ics-spotlight-footer">' +
      '    <a href="admissions.html" data-ics-spotlight-apply class="ics-spotlight-apply-btn">Apply Now &rarr;</a>' +
      '    <button type="button" data-ics-spotlight-close class="ics-spotlight-close-btn">Close</button>' +
      '  </div>' +
      '</div>';

    var classSelect = backdrop.querySelector("#ics-class-select");
    var eligPanel = backdrop.querySelector("#ics-eligibility-panel");
    var applyBtn = backdrop.querySelector("[data-ics-spotlight-apply]");
    var savedDobValue = "";

    function renderDobVerdict(item, dobVal) {
      var verdictEl = eligPanel.querySelector("#ics-dob-verdict");
      if (!verdictEl) return;
      if (!dobVal) {
        verdictEl.style.display = "none";
        verdictEl.textContent = "";
        verdictEl.className = "ics-dob-verdict";
        return;
      }
      var age = computeAgeAsOfCutoff(dobVal);
      verdictEl.style.display = "block";
      if (!age || age.invalidFuture) {
        verdictEl.className = "ics-dob-verdict is-warn";
        verdictEl.textContent = "Please enter a valid date of birth on or before " + SESSION_CUTOFF_LABEL + ".";
        return;
      }
      var ageText = age.years + (age.years === 1 ? " yr, " : " yrs, ") + age.months + (age.months === 1 ? " mo" : " mos");
      var reqMonths = item.minAge * 12;
      if (age.totalMonths >= reqMonths) {
        verdictEl.className = "ics-dob-verdict is-ok";
        verdictEl.textContent = "Eligible for " + item.label + " — Age: " + ageText + " as of " + SESSION_CUTOFF_LABEL + ".";
      } else {
        var diff = formatMonthsGap(reqMonths - age.totalMonths);
        var suggested = suggestClassForAge(age.totalMonths);
        verdictEl.className = "ics-dob-verdict is-warn";
        if (suggested) {
          verdictEl.textContent = "Below minimum age by " + diff + " (Age: " + ageText + ") — suggested class: " + suggested.label + ".";
        } else {
          verdictEl.textContent = "Below minimum age for Nursery (3+ yrs as of " + SESSION_CUTOFF_LABEL + "; current age: " + ageText + ").";
        }
      }
    }

    function renderEligibility(classId) {
      var item = findClassById(classId);
      if (!item) {
        eligPanel.className = "ics-elig-result";
        eligPanel.textContent = "Select a class above to view minimum age, birth date cutoff (as of " + SESSION_CUTOFF_LABEL + "), and curriculum focus.";
        if (applyBtn) applyBtn.setAttribute("href", "admissions.html");
        return;
      }

      var bornOnOrBeforeYear = SESSION_CUTOFF_YEAR - item.minAge;
      if (applyBtn) {
        applyBtn.setAttribute("href", "admissions.html?class=" + encodeURIComponent(item.formGroup) + "#admissions-form");
      }

      eligPanel.className = "ics-elig-result is-active";
      eligPanel.innerHTML =
        '<div class="ics-elig-grid">' +
        '  <div>' +
        '    <div class="ics-elig-item-k">Minimum Age</div>' +
        '    <div class="ics-elig-item-v">' + item.minAge + '+ Years <span style="font-weight:500;color:#065f46;font-size:11px;">(as of Mar 31, 2027)</span></div>' +
        '  </div>' +
        '  <div>' +
        '    <div class="ics-elig-item-k">Birth Date Cutoff</div>' +
        '    <div class="ics-elig-item-v">Born on or before March 31, ' + bornOnOrBeforeYear + '</div>' +
        '  </div>' +
        '  <div>' +
        '    <div class="ics-elig-item-k">Curriculum Focus</div>' +
        '    <div class="ics-elig-item-v">' + item.focus + '</div>' +
        '  </div>' +
        '  <div>' +
        '    <div class="ics-elig-item-k">Process</div>' +
        '    <div class="ics-elig-item-v">' + item.evalType + '</div>' +
        '  </div>' +
        '</div>' +
        '<div class="ics-dob-row">' +
        '  <label for="ics-dob-input" class="ics-dob-label">Or check by Child&rsquo;s Date of Birth (optional)</label>' +
        '  <input type="date" id="ics-dob-input" class="ics-dob-input" max="2027-03-31" value="' + savedDobValue + '" />' +
        '</div>' +
        '<div id="ics-dob-verdict" class="ics-dob-verdict" style="display:none;"></div>';

      var dobInput = eligPanel.querySelector("#ics-dob-input");
      if (dobInput) {
        dobInput.addEventListener("input", function () {
          savedDobValue = dobInput.value;
          renderDobVerdict(item, savedDobValue);
        });
        dobInput.addEventListener("change", function () {
          savedDobValue = dobInput.value;
          renderDobVerdict(item, savedDobValue);
        });
        if (savedDobValue) {
          renderDobVerdict(item, savedDobValue);
        }
      }
    }

    if (classSelect) {
      classSelect.addEventListener("change", function () {
        renderEligibility(classSelect.value);
      });
    }

    backdrop.addEventListener("click", function (ev) {
      if (ev.target === backdrop) {
        closeSpotlight(true);
      }
    });

    var closeBtns = backdrop.querySelectorAll("[data-ics-spotlight-close]");
    for (var i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener("click", function () {
        closeSpotlight(true);
      });
    }

    if (applyBtn) {
      applyBtn.addEventListener("click", function () {
        safeSet(window.sessionStorage, SPOTLIGHT_DISMISS_KEY, "1");
      });
    }

    return backdrop;
  }

  function openSpotlight() {
    if (spotlightEl) return;
    spotlightLastFocus = document.activeElement;
    spotlightEl = buildSpotlightModal();
    document.body.appendChild(spotlightEl);
    lockScroll();
    window.requestAnimationFrame(function () {
      if (spotlightEl) {
        spotlightEl.classList.add("is-open");
        var card = spotlightEl.querySelector(".ics-spotlight-card");
        if (card && card.focus) {
          try {
            card.focus({ preventScroll: true });
          } catch (e) {
            card.focus();
          }
        }
      }
    });
  }

  function closeSpotlight(markDismissed) {
    if (markDismissed) {
      safeSet(window.sessionStorage, SPOTLIGHT_DISMISS_KEY, "1");
    }
    if (!spotlightEl) return;
    var node = spotlightEl;
    spotlightEl = null;
    node.classList.remove("is-open");
    unlockScroll();
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
      if (spotlightLastFocus && typeof spotlightLastFocus.focus === "function") {
        try {
          spotlightLastFocus.focus({ preventScroll: true });
        } catch (e) {
          // Ignore focus restore error
        }
      }
      spotlightLastFocus = null;
    }, 290);
  }

  /* ------------------------------------------------------------------------
   * C. COOKIE & PRIVACY CONSENT BAR + PREFERENCES MODAL
   * ------------------------------------------------------------------------ */

  function positionConsentBar() {
    if (!consentBarEl) return;
    if (window.innerWidth >= 1024) {
      consentBarEl.style.bottom = "";
      return;
    }
    var sticky = document.querySelector("div.fixed.bottom-0");
    if (sticky) {
      var rect = sticky.getBoundingClientRect();
      if (rect.height > 0) {
        consentBarEl.style.bottom = Math.ceil(rect.height + 10) + "px";
        return;
      }
    }
    consentBarEl.style.bottom = "86px";
  }

  function showConsentBar() {
    if (consentBarEl) return;
    var bar = document.createElement("aside");
    bar.id = "ics-consent-bar";
    bar.className = "ics-consent-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Cookie and privacy preferences");

    bar.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">' +
      '  <div style="flex:1 1 280px;min-width:0;">' +
      '    <div style="font-size:12.5px;font-weight:800;color:#fbbf24;margin-bottom:2px;letter-spacing:0.01em;">Cookie &amp; Privacy Preferences</div>' +
      '    <p style="font-size:11.5px;line-height:1.45;color:#cbd5e1;margin:0;">This site uses essential browser storage to remember your preferences and standard third-party services (Google Maps, fonts, and visitor counter). No advertising data is sold.</p>' +
      '  </div>' +
      '  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex-shrink:0;">' +
      '    <button type="button" data-ics-consent-accept style="padding:7px 14px;border-radius:10px;background:#f59e0b;color:#07162c;font-size:12px;font-weight:800;border:1px solid #fde68a;cursor:pointer;white-space:nowrap;">Accept All</button>' +
      '    <button type="button" data-ics-consent-essential style="padding:7px 12px;border-radius:10px;background:rgba(255,255,255,0.1);color:#f8fafc;font-size:12px;font-weight:700;border:1px solid rgba(255,255,255,0.22);cursor:pointer;white-space:nowrap;">Essential Only</button>' +
      '    <button type="button" data-ics-consent-manage style="padding:7px 12px;border-radius:10px;background:transparent;color:#fde68a;font-size:12px;font-weight:700;border:1px solid rgba(251,191,36,0.45);cursor:pointer;white-space:nowrap;">Manage</button>' +
      '  </div>' +
      '</div>';

    bar.querySelector("[data-ics-consent-accept]").addEventListener("click", function () {
      saveConsent(true, true);
    });
    bar.querySelector("[data-ics-consent-essential]").addEventListener("click", function () {
      saveConsent(false, false);
    });
    bar.querySelector("[data-ics-consent-manage]").addEventListener("click", function () {
      openConsentModal();
    });

    consentBarEl = bar;
    document.body.appendChild(bar);
    positionConsentBar();
    window.addEventListener("resize", positionConsentBar, { passive: true });
    window.requestAnimationFrame(function () {
      positionConsentBar();
      if (consentBarEl) consentBarEl.classList.add("is-open");
    });
  }

  function hideConsentBar() {
    if (!consentBarEl) return;
    window.removeEventListener("resize", positionConsentBar);
    var node = consentBarEl;
    consentBarEl = null;
    node.classList.remove("is-open");
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 270);
  }

  function openConsentModal() {
    if (consentModalEl) return;
    consentLastFocus = document.activeElement;
    var current = readConsent() || {
      essential: true,
      mediaCounter: true,
      enquiryNotice: true,
    };

    var backdrop = document.createElement("div");
    backdrop.id = "ics-consent-modal";
    backdrop.className = "ics-consent-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "ics-consent-title");

    backdrop.innerHTML =
      '<div class="ics-consent-modal-card">' +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;background:#07162c;color:#fff;border-bottom:1px solid rgba(251,191,36,0.35);flex-shrink:0;">' +
      '    <div>' +
      '      <h2 id="ics-consent-title" style="font-family:Merriweather,Georgia,serif;font-size:17px;font-weight:900;color:#fde68a;margin:0;">Privacy &amp; Cookie Preferences</h2>' +
      '      <p style="font-size:11.5px;color:#cbd5e1;margin:3px 0 0;">Control browser storage and external widgets on icsgayaji.org.</p>' +
      '    </div>' +
      '    <button type="button" data-ics-pref-close aria-label="Close privacy preferences" style="width:32px;height:32px;border-radius:9999px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#e2e8f0;font-size:20px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;">&times;</button>' +
      '  </div>' +
      '  <div style="padding:16px 20px;overflow-y:auto;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:12px;">' +
      '    <div style="background:#fff;border:1px solid #e8e1d5;border-radius:14px;padding:12px 14px;display:flex;align-items:flex-start;justify-content:space-between;gap:14px;">' +
      '      <div style="min-width:0;">' +
      '        <div style="font-size:13px;font-weight:800;color:#07162c;">Essential Storage <span style="font-size:10px;font-weight:700;color:#047857;background:#ecfdf5;padding:1px 7px;border-radius:9999px;margin-left:4px;">Always Active</span></div>' +
      '        <p style="font-size:11.5px;color:#475569;margin:3px 0 0;line-height:1.4;">Remembers banner dismissal and your saved privacy preferences locally in your browser.</p>' +
      '      </div>' +
      '      <label class="ics-switch" aria-label="Essential Storage always active">' +
      '        <input type="checkbox" checked disabled />' +
      '        <span class="ics-switch-slider"></span>' +
      '      </label>' +
      '    </div>' +
      '    <div style="background:#fff;border:1px solid #e8e1d5;border-radius:14px;padding:12px 14px;display:flex;align-items:flex-start;justify-content:space-between;gap:14px;">' +
      '      <div style="min-width:0;">' +
      '        <div style="font-size:13px;font-weight:800;color:#07162c;">Third-Party Media &amp; Counter</div>' +
      '        <p style="font-size:11.5px;color:#475569;margin:3px 0 0;line-height:1.4;">HitWebCounter visitor badge and embedded Google Maps / external widgets. Turning this off pauses the visitor counter badge.</p>' +
      '      </div>' +
      '      <label class="ics-switch" aria-label="Toggle third-party media and counter">' +
      '        <input type="checkbox" id="ics-pref-media" ' + (current.mediaCounter ? "checked" : "") + ' />' +
      '        <span class="ics-switch-slider"></span>' +
      '      </label>' +
      '    </div>' +
      '    <div style="background:#fff;border:1px solid #e8e1d5;border-radius:14px;padding:12px 14px;display:flex;align-items:flex-start;justify-content:space-between;gap:14px;">' +
      '      <div style="min-width:0;">' +
      '        <div style="font-size:13px;font-weight:800;color:#07162c;">Enquiry &amp; Communication Notice</div>' +
      '        <p style="font-size:11.5px;color:#475569;margin:3px 0 0;line-height:1.4;">Acknowledges that voluntarily submitting an admission enquiry dispatches details via WhatsApp and email to the school office.</p>' +
      '      </div>' +
      '      <label class="ics-switch" aria-label="Acknowledge enquiry and communication notice">' +
      '        <input type="checkbox" id="ics-pref-enquiry" ' + (current.enquiryNotice ? "checked" : "") + ' />' +
      '        <span class="ics-switch-slider"></span>' +
      '      </label>' +
      '    </div>' +
      '  </div>' +
      '  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;padding:12px 20px;background:#fff;border-top:1px solid #e8e1d5;flex-shrink:0;">' +
      '    <button type="button" data-ics-pref-save style="padding:9px 16px;border-radius:10px;background:#07162c;color:#fde68a;font-size:12.5px;font-weight:800;border:1px solid #07162c;cursor:pointer;white-space:nowrap;">Save Preferences</button>' +
      '    <button type="button" data-ics-pref-accept style="padding:9px 16px;border-radius:10px;background:#f59e0b;color:#07162c;font-size:12.5px;font-weight:800;border:1px solid #fde68a;cursor:pointer;white-space:nowrap;">Accept All</button>' +
      '  </div>' +
      '</div>';

    backdrop.addEventListener("click", function (ev) {
      if (ev.target === backdrop) closeConsentModal();
    });
    backdrop.querySelector("[data-ics-pref-close]").addEventListener("click", closeConsentModal);
    backdrop.querySelector("[data-ics-pref-save]").addEventListener("click", function () {
      var mediaOn = backdrop.querySelector("#ics-pref-media").checked;
      var enquiryOn = backdrop.querySelector("#ics-pref-enquiry").checked;
      saveConsent(mediaOn, enquiryOn);
      closeConsentModal();
    });
    backdrop.querySelector("[data-ics-pref-accept]").addEventListener("click", function () {
      saveConsent(true, true);
      closeConsentModal();
    });

    consentModalEl = backdrop;
    document.body.appendChild(backdrop);
    lockScroll();
    window.requestAnimationFrame(function () {
      if (consentModalEl) {
        consentModalEl.classList.add("is-open");
        var closeBtn = consentModalEl.querySelector("[data-ics-pref-close]");
        if (closeBtn && closeBtn.focus) {
          try {
            closeBtn.focus({ preventScroll: true });
          } catch (e) {
            closeBtn.focus();
          }
        }
      }
    });
  }

  function closeConsentModal() {
    if (!consentModalEl) return;
    var node = consentModalEl;
    consentModalEl = null;
    node.classList.remove("is-open");
    unlockScroll();
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
      if (consentLastFocus && typeof consentLastFocus.focus === "function") {
        try {
          consentLastFocus.focus({ preventScroll: true });
        } catch (e) {
          // Ignore focus restore error
        }
      }
      consentLastFocus = null;
    }, 250);
  }

  /* ------------------------------------------------------------------------
   * D. GLOBAL ESCAPE, DELEGATION & BOOT
   * ------------------------------------------------------------------------ */

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (consentModalEl) {
        closeConsentModal();
      } else if (spotlightEl) {
        closeSpotlight(true);
      }
    }
  });

  document.addEventListener("click", function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest("[data-open-consent]") : null;
    if (target) {
      ev.preventDefault();
      openConsentModal();
    }
  });

  window.openIcsConsentModal = openConsentModal;
  window.openIcsAdmissionSpotlight = openSpotlight;

  function applyPrefilledClassFromUrl() {
    if (!isAdmissionsPage()) return;
    try {
      var params = new URLSearchParams(window.location.search || "");
      var wanted = params.get("class");
      if (!wanted) return;
      var select = document.getElementById("student-class");
      if (!select) return;
      var matched = false;
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === wanted) {
          select.selectedIndex = i;
          matched = true;
          break;
        }
      }
      if (matched) {
        select.dispatchEvent(new Event("change", { bubbles: true }));
        var formWrap = document.getElementById("admissions-form");
        if (formWrap && typeof formWrap.scrollIntoView === "function") {
          window.setTimeout(function () {
            formWrap.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 180);
        }
      }
    } catch (e) {
      // Ignore malformed query string
    }
  }

  function init() {
    var saved = readConsent();
    if (saved) {
      applyConsentEffects(saved);
    } else {
      showConsentBar();
    }

    if (isAdmissionsPage()) {
      applyPrefilledClassFromUrl();
    } else if (safeGet(window.sessionStorage, SPOTLIGHT_DISMISS_KEY) !== "1") {
      spotlightTimer = window.setTimeout(function () {
        if (safeGet(window.sessionStorage, SPOTLIGHT_DISMISS_KEY) !== "1" && !consentModalEl) {
          openSpotlight();
        }
      }, SPOTLIGHT_DELAY_MS);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
