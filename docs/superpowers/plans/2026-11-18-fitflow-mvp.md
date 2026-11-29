# FitFlow 本地训练闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a local-first workout recommendation and guided training flow with durable local history.

**Architecture:** Keep page controllers thin. Put search expansion, plan recommendation, plan validation, record storage, and nutrition formatting in focused utility modules. Pages consume those modules and preserve the existing native WeChat Mini Program structure.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JavaScript, Node.js built-in test runner.

---

### Task 1: Search aliases and goal discovery

**Files:**
- Modify: `dataset-ref/build.js`
- Modify: `utils/exercises.js`
- Create: `tests/search.test.js`

- [x] **Step 1: Write failing tests** for `腹肌`, `练胸`, `徒手`, `居家`, and `新手`.
- [x] **Step 2: Run `node --test tests/search.test.js` and confirm failures.**
- [x] **Step 3: Add centralized query expansion and searchable labels to the build template and generated module.**
- [x] **Step 4: Run tests and confirm every query returns relevant results.**

### Task 2: Structured executable plans and recommendation

**Files:**
- Modify: `utils/plans.js`
- Create: `utils/training.js`
- Create: `tests/training.test.js`

- [x] **Step 1: Write failing tests** for plan validation, recommendation priority, and estimated duration.
- [x] **Step 2: Run `node --test tests/training.test.js` and confirm failures.**
- [x] **Step 3: Replace generated random plans with curated structured plans containing sets, reps, rest, and fallback text.**
- [x] **Step 4: Implement profile normalization and plan recommendation.**
- [x] **Step 5: Run all tests.**

### Task 3: Training session page

**Files:**
- Create: `pages/training/training.js`
- Create: `pages/training/training.json`
- Create: `pages/training/training.wxml`
- Create: `pages/training/training.wxss`
- Modify: `app.json`

- [x] **Step 1: Write failing utility tests** for timer transitions and completed exercise counts.
- [x] **Step 2: Implement a training page with current exercise, set guidance, rest timer, skip, complete, and exit confirmation.**
- [x] **Step 3: Add the page to `app.json`.**

### Task 4: Local records and profile history

**Files:**
- Create: `utils/records.js`
- Create: `tests/records.test.js`
- Modify: `pages/profile/profile.js`
- Modify: `pages/profile/profile.wxml`
- Modify: `pages/profile/profile.wxss`

- [x] **Step 1: Write failing tests** for record retention, duration formatting, and corrupt storage recovery.
- [x] **Step 2: Implement storage helpers with a 30-record cap.**
- [x] **Step 3: Show training count, last training, and recent records on the profile page.**
- [x] **Step 4: Replace the cross-device promise with accurate local-storage copy.**

### Task 5: Goal selection and recommended workout

**Files:**
- Modify: `pages/index/index.js`
- Modify: `pages/index/index.wxml`
- Modify: `pages/index/index.wxss`

- [x] **Step 1: Add goal, equipment, and level controls to the top of the page.**
- [x] **Step 2: Persist preferences and render a recommended plan card above the exercise library.**
- [x] **Step 3: Keep search and existing categories as secondary discovery tools.**

### Task 6: Training plan pages

**Files:**
- Modify: `pages/plans/plans.js`
- Modify: `pages/plans/plans.wxml`
- Modify: `pages/plans/plans.wxss`
- Modify: `pages/plan-detail/plan-detail.js`
- Modify: `pages/plan-detail/plan-detail.wxml`
- Modify: `pages/plan-detail/plan-detail.wxss`

- [x] **Step 1: Render recommendation controls and structured set/rest details.**
- [x] **Step 2: Route “开始训练” to the training page.**
- [x] **Step 3: Show exercise guidance, sets, reps, rest, and fallback.**

### Task 7: Dataset and media bug fixes

**Files:**
- Modify: `packageNutrition/pages/list/list.js`
- Create: `packageNutrition/utils/nutrition-format.js`
- Modify: `packageNutrition/pages/detail/detail.js`
- Modify: `packageNutrition/pages/detail/detail.wxml`
- Modify: `pages/detail/detail.js`
- Modify: `pages/detail/detail.wxml`

- [x] **Step 1: Add failing tests for filtered pagination and sodium conversion.**
- [x] **Step 2: Preserve the active nutrition result set during load-more.**
- [x] **Step 3: Convert stored sodium grams to milligrams once at render time.**
- [x] **Step 4: Add a static-image fallback before the detail placeholder.**

### Task 8: Verification

**Files:**
- Modify: `README.md`

- [x] **Step 1: Run `node --test tests/*.test.js`.**
- [x] **Step 2: Run `node --check` on all project JavaScript.**
- [x] **Step 3: Validate plan references, JSON files, and WXML handler names.**
- [x] **Step 4: Update README with the new training flow and local-storage limitation.**
